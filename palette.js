// Apply the saved palette before the first paint. An explicit link takes precedence.
(() => {
  const names = {
    tide: 'Tidal Blue',
    cobalt: 'Cobalt',
    midnight: 'Midnight',
    breeze: 'Ocean Breeze',
    sky: 'Summer Sky',
    blush: 'Blush',
    peach: 'Peach',
  };
  // Each side of the local comparison has an independent, temporary palette.
  const comparing = window.frameElement?.hasAttribute('data-compare');
  const key = 'vertiband-palette';
  const root = document.documentElement;
  const url = new URL(location.href);
  const requested = url.searchParams.get('palette');
  const valid = (value) => Object.hasOwn(names, value);
  function saved() {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  const previous = saved();
  root.dataset.palette = valid(requested) ? requested : valid(previous) ? previous : 'tide';

  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.querySelector('.palette');
    const toggle = picker.querySelector('summary');
    const list = picker.querySelector('[role="group"]');
    const buttons = Object.entries(names).map(([id, label]) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.dataset.palette = id;
      option.innerHTML = '<i aria-hidden="true"></i>' + label;
      option.addEventListener('click', () => {
        apply(id, true);
        if (picker.open) close();
      });
      list.append(option);
      return option;
    });
    function close() {
      picker.open = false;
      toggle.focus({ preventScroll: true });
    }
    function apply(id, updateLink) {
      root.dataset.palette = id;
      toggle.querySelector('span').textContent = names[id];
      toggle.setAttribute('aria-label', 'Color palette, ' + names[id]);
      buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.palette === id));
      const theme = document.querySelector('meta[name="theme-color"]');
      if (theme) theme.content = getComputedStyle(root).getPropertyValue('--studio').trim();
      const film = document.querySelector('.film');
      if (film)
        film.href = 'assets/current/VertiBand-intro' + (id === 'cobalt' ? '' : '-' + id) + '.mp4';
      if (!comparing && updateLink && location.protocol !== 'file:') {
        const link = new URL(location.href);
        link.searchParams.set('palette', id);
        history.replaceState(history.state, '', link);
      }
      if (comparing) {
        window.dispatchEvent(new Event('palettechange'));
        return;
      }
      let persist = location.protocol !== 'file:';
      try {
        localStorage.setItem(key, id);
      } catch {
        persist = false;
      }
      // File URLs may have an independent storage area per page.
      if (!persist) {
        for (const link of document.querySelectorAll('a[href*=".html"]')) {
          const target = new URL(link.href);
          if (target.origin !== location.origin) continue;
          target.searchParams.set('palette', id);
          link.href = target;
        }
      }
      window.dispatchEvent(new Event('palettechange'));
    }
    apply(root.dataset.palette, false);
    picker.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && picker.open) {
        e.preventDefault();
        close();
        return;
      }
      if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
      if (!picker.open && ['Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      picker.open = true;
      const i = buttons.indexOf(e.target);
      const next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? buttons.length - 1
            : i < 0
              ? buttons.findIndex((b) => b.dataset.palette === root.dataset.palette)
              : (i + buttons.length + (e.key === 'ArrowUp' ? -1 : 1)) % buttons.length;
      buttons[next].focus({ preventScroll: true });
    });
    for (const type of ['click', 'focusin'])
      document.addEventListener(type, (e) => {
        if (!picker.contains(e.target)) picker.open = false;
      });
    window.addEventListener('pageshow', (e) => {
      if (comparing || !e.persisted) return;
      const id = saved();
      if (valid(id) && id !== root.dataset.palette) apply(id, true);
    });
  });
})();
