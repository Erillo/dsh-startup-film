/* Regenerates market/index.json from package.json.

   Usage: node market/build-index.mjs --commit <40-hex sha> [--npm]
   Without --commit the source is npm (registry entry); with it, a pinned git
   source is emitted. Validation runs when @deepseek-ai/dsh-plugin-market-index
   is reachable from this checkout. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const icon = readFileSync(join(root, 'icon.svg'));

const args = process.argv.slice(2);
const commitIndex = args.indexOf('--commit');
const commit = commitIndex >= 0 ? args[commitIndex + 1] : undefined;
const useNpm = args.includes('--npm');

const repositoryUrl = process.env.REPOSITORY_URL ?? 'https://github.com/Erillo/dsh-startup-film';
const now = Math.floor(Date.now() / 1000);

const index = {
  format: 1,
  title: { en: 'DSH startup films', zh: 'DSH 开场动画' },
  description: {
    en: 'Startup films for the DeepSeek Harness Web UI.',
    zh: 'DeepSeek Harness Web 界面的开场动画。',
  },
  metadata: {
    categories: { appearance: { title: { en: 'Appearance', zh: '外观' } } },
    labels: { 'has-settings': { title: { en: 'Settings card', zh: '带设置卡片' } } },
    sortKeys: {},
  },
  plugins: [
    {
      name: pkg.name,
      title: { en: 'DELTA CIRCUIT startup film', zh: '莱茵风开场动画' },
      description: {
        en: 'Rhine-style opening: emblem, identity card, live Skills and Plugins, then a countdown or a click into the workbench.',
        zh: '莱茵风开场：徽章、身份卡、真实的 Skills 与插件清单，结束后倒计时或点击进入工作台。',
      },
      icon: `data:image/svg+xml;base64,${icon.toString('base64')}`,
      author: 'Erillo',
      homepage: repositoryUrl,
      repository: { url: repositoryUrl },
      metadata: {
        category: 'appearance',
        keywords: ['startup', 'animation', 'splash'],
        labels: ['has-settings'],
        sortKeys: {},
      },
      versions: [
        {
          version: pkg.version,
          publishTimestamp: now,
          source: useNpm
            ? { type: 'npm', registry: 'https://registry.npmjs.org' }
            : { type: 'git', url: repositoryUrl, commit, path: '.' },
          engines: { dsh: '>=0.2.0-0' },
        },
      ],
    },
  ],
};

mkdirSync(join(root, 'market'), { recursive: true });
writeFileSync(join(root, 'market', 'index.json'), `${JSON.stringify(index, null, 2)}\n`, 'utf8');
console.log(`wrote market/index.json (${useNpm ? 'npm' : `git ${commit}`})`);

try {
  const validator = await import('@deepseek-ai/dsh-plugin-market-index');
  const parsed = validator.parseMarketIndex(index, `${repositoryUrl}/raw/main/market/index.json`);
  console.log('validated:', parsed.plugins.map(plugin => `${plugin.name}@${plugin.versions.map(v => v.version).join(',')}`).join(' '));
} catch (error) {
  console.log('validator unavailable, skipped:', error.code ?? error.message);
}