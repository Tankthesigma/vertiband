// The camera follows the posterior canal in the magnified view. This is an
// illustration of one possible path, independent of sensor data or elapsed time.
(() => {
  const section = document.querySelector('.anatomy');
  const stage = section.querySelector('.anatomy-stage');
  const scene = section.querySelector('.ear-scene');
  const head = scene.querySelector('.ear-head');
  const canvas = head.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const beacon = head.querySelector('.ear-beacon');
  const lens = scene.querySelector('.lens');
  const ear = scene.querySelector('.labyrinth');
  const leader = scene.querySelector('.ear-leader path');
  const tip = scene.querySelector('.ear-leader circle');
  const route = ear.querySelector('.crystal-path');
  const cluster = ear.querySelector('.otoconia');
  const rail = section.querySelector('.ear-steps');
  const buttons = [...rail.querySelectorAll('button')];
  const copy = [...section.querySelectorAll('.ear-copy > div')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.querySelector('.header');
  const last = buttons.length - 1;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const mix = (x, y, f) => x + (y - x) * f;

  // Left vestibule projected from the same camera as the rendered head, every fourth frame.
  const centers = [[365, 312], [376, 310], [384, 309], [390, 308], [394, 307], [394, 305], [393, 304], [388, 303], [381, 301], [366, 310], [348, 316], [332, 319], [322, 322], [319, 322], [322, 318], [329, 307], [337, 288], [334, 278], [330, 267], [325, 258], [319, 249], [312, 241], [305, 234], [299, 227], [292, 222], [289, 216], [287, 211], [286, 208], [287, 206], [288, 207], [291, 209], [295, 213], [300, 219], [327, 218], [347, 229], [354, 250], [339, 279], [309, 311], [314, 313], [333, 314], [365, 313]];
  const source = 'assets/current/epley/';
  const sheets = new Map();
  let requested = 0;
  let painted = -1;
  let layout;
  let visible = false;
  let distance = 0;
  let current = 0;
  let destination = 0;
  let step = 0;
  let task = 0;
  let previous = 0;

  // Sheet zero contains all six stills. Keep just the current and nearby motion
  // sheets decoded, so a phone needn't retain 161 full-resolution images.
  function load(id) {
    if (sheets.has(id) || id < 0 || id > 20) return;
    const image = new Image();
    sheets.set(id, image);
    image.onload = () => {
      if (sheets.get(id) === image) paintHead();
    };
    image.src = source + id + '.webp';
  }
  function paintHead() {
    const group = Math.ceil(requested / 8);
    const moving = !reduced.matches && !navigator.connection?.saveData;
    if (moving) {
      for (const id of sheets.keys()) {
        if (id && Math.abs(id - group) > 2) sheets.delete(id);
      }
      for (const id of [group, group + 1, group - 1]) load(id);
    }
    let image = sheets.get(group);
    let frame = requested;
    let cell = (frame - 1) % 8;
    let columns = 4;
    if (!frame || !moving || !image?.naturalWidth) {
      image = sheets.get(0);
      cell = Math.round(requested / 32);
      columns = 3;
      frame = cell * 32;
    }
    if (!image?.naturalWidth || painted === frame) return;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(image, (cell % columns) * size, Math.floor(cell / columns) * size,
      size, size, 0, 0, size, size);
    painted = frame;
    pointToEar(frame);
  }
  function pointToEar(frame) {
    const i = Math.floor(frame / 4);
    const a = centers[i], b = centers[i + 1] || a;
    const u = mix(a[0], b[0], frame % 4 / 4) / 600;
    const v = mix(a[1], b[1], frame % 4 / 4) / 600;
    beacon.style.left = u * 100 + '%';
    beacon.style.top = v * 100 + '%';
    const { left, top, width, cx, cy, r } = layout;
    const x = left + width * u, y = top + width * v;
    const theta = Math.atan2(cy - y, cx - x);
    const dx = Math.cos(theta), dy = Math.sin(theta);
    const x2 = cx - dx * r, y2 = cy - dy * r;
    leader.setAttribute('d', 'M' + (x + dx * width * .09) + ' ' + (y + dy * width * .09) + ' L' + x2 + ' ' + y2);
    tip.setAttribute('cx', x2);
    tip.setAttribute('cy', y2);
  }

  // A small spread of particles settles after each change in orientation.
  const total = route.getTotalLength();
  const grains = [[-19, 0, .65], [-10, 8, .72], [-9, -8, .83], [1, 1, 1.1],
    [5, -12, .55], [14, -4, .9], [13, 10, .64], [23, 4, .45]].map(([offset, normal, size], i) => {
    const grain = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    grain.setAttribute('href', '#grain');
    cluster.append(grain);
    return { grain, offset, normal, size, spin: i * 31 };
  });
  const stops = [24, 24, 287, 455, total - 32, total - 5];
  const angles = [0, 0, 14, 21, 32, 0];
  function illustrate(position) {
    const phase = Math.min(last - 1, Math.floor(position));
    const t = position - phase;
    const motion = smooth((t - .04) / .65);
    const settle = smooth((t - .27) / .69);
    const dial = phase + motion;
    requested = Math.round(dial * 32);
    paintHead();
    rail.style.setProperty('--phase', dial);
    const rotation = 'rotate(' + mix(angles[phase], angles[phase + 1], motion) + 'deg)';
    ear.style.transform = rotation;
    beacon.style.transform = rotation;
    const arc = mix(stops[phase], stops[phase + 1], settle);
    const center = route.getPointAtLength(arc);
    beacon.style.setProperty('--crystal-x', center.x / 6 + '%');
    beacon.style.setProperty('--crystal-y', center.y / 6 + '%');
    cluster.setAttribute('transform', 'translate(' + center.x + ' ' + center.y + ')');
    for (const {grain, offset, normal, size, spin} of grains) {
      const lag = Math.sin(settle * Math.PI) * (phase === 0 ? 0 : 1);
      const at = clamp(arc + offset * (1 + .32 * lag), 0, total);
      const p = route.getPointAtLength(at);
      const prev = route.getPointAtLength(at - 1);
      const angle = Math.atan2(p.y - prev.y, p.x - prev.x);
      const x = p.x - center.x - Math.sin(angle) * normal;
      const y = p.y - center.y + Math.cos(angle) * normal;
      grain.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + (spin + arc * .78) + ') scale(' + size + ')');
    }
    const next = Math.min(last, Math.floor(position + .81));
    if (next !== step) {
      copy[step].hidden = true;
      buttons[step].removeAttribute('aria-current');
      step = next;
      copy[step].hidden = false;
      buttons[step].setAttribute('aria-current', 'step');
    }
  }
  function tick(time) {
    const dt = clamp(time - previous, 1, 50);
    previous = time;
    current = mix(current, destination, 1 - Math.exp(-dt / 75));
    if (Math.abs(destination - current) < .001 || reduced.matches) current = destination;
    illustrate(current);
    task = current === destination ? 0 : requestAnimationFrame(tick);
  }
  function move(target) {
    destination = target;
    if (!task && current !== target) {
      previous = performance.now();
      task = requestAnimationFrame(tick);
    }
  }
  function scroll() {
    if (!visible || !distance) return;
    const ratio = (bar.offsetHeight - section.getBoundingClientRect().top) / distance;
    move(clamp(ratio * (last + .52) - .22, 0, last));
  }
  function resize() {
    const available = innerHeight - bar.offsetHeight;
    scene.style.removeProperty('--room');
    const excess = stage.offsetHeight - available;
    if (excess > 1) {
      const room = scene.offsetHeight - excess - 4;
      if (room >= 210) scene.style.setProperty('--room', room + 'px');
    }
    const w = lens.offsetWidth;
    layout = {
      left: head.offsetLeft, top: head.offsetTop, width: head.offsetWidth,
      cx: lens.offsetLeft + w / 2, cy: lens.offsetTop + w / 2, r: w * .52,
    };
    const pin = !reduced.matches && innerHeight >= 580 &&
      stage.offsetHeight <= available + 2;
    section.classList.toggle('pinned', pin);
    distance = pin ? section.offsetHeight - stage.offsetHeight : 0;
    painted = -1;
    if (visible) {
      if (!pin) current = destination = step;
      illustrate(current);
      scroll();
    }
  }
  function visit(i) {
    if (distance) {
      const top = scrollY + section.getBoundingClientRect().top - bar.offsetHeight;
      window.scrollTo({top: top + distance * (i + .22) / (last + .52), behavior:'smooth'});
    } else move(i);
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => visit(i));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const next = clamp(i + (event.key === 'ArrowLeft' ? -1 : 1), 0, last);
      buttons[next].focus({preventScroll:true});
      visit(next);
    });
  });
  resize();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      load(0);
      illustrate(current);
      scroll();
    }
  }, {rootMargin:'75% 0px'}).observe(section);
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', resize);
  addEventListener('pageshow', resize);
  reduced.addEventListener('change', resize);
  document.fonts.ready.then(resize);
})();
