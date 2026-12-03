/* Browser half: the startup film's settings card inside 设置 → 插件.
   Reads and writes the host's own /__dsh_rhine/api/config endpoint, so the
   behaviour can be changed without editing YAML or restarting the app. */
window.__ModuleLoader__.load({
  id: 'dsh-startup-film',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = '/__dsh_rhine';
    const zh = (() => {
      try { return String(navigator.language || '').toLowerCase().startsWith('zh'); } catch { return false; }
    })();

    const copy = zh ? {
      title: '开场动画',
      theme: '配色',
      themeAuto: '跟随时间（白天纸白 / 夜间深色）',
      themeLight: '始终纸白',
      themeDark: '始终深色',
      play: '播放方式',
      playInteractive: '三段交互（每段停一下）',
      playContinuous: '连续播放',
      hold: '第一幕结束后停住',
      gate: '结束方式',
      gateClick: '等我点「进入 Harness」',
      gateAuto: '倒计时自动进入',
      seconds: '倒计时秒数',
      blend: '标题栏按钮融入画面（Windows）',
      sound: '旁白与音效',
      enabled: '启用开场动画',
      save: '保存',
      replay: '立即重播',
      saved: '已保存，下次打开界面生效',
      saving: '正在保存…',
      failed: '保存失败：',
      loading: '正在读取…',
      note: '改动保存在本机 ~/.dsh/startup-animation/options.json，不改插件文件。',
      replayNote: '重播只影响当前窗口。',
    } : {
      title: 'Startup film',
      theme: 'Palette',
      themeAuto: 'Follow the clock (paper by day, dark at night)',
      themeLight: 'Always paper',
      themeDark: 'Always dark',
      play: 'Playback',
      playInteractive: 'Interactive (pause at each checkpoint)',
      playContinuous: 'Continuous',
      hold: 'Hold after the first act',
      gate: 'Ending',
      gateClick: 'Wait for “进入 Harness”',
      gateAuto: 'Count down, then enter',
      seconds: 'Countdown seconds',
      blend: 'Blend the window buttons into the film (Windows)',
      sound: 'Narration and sound',
      enabled: 'Enable the startup film',
      save: 'Save',
      replay: 'Replay now',
      saved: 'Saved — applies next time the page opens',
      saving: 'Saving…',
      failed: 'Save failed: ',
      loading: 'Loading…',
      note: 'Stored locally in ~/.dsh/startup-animation/options.json; plugin files stay untouched.',
      replayNote: 'Replay affects this window only.',
    };

    const label = value => h('span', { style: { fontSize: 13, lineHeight: '20px' } }, value);
    const row = (title, control, hint) => h('label', {
      key: title,
      style: { display: 'grid', gridTemplateColumns: '220px minmax(0,1fr)', gap: 12, alignItems: 'center', padding: '6px 0' },
    },
      h('span', { style: { fontSize: 12, opacity: 0.78 } }, title),
      h('span', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } }, control,
        hint ? h('span', { style: { fontSize: 11, opacity: 0.55 } }, hint) : null));

    const select = (value, options, onChange, disabled) => h('select', {
      value,
      disabled: Boolean(disabled),
      onChange: event => onChange(event.target.value),
      style: {
        minWidth: 220, padding: '6px 8px', fontSize: 13, borderRadius: 4,
        color: 'var(--dsw-alias-label-primary, inherit)',
        background: 'var(--dsw-specific-input-major, rgba(127,127,127,.08))',
        border: '1px solid var(--dsw-alias-line, rgba(127,127,127,.35))',
      },
    }, options.map(([key, text]) => h('option', { key, value: key }, text)));

    const toggle = (checked, onChange) => h('input', {
      type: 'checkbox', checked, onChange: event => onChange(event.target.checked),
      style: { width: 16, height: 16 },
    });

    function Card() {
      const [state, setState] = React.useState(null);
      const [status, setStatus] = React.useState('');
      const [busy, setBusy] = React.useState(false);

      React.useEffect(() => {
        let alive = true;
        (async () => {
          try {
            const response = await fetch(`${NS}/api/config`, { cache: 'no-store' });
            const payload = await response.json();
            if (alive) setState({ ...payload.options, enabled: payload.enabled });
          } catch (error) {
            if (alive) setStatus(`${copy.failed}${error.message}`);
          }
        })();
        return () => { alive = false; };
      }, []);

      const update = key => value => setState(current => ({ ...current, [key]: value }));

      const save = async () => {
        setBusy(true);
        setStatus(copy.saving);
        try {
          const profile = await (await fetch(`${NS}/api/profile`, { cache: 'no-store' })).json();
          const response = await fetch(`${NS}/api/config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-DSH-Token': profile.token },
            body: JSON.stringify(state),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload = await response.json();
          setState({ ...payload.options, enabled: payload.enabled });
          setStatus(copy.saved);
        } catch (error) {
          setStatus(`${copy.failed}${error.message}`);
        } finally {
          setBusy(false);
        }
      };

      const replay = () => {
        try { window.dshStartupFilm?.replay?.(); setStatus(copy.replayNote); }
        catch (error) { setStatus(`${copy.failed}${error.message}`); }
      };

      if (!state) {
        return h('div', { style: { padding: '8px 0', fontSize: 12, opacity: 0.7 } }, status || copy.loading);
      }

      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4, padding: '4px 0 8px' } },
        h('div', { style: { fontSize: 14, fontWeight: 600, marginBottom: 2 } }, copy.title),
        row(copy.enabled, toggle(state.enabled !== false, update('enabled'))),
        row(copy.theme, select(state.theme, [['auto', copy.themeAuto], ['light', copy.themeLight], ['dark', copy.themeDark]], update('theme'))),
        row(copy.play, select(state.autoPlay, [['interactive', copy.playInteractive], ['continuous', copy.playContinuous]], update('autoPlay'))),
        row(copy.hold, toggle(state.holdAfterFirstAct === true, update('holdAfterFirstAct'))),
        row(copy.gate, select(state.enterGate, [['click', copy.gateClick], ['auto', copy.gateAuto]], update('enterGate'))),
        row(copy.seconds, h('input', {
          type: 'number', min: 1, max: 30, value: state.autoEnterDelay ?? 6,
          disabled: state.enterGate !== 'auto',
          onChange: event => update('autoEnterDelay')(Number(event.target.value)),
          style: {
            width: 90, padding: '6px 8px', fontSize: 13, borderRadius: 4,
            color: 'var(--dsw-alias-label-primary, inherit)',
            background: 'var(--dsw-specific-input-major, rgba(127,127,127,.08))',
            border: '1px solid var(--dsw-alias-line, rgba(127,127,127,.35))',
          },
        })),
        row(copy.blend, toggle(state.captionBlend !== false, update('captionBlend'))),
        row(copy.sound, toggle(state.sound !== false, update('sound'))),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 } },
          h('button', {
            type: 'button', onClick: save, disabled: busy,
            style: {
              padding: '7px 16px', fontSize: 13, borderRadius: 4, cursor: busy ? 'default' : 'pointer',
              color: 'var(--dsw-alias-label-primary, inherit)',
              border: '1px solid var(--dsw-alias-line, rgba(127,127,127,.35))',
              background: 'var(--dsw-specific-sidebar-fill, transparent)',
            },
          }, copy.save),
          h('button', {
            type: 'button', onClick: replay,
            style: {
              padding: '7px 14px', fontSize: 13, borderRadius: 4, cursor: 'pointer',
              color: 'var(--dsw-alias-label-primary, inherit)',
              border: '1px dashed var(--dsw-alias-line, rgba(127,127,127,.35))',
              background: 'transparent',
            },
          }, copy.replay),
          status ? label(status) : null),
        h('div', { style: { fontSize: 11, opacity: 0.5, marginTop: 6 } }, copy.note));
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('plugins.item', () => ctx.slots.register({
          name: 'plugins.item',
          id: 'startup-film',
          order: 45,
          label: () => copy.title,
        }, Card));
      },
    };
  },
});