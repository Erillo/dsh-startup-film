/* Injected into the DSH index: claims the opening once per tab, mounts the
   isolated film, and honours the bundle's options (theme, playback mode,
   first-act hold, enter gate, caption blend). Exposes Ctrl+Shift+R and
   window.dshRhineStartup.replay() for a replay without reloading the page. */
(() => {
  const owner = Symbol.for('dsh.startup-film.overlay');
  if (window[owner]) return;
  window[owner] = true;
  const PREFIX = '/__dsh_rhine';
  let mounted = false;

  const mount = async force => {
    if (mounted) return;
    let dismiss;
    try {
      const response = await fetch(`${PREFIX}/launch`, { cache: 'no-store', headers: { 'X-DSH-Startup': 'launch' } });
      if (!response.ok) return;
      const { enabled, instance, options = {} } = await response.json();
      if (enabled !== true || typeof instance !== 'string' || !instance) return;
      const key = `dsh-startup-film:${instance}`;
      try {
        if (!force && sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, 'started');
      } catch {
        if (!force) return;
      }
      const channel = crypto.randomUUID().replaceAll('-', '');
      const hour = new Date().getHours();
      const auto = options.theme === 'dark' ? true : options.theme === 'light' ? false : (hour < 7 || hour >= 19);
      const dark = auto === true;
      const query = new URLSearchParams({
        embed: '1',
        parentOrigin: location.origin,
        channel,
        style: 'rhine',
        theme: dark ? 'dark' : 'light',
      });
      if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) query.set('motion', 'reduce');
      // Exact film palette (assets/startup-preview.html).
      const paper = dark ? '#0b1116' : '#eeeae2';
      const ink = dark ? '#e6edf0' : '#162126';
      // Caption glyphs sit a few percent off the plate: effectively invisible on
      // the flat film, while hover still reveals the window controls.
      const symbol = dark ? '#1a2025' : '#dfdcd5';
      const blend = options.captionBlend !== false;
      const chrome = document.createElement('style');
      chrome.id = 'dsh-startup-caption';
      chrome.textContent = `:root, body{--dsw-specific-sidebar-fill:${paper} !important;--dsw-alias-label-primary:${symbol} !important;}`;
      if (blend) document.head.append(chrome);
      const frame = document.createElement('iframe');
      frame.title = 'DSH startup film (DELTA CIRCUIT)';
      frame.setAttribute('allow', 'autoplay');
      frame.style.cssText = `position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:${paper}`;
      frame.src = `${PREFIX}/startup-preview.html?${query}`;
      const exit = document.createElement('button');
      exit.type = 'button';
      exit.textContent = '返回 Harness';
      exit.setAttribute('aria-label', '退出开场动画，返回 DSH');
      const baseStyle = `position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:6px 12px;border:1px solid ${dark ? '#70838c' : '#9aa8ae'};border-radius:2px;background:${paper};color:${ink};font:12px/1.4 system-ui,sans-serif;cursor:pointer`;
      exit.style.cssText = baseStyle;
      const previousFocus = document.activeElement;
      const inert = new Map();
      let boot;
      let observer;
      let pilot;
      let hooked = false;
      let closed = false;
      let finished = false;
      let torn = false;
      const isolate = node => {
        if (node.nodeType !== 1 || node === frame || node === exit || inert.has(node)) return;
        inert.set(node, node.inert);
        node.inert = true;
      };
      const containFocus = event => { if (event.target !== frame && event.target !== exit) frame.focus(); };
      const keys = event => {
        if (event.key === 'Escape') { event.preventDefault(); dismiss(); return; }
        if (finished && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); dismiss(); }
      };
      const close = event => {
        if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
        if (event.data?.source !== 'dsh-startup' || event.data.channel !== channel) return;
        if (event.data.type === 'complete') finish();
        if (event.data.type === 'skip') dismiss();
      };
      // The opening ends on its own last frame. With `enterGate: click` the
      // workbench waits for a deliberate click; `auto` counts down instead.
      const finish = () => {
        if (finished || closed) return;
        finished = true;
        clearInterval(pilot);
        frame.style.pointerEvents = 'none';
        frame.setAttribute('aria-hidden', 'true');
        exit.textContent = '进入 Harness';
        exit.setAttribute('aria-label', '进入 DSH 工作台');
        exit.style.cssText = `${baseStyle}padding:9px 18px;font:600 13px/1.4 system-ui,sans-serif;border-color:${dark ? '#9aa8ae' : '#70838c'}`;
        window.removeEventListener('focusin', containFocus, true);
        exit.focus({ preventScroll: true });
        if (options.enterGate === 'auto') {
          const seconds = Math.min(30, Math.max(1, Number(options.autoEnterDelay) || 6));
          let left = seconds;
          exit.textContent = `进入 Harness · ${left}s`;
          const tick = setInterval(() => {
            left -= 1;
            if (left <= 0) { clearInterval(tick); dismiss(); return; }
            exit.textContent = `进入 Harness · ${left}s`;
          }, 1000);
        }
      };
      const teardown = () => {
        if (torn) return;
        torn = true;
        for (const [node, wasInert] of inert) node.inert = wasInert;
        frame.remove();
        exit.remove();
        if (blend) chrome.remove();
        if (previousFocus?.isConnected && !previousFocus.inert) previousFocus.focus?.();
        mounted = false;
      };
      dismiss = () => {
        if (closed) return;
        closed = true;
        clearTimeout(boot);
        clearInterval(pilot);
        observer?.disconnect();
        window.removeEventListener('focusin', containFocus, true);
        window.removeEventListener('message', close);
        window.removeEventListener('keydown', keys);
        exit.removeEventListener('click', dismiss);
        try { sessionStorage.setItem(key, 'done'); } catch { /* earlier claim suffices */ }
        const reduced = matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
        if (reduced) { teardown(); return; }
        // Hand the window back with a crossfade instead of a hard cut.
        frame.style.transformOrigin = '50% 50%';
        frame.style.transition = 'opacity 460ms cubic-bezier(.22,.61,.36,1), transform 460ms cubic-bezier(.22,.61,.36,1)';
        frame.style.transform = 'scale(1.018)';
        frame.style.opacity = '0';
        exit.style.transition = 'opacity 280ms ease';
        exit.style.opacity = '0';
        setTimeout(teardown, 500);
      };
      for (const node of document.body.children) isolate(node);
      observer = new MutationObserver(changes => {
        for (const change of changes) for (const node of change.addedNodes) isolate(node);
      });
      observer.observe(document.body, { childList: true });
      window.addEventListener('focusin', containFocus, true);
      window.addEventListener('message', close);
      window.addEventListener('keydown', keys);
      exit.addEventListener('click', dismiss);
      frame.addEventListener('error', dismiss, { once: true });
      // Only a film that never renders counts as failed; a long interactive
      // performance must never be timed out from under the viewer.
      boot = setTimeout(() => {
        try {
          const doc = frame.contentDocument;
          if (!doc || doc.readyState !== 'complete' || !doc.querySelector('canvas')) dismiss();
        } catch { dismiss(); }
      }, 20000);
      mounted = true;
      document.body.append(frame, exit);
      frame.focus();
      if (matchMedia?.('(prefers-reduced-motion: reduce)').matches !== true) {
        frame.style.opacity = '0';
        requestAnimationFrame(() => {
          frame.style.transition = 'opacity 320ms ease';
          frame.style.opacity = '1';
        });
      }
      // Drive only what the options ask for: start the film, optionally switch
      // it to 连续播放 or park it after act 1, detect the finale, and rescue a
      // real stall (a playing stage that has not advanced for 8 s).
      const continuous = options.autoPlay === 'continuous';
      const holdAfterFirstAct = options.holdAfterFirstAct === true;
      let launched = false;
      let modeTries = 0;
      let heldAfterFirstAct = false;
      let lastChapter = null;
      let stuckSince = 0;
      pilot = setInterval(() => {
        try {
          const doc = frame.contentDocument;
          if (!doc || doc.readyState !== 'complete') return;
          if (!hooked) {
            hooked = true;
            doc.addEventListener('keydown', event => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              event.stopPropagation();
              dismiss();
            }, true);
          }
          if (finished) return;
          if (doc.body.classList.contains('finale')) { finish(); return; }
          const play = doc.getElementById('play');
          if (!play) return;
          if (continuous && !launched) {
            const mode = doc.getElementById('interactive');
            if (mode && mode.textContent.trim() === '三段交互' && modeTries < 10) {
              modeTries++;
              mode.click();
              return;
            }
          }
          if (!launched) {
            if (!play.disabled) { play.click(); launched = true; }
            return;
          }
          const label = play.textContent.trim();
          if (label === '重播') { finish(); return; }
          const chapterOf = () => {
            const act = doc.querySelector('button.chapter[aria-current="step"]');
            return act ? act.getAttribute('data-phase') : null;
          };
          if (holdAfterFirstAct && !heldAfterFirstAct) {
            if (chapterOf() === '1' && label === '暂停') {
              heldAfterFirstAct = true;
              play.click();
              return;
            }
            if (chapterOf() !== '0' && chapterOf() !== null && chapterOf() !== '1') heldAfterFirstAct = true;
          }
          if (continuous && (label === '开始' || label === '继续')) { play.click(); return; }
          // 开始 / 继续 means the film is parked at a checkpoint: leave it alone.
          if (label !== '暂停') { stuckSince = 0; lastChapter = null; return; }
          const chapter = chapterOf();
          if (chapter !== lastChapter) { lastChapter = chapter; stuckSince = 0; return; }
          stuckSince += 250;
          if (stuckSince >= 8000) {
            const last = doc.querySelector('button.chapter[data-phase="5"]');
            if (last) last.click();
            stuckSince = 0;
          }
        } catch { /* frame not ready yet */ }
      }, 250);
    } catch (error) {
      dismiss?.();
      mounted = false;
      console.warn('DSH startup film unavailable:', error?.message);
    }
  };

  window.dshStartupFilm = Object.freeze({
    replay: () => { void mount(true); },
    playing: () => mounted,
  });
  window.addEventListener('keydown', event => {
    if (event.altKey || !event.ctrlKey || !event.shiftKey) return;
    if (event.key !== 'R' && event.key !== 'r') return;
    event.preventDefault();
    void mount(true);
  }, true);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { void mount(false); }, { once: true });
  else void mount(false);
})();