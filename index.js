/**
 * Rhine / DELTA CIRCUIT startup film for the official DSH Web UI.
 *
 * Host half: serves the original film (HTML/JS/CSS/fonts/voice) under a
 * plugin-owned prefix, injects the overlay script into the served index, and
 * answers the film's local endpoints with the live identity and the mounted
 * Skills / Plugins inventory. Loopback only; no official API is shadowed.
 *
 * Everything is configurable from the bundle patch:
 *   enabled, theme (auto|light|dark), autoPlay (interactive|continuous),
 *   holdAfterFirstAct, enterGate (click|auto), autoEnterDelay, sound,
 *   captionBlend, username, badge.
 */
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, sep, extname, join } from 'node:path';
import { homedir, userInfo } from 'node:os';

export const name = 'rhine-startup';
export const inject = ['webServer'];

const PREFIX = '/__dsh_rhine';
const assetRoot = fileURLToPath(new URL('./assets/', import.meta.url));
const ACTIVE = 2;
const FAILED = 3;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const json = (res, status, value) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
};

export function dataDirectory() {
  const configured = process.env.DSH_HOME?.trim();
  const home = configured ? configured.replace(/^~(?=$|[\\/])/, homedir()) : join(homedir(), '.dsh');
  return join(resolve(home), 'startup-animation');
}

export function settings() {
  let value = {};
  try { value = JSON.parse(readFileSync(join(dataDirectory(), 'settings.json'), 'utf8')); } catch { /* first run */ }
  let username = 'OPERATOR';
  try { username = userInfo().username || username; } catch { /* no OS user database */ }
  return { enabled: true, sound: true, username, badge_id: 'DSH-0001', visual_style: 'rhine', ...value };
}

export function saveSettings(update) {
  const value = { ...settings(), ...update };
  const directory = dataDirectory();
  mkdirSync(directory, { recursive: true });
  const target = join(directory, 'settings.json');
  const temporary = `${target}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    renameSync(temporary, target);
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
  return value;
}

function profileInput(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Profile must be an object.');
  const result = {};
  for (const key of ['username', 'badge_id']) {
    if (!Object.hasOwn(value, key)) continue;
    const text = value[key];
    if (typeof text !== 'string' || !text.trim() || text.length > (key === 'username' ? 64 : 40) || /[\x00-\x1f\x7f]/.test(text)) {
      throw new Error('Username / badge must be nonempty printable text (64 / 40 characters maximum).');
    }
    result[key] = text.trim();
  }
  if (Object.hasOwn(value, 'visual_style')) {
    if (!['rhine', 'laterano'].includes(value.visual_style)) throw new Error('Visual style must be rhine or laterano.');
    result.visual_style = value.visual_style;
  }
  if (typeof value.sound === 'boolean') result.sound = value.sound;
  return result;
}

export function localRequest(req, port, token, mutation = false) {
  const address = req.socket?.remoteAddress;
  if (address && !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)) return false;
  // The Desktop shell renders the page on its own scheme (`dsh-app://app`), so
  // a loopback origin check alone would reject the film's own POST requests.
  const origin = req.headers.origin;
  if (origin && !/^(?:https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?|dsh-app:\/\/app)$/i.test(origin)) return false;
  return !mutation || req.headers['x-dsh-token'] === token;
}

async function body(req) {
  let content = '';
  for await (const chunk of req) {
    content += chunk;
    if (Buffer.byteLength(content) > 8192) throw new Error('Profile is too large.');
  }
  return JSON.parse(content);
}

export async function inventory(ctx, emit, signal) {
  const started = performance.now();
  const skills = [];
  const plugins = [];
  const issues = [];
  emit({ type: 'stage', stage: 'skills', status: 'loading' });
  let lease;
  try {
    const presets = ctx.get('agentPresets');
    const catalog = ctx.get('skills');
    if (!catalog?.snapshot) throw new Error('The skills catalog is not mounted in this host.');
    lease = await presets?.acquireScope?.();
    const snapshot = await catalog.snapshot({ cwd: process.cwd(), signal, ...(lease ? { scope: lease.key } : {}) });
    for (const skill of snapshot.skills ?? []) {
      const item = { name: skill.name, source: skill.path || `${skill.provider} / ${skill.source}`, status: 'loaded' };
      skills.push(item);
      emit({ type: 'item', kind: 'skill', ...item });
    }
    if (snapshot.complete === false) {
      issues.push({ kind: 'skill', name: 'catalog', message: 'The catalog reported an incomplete observation.' });
    }
  } catch (error) {
    issues.push({ kind: 'skill', name: 'catalog', message: error.message });
  } finally {
    if (lease) await lease[Symbol.asyncDispose]();
  }
  emit({ type: 'stage', stage: 'skills', status: 'complete' });
  emit({ type: 'stage', stage: 'plugins', status: 'loading' });
  try {
    const loader = ctx.get('loader');
    for (const entry of loader?.entries?.() ?? []) {
      if (entry.options?.group || entry.subtree || entry.subgroup || entry.disabled) continue;
      const label = entry.options?.name || entry.id;
      if (entry.fiber?.state === ACTIVE) {
        const item = { id: entry.id, name: label, source: entry.id, status: 'loaded' };
        plugins.push(item);
        emit({ type: 'item', kind: 'plugin', ...item });
      } else if (entry.fiber?.state === FAILED) {
        const issue = { kind: 'plugin', name: label, message: 'The Loader reports this plugin failed.' };
        issues.push(issue);
        emit({ type: 'item', ...issue, source: entry.id, status: 'error' });
      }
    }
    const presets = await ctx.get('agentPresets')?.compositionInventory?.() ?? [];
    for (const preset of presets) {
      if (!preset.isDefault) continue;
      if (preset.broken) issues.push({ kind: 'plugin', name: `preset:${preset.id}`, message: preset.broken });
      for (const row of preset.rows ?? []) {
        if (row.enabled !== true || row.fiberState !== ACTIVE) continue;
        const item = { id: `preset:${preset.id}/${row.entryId}`, name: row.moduleName, source: `preset:${preset.id}/${row.entryId}`, status: 'loaded' };
        plugins.push(item);
        emit({ type: 'item', kind: 'plugin', ...item });
      }
    }
  } catch (error) {
    issues.push({ kind: 'plugin', name: 'registry', message: error.message });
  }
  emit({ type: 'stage', stage: 'plugins', status: 'complete' });
  const result = { type: 'complete', skills, plugins, issues, elapsed_ms: Math.round(performance.now() - started) };
  emit(result);
  return result;
}

/** Normalize the bundle config into the options the overlay and film consume. */
export function readOptions(config = {}) {
  const text = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
  const theme = ['light', 'dark', 'auto'].includes(config.theme) ? config.theme : 'auto';
  const autoPlay = config.autoPlay === 'continuous' ? 'continuous' : 'interactive';
  const enterGate = config.enterGate === 'auto' ? 'auto' : 'click';
  const delay = Number(config.autoEnterDelay);
  return {
    theme,
    autoPlay,
    holdAfterFirstAct: config.holdAfterFirstAct === true,
    enterGate,
    autoEnterDelay: Number.isFinite(delay) ? Math.min(30, Math.max(1, delay)) : 6,
    captionBlend: config.captionBlend !== false,
    sound: config.sound !== false,
    username: text(config.username, ''),
    badge: text(config.badge, ''),
  };
}

export function apply(ctx, config = {}) {
  const token = randomBytes(32).toString('hex');
  const instance = randomBytes(16).toString('hex');
  // Options saved from the settings card win over the bundle patch, so the page
  // controls the film without editing YAML or restarting the app.
  const preferencesPath = () => join(dataDirectory(), 'options.json');
  const preferences = () => {
    try { return JSON.parse(readFileSync(preferencesPath(), 'utf8')); } catch { return {}; }
  };
  const savePreferences = (patch) => {
    const value = { ...preferences(), ...patch };
    const directory = dataDirectory();
    mkdirSync(directory, { recursive: true });
    const target = preferencesPath();
    const temporary = `${target}.${randomBytes(6).toString('hex')}.tmp`;
    try {
      writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
      renameSync(temporary, target);
    } finally {
      if (existsSync(temporary)) unlinkSync(temporary);
    }
    return value;
  };
  const effective = () => {
    const saved = preferences();
    const merged = { ...config, ...saved };
    return {
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled
        : typeof config.enabled === 'boolean' ? config.enabled
          : settings().enabled !== false,
      options: readOptions(merged),
    };
  };
  const sanitize = (input) => {
    const out = {};
    if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
    if (typeof input.theme === 'string' && ['auto', 'light', 'dark'].includes(input.theme)) out.theme = input.theme;
    if (typeof input.autoPlay === 'string' && ['interactive', 'continuous'].includes(input.autoPlay)) out.autoPlay = input.autoPlay;
    if (typeof input.enterGate === 'string' && ['click', 'auto'].includes(input.enterGate)) out.enterGate = input.enterGate;
    for (const key of ['holdAfterFirstAct', 'captionBlend', 'sound', 'enabled']) {
      if (typeof input[key] === 'boolean') out[key] = input[key];
    }
    const delay = Number(input.autoEnterDelay);
    if (Number.isFinite(delay)) out.autoEnterDelay = Math.min(30, Math.max(1, delay));
    return out;
  };
  let inventoryCache;
  const port = () => ctx.webServer.port;
  // Fill the inventory cache while the opening is still playing, so the stage
  // that shows it never waits on the catalog.
  const warm = () => {
    if (inventoryCache && Date.now() - inventoryCache.at < 20000) return;
    const events = [];
    const controller = new AbortController();
    inventory(ctx, event => { events.push(event); }, controller.signal)
      .then(() => { if (events.some(event => event.type === 'complete')) inventoryCache = { at: Date.now(), events }; })
      .catch(() => {});
  };

  const route = {
    kind: 'prefix',
    path: PREFIX,
    async handler(req, res) {
      if (!localRequest(req, port(), token)) return json(res, 403, { error: 'The startup film is available only on this machine.' });
      const path = new URL(req.url, `http://${req.headers.host}`).pathname.slice(PREFIX.length);
      try {
        if (path === '/launch' && req.method === 'GET') {
          if (req.headers['x-dsh-startup'] !== 'launch') return json(res, 403, { error: 'Launch must originate from the local startup overlay.' });
          const { enabled, options } = effective();
          if (enabled) warm();
          return json(res, 200, { enabled, instance, version: 3, options });
        }
        if (path === '/api/config') {
          if (req.method === 'POST') {
            if (!localRequest(req, port(), token, true)) return json(res, 403, { error: 'Invalid local request.' });
            const patch = sanitize(await body(req));
            const saved = savePreferences(patch);
            const { enabled, options } = effective();
            return json(res, 200, { saved, enabled, options, restart: false });
          }
          if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' });
          const { enabled, options } = effective();
          return json(res, 200, { enabled, options, saved: preferences() });
        }
        if (path === '/api/profile') {
          if (req.method === 'POST') {
            if (!localRequest(req, port(), token, true)) return json(res, 403, { error: 'Invalid local request.' });
            saveSettings(profileInput(await body(req)));
          } else if (req.method !== 'GET') {
            return json(res, 405, { error: 'Method not allowed.' });
          }
          const value = settings();
          const { options } = effective();
          return json(res, 200, {
            mode: 'local',
            token,
            username: options.username || value.username,
            badge_id: options.badge || value.badge_id,
            visual_style: value.visual_style === 'laterano' ? 'laterano' : 'rhine',
            sound: options.sound && value.sound !== false,
            workspace: process.cwd(),
            inventory_mode: 'mounted',
            runtime: 'native',
            runtime_label: 'NATIVE',
          });
        }
        if (path === '/api/load' && req.method === 'POST') {
          if (!localRequest(req, port(), token, true)) return json(res, 403, { error: 'Invalid local request.' });
          res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' });
          const controller = new AbortController();
          res.on('close', () => controller.abort());
          // Warm or cached rows answer instantly, so the inventory stage paints
          // without waiting on the catalog a second time.
          const cached = inventoryCache;
          if (cached && Date.now() - cached.at < 20000) {
            for (const event of cached.events) res.write(`${JSON.stringify(event)}\n`);
            res.end();
            return;
          }
          const events = [];
          await inventory(ctx, event => {
            events.push(event);
            if (!res.destroyed) res.write(`${JSON.stringify(event)}\n`);
          }, controller.signal);
          if (events.some(event => event.type === 'complete')) inventoryCache = { at: Date.now(), events };
          res.end();
          return;
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed.' });
        const relative = decodeURIComponent(path).replace(/^\//, '');
        if (relative === 'overlay.js' || relative === 'bridge.js') {
          const script = await readFile(new URL(`./${relative}`, import.meta.url));
          res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
          return res.end(req.method === 'HEAD' ? undefined : script);
        }
        const absolute = resolve(assetRoot, relative);
        if (!absolute.startsWith(assetRoot + (assetRoot.endsWith(sep) ? '' : sep)) || !MIME[extname(absolute)]) {
          return json(res, 404, { error: 'Asset not found.' });
        }
        let content = await readFile(absolute);
        if (relative === 'startup-preview.html') {
          // bridge.js rewrites the film's local endpoints under the prefix; the
          // style keeps a 200-row inventory from paying full layout and paint up
          // front (offscreen rows stay unpainted until scrolled into view).
          const head = `<head><script src="${PREFIX}/bridge.js"></script>`
            + '<style>.inventory-row{content-visibility:auto;contain-intrinsic-size:auto 40px}'
            + '.inventory-list{contain:content}</style>';
          content = Buffer.from(content.toString('utf8').replace('<head>', head), 'utf8');
        }
        res.writeHead(200, { 'Content-Type': MIME[extname(absolute)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(req.method === 'HEAD' ? undefined : content);
      } catch (error) {
        if (res.headersSent) { res.end(); return; }
        json(res, error.code === 'ENOENT' ? 404 : 400, { error: error.code === 'ENOENT' ? 'Asset not found.' : error.message });
      }
    },
  };

  ctx.effect(() => ctx.webServer.register(route), 'rhine-startup: /__dsh_rhine');
  ctx.on('webserver/index-inject', (table) => {
    table.push({ kind: 'script-src', placement: 'head', src: `${PREFIX}/overlay.js` });
  });
}