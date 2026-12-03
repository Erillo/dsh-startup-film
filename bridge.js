/* Runs only inside the startup iframe: keeps the film's local endpoints under
   the plugin prefix so no official DSH API is shadowed. */
(() => {
  const request = window.fetch.bind(window);
  const PREFIX = '/__dsh_rhine';
  const owned = input => typeof input === 'string' && (
    ['/api/profile', '/api/load', '/api/access'].includes(input)
    || input.startsWith('/api/access/')
    || input.startsWith('/assets/voice/')
  );
  window.fetch = (input, init) => request(owned(input) ? PREFIX + input : input, init);
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.dataset.runtime = 'native';
    const badge = document.querySelector('.brand-bottom em');
    if (badge) badge.textContent = 'NATIVE';
    const help = document.querySelector('.control-panel .help');
    if (help) {
      help.textContent = 'Enter / Space · 继续当前阶段　Esc · 返回 Harness　C · 收起设置　M · 静音。真实数据来自当前 DSH 工作区的 Skills 与已挂载插件；动画由本地 rhine-startup 插件提供，可在 设置 → 插件 中关闭。';
    }
  });
})();