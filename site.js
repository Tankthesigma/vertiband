const header = document.querySelector('.header');
const menu = header.querySelector('.menu');
const links = [...header.querySelectorAll('nav a')];
const chapters = links.map((link) => document.querySelector(link.hash));

function toggleMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
function trackPage() {
  header.classList.toggle('solid', scrollY > 28);
  header.style.setProperty(
    '--read',
    Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)),
  );
  const active = chapters.findIndex((section) => {
    const rect = section.getBoundingClientRect();
    if (section.id === 'redesign')
      return (
        scrollY > innerHeight * 0.25 &&
        document.getElementById('bppv').getBoundingClientRect().top > innerHeight * 0.35
      );
    const end = section.id === 'device' ? document.getElementById('tracking').getBoundingClientRect().bottom : rect.bottom;
    return rect.top <= innerHeight * 0.35 && end > innerHeight * 0.35;
  });
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
menu.addEventListener('click', () => {
  toggleMenu(!header.classList.contains('open'));
  if (header.classList.contains('open')) links[0].focus();
});
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', (event) => {
  if (!header.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:900px)').addEventListener('change', () => toggleMenu(false));
addEventListener('resize', trackPage);
addEventListener('scroll', trackPage, { passive: true });
trackPage();

// Preserve the useful entry points from the earlier site.
function followHash() {
  const target = { problem: 'device', method: 'app', compare: 'evidence', overview: 'device' }[
    location.hash.slice(1)
  ];
  if (typeof target === 'string') document.getElementById(target).scrollIntoView();
  if (location.hash === '#home') window.scrollTo({ top: 0 });
  if (location.hash === '#reserve') document.getElementById('reserve').open = true;
}
addEventListener('hashchange', followHash);
followHash();

const sound = new Audio();
const transcript = document.querySelector('.transcript');
const status = document.getElementById('status');
let activeCue;
const wave = document.querySelector('.sound');
sound.addEventListener('timeupdate', () => {
  if (activeCue?.contains(wave) && sound.duration) {
    wave.style.setProperty('--progress', (100 * sound.currentTime) / sound.duration + '%');
  }
});
let transcriptTimer;
function stopCue() {
  sound.pause();
  if (!activeCue) return;
  activeCue.classList.remove('playing');
  activeCue.style.removeProperty('--played');
  activeCue.querySelector('use').setAttribute('href', '#play');
  activeCue.setAttribute('aria-label', activeCue.dataset.label);
  const label = activeCue.querySelector('.audio-label');
  if (label) {
    label.textContent = 'Hear a voice cue';
    transcriptTimer = setTimeout(() => transcript.classList.remove('visible'), 1700);
  }
  activeCue = null;
}
sound.addEventListener('ended', stopCue);
addEventListener('pagehide', stopCue);
function cueDuration(clip) {
  const seconds = Math.round(Number(clip.dataset.duration));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
for (const button of document.querySelectorAll('[data-cue]')) {
  const isSample = button.classList.contains('clip');
  const duration = button.dataset.duration ? ' ' + cueDuration(button) : '';
  const quote = isSample ? button.querySelector('span').textContent + duration : '';
  button.dataset.label =
    button.getAttribute('aria-label') || (quote ? 'Play voice cue ' + quote : 'Hear a voice cue');
  button.setAttribute('aria-label', button.dataset.label);
  button.addEventListener('click', async () => {
    const stopping = activeCue === button;
    stopCue();
    if (stopping) return;
    activeCue = button;
    status.textContent = '';
    button.classList.add('playing');
    button.querySelector('use').setAttribute('href', '#pause');
    button.setAttribute(
      'aria-label',
      button.classList.contains('listen') ? 'Stop voice cue' : 'Stop cue ' + quote,
    );
    const label = button.querySelector('.audio-label');
    if (label) {
      clearTimeout(transcriptTimer);
      wave.style.setProperty('--progress', '0%');
      label.textContent = 'Stop voice cue';
      transcript.classList.add('visible');
    }
    sound.src = 'assets/current/voice/' + button.dataset.cue + '.wav';
    try {
      await sound.play();
    } catch (error) {
      if (activeCue === button && error.name !== 'AbortError') {
        stopCue();
        button.dispatchEvent(new Event('cueerror', { bubbles: true }));
        status.textContent = 'Audio unavailable. Read the transcript instead.';
        if (label) label.textContent = 'Audio unavailable';
      }
    }
  });
}

// One camera path drives native scrolling, the short film, and the interactive viewer.
const hero = document.querySelector('.hero');
const sequence = document.querySelector('.sequence');
const instrument = document.querySelector('.instrument');
const canvas = instrument.querySelector('.stage');
const band = document.querySelector('.band');
const title = document.querySelector('#title');
const detail = document.querySelector('.detail');
const comparison = document.querySelector('.comparison');
const views = document.querySelector('.views');
const controls = document.querySelector('.hero-bottom');
const dial = document.querySelector('.dial-ticks div');
const angle = document.querySelector('.angle');
const film = document.querySelector('.film');
const stopFilm = document.querySelector('.stop-film');
const timeline = document.querySelector('.timeline');
const inspect = document.querySelector('.inspect');
const orbit = document.querySelector('.orbit');
const beacon = document.querySelector('.beacon');
const trace = document.querySelector('.trace');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width:740px)');
const widePhone = matchMedia('(max-height:540px)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b));
const mix = (a, b, t) => a + (b - a) * t;
function ease(v, a = 0, b = 1) {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const wrap = (v) => ((v % 360) + 360) % 360;
const arcPoint = (degrees, radius = 1) => {
  const t = (degrees * Math.PI) / 180;
  return [600 + 579 * Math.sin(t) * radius, 125 + 109 * Math.cos(t) * radius];
};
let ticks = '';
for (let i = 0; i < 360; i += 2) {
  ticks += 'M' + arcPoint(i, 0.989) + 'L' + arcPoint(i, i % 10 === 0 ? 0.965 : 0.979);
}
const tickPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
tickPath.setAttribute('d', ticks);
document.querySelector('.marks').append(tickPath);

let render, layout, animation, last, grab, playing, opening;
let yaw = 27,
  pitch = 26,
  zoom = 0,
  speed = 0;
let targetYaw = yaw,
  targetPitch = pitch,
  targetZoom = 0;
let progress = 0,
  scrollGoal = 0,
  interactive = false;
const duration = 12100;
const transport = document.querySelector('.film-controls');
const pauseFilm = document.querySelector('.pause-film');
const clock = document.querySelector('.film-clock');
timeline.max = duration;
let pausedAt = null;
function setFilmPause(ms) {
  pausedAt = ms;
  pauseFilm.setAttribute('aria-label', ms === null ? 'Pause film' : 'Resume film');
  pauseFilm.querySelector('use').setAttribute('href', ms === null ? '#pause' : '#play');
  invalidate();
}
pauseFilm.addEventListener('click', () => {
  if (pausedAt === null) setFilmPause(clamp(performance.now() - playing, 0, duration - 1));
  else {
    playing = performance.now() - pausedAt;
    setFilmPause(null);
  }
});
timeline.addEventListener('input', () => {
  const frame = Math.min(duration - 1, timeline.valueAsNumber);
  if (pausedAt === null) playing = performance.now() - frame;
  else pausedAt = frame;
  invalidate();
});
const cache = new Map();
let activeFrame;
function showFrame(i) {
  i = wrap(Math.round((i - 27) / 5) * 5) / 5;
  if (activeFrame === i) return;
  activeFrame = i;
  function load(n) {
    const k = (n + 72) % 72;
    if (!cache.has(k)) {
      if (cache.size > 12) cache.delete(cache.keys().next().value);
      const img = new Image();
      img.src = 'assets/current/spin/' + k + '.webp';
      cache.set(k, img);
    }
    return cache.get(k);
  }
  const img = load(i);
  const paint = () => {
    if (activeFrame === i) band.src = img.src;
  };
  if (img.complete && img.naturalWidth) paint();
  else img.onload = paint;
  if (!navigator.connection?.saveData && !reduced.matches) {
    load(i - 1);
    load(i + 1);
  }
}

function setupStudio() {
  try {
    render = createStudio(canvas);
  } catch {
    render = null;
  }
  hero.classList.toggle('has-gl', !!render);
}
function measure() {
  const width = instrument.clientWidth,
    height = instrument.clientHeight;
  const mobile = compact.matches && !widePhone.matches;
  const w = mobile ? Math.min(width * 0.925, height * 0.71) : Math.min(width * 0.625, height * 0.953);
  const h = mobile ? Math.min(height * 0.344, width * 0.705) : Math.min(height * 0.517, width * 0.434);
  layout = { width, height, mobile, w, h, cx: width * 0.5, cy: height * (mobile ? 0.441 : 0.537) };
}
function invalidate() {
  if (!animation) animation = requestAnimationFrame(updateScene);
}
function scrollScene() {
  if (playing) endFilm(false);
  const length = sequence.offsetHeight - hero.offsetHeight;
  scrollGoal = interactive && length > 0 ? clamp(-sequence.getBoundingClientRect().top / length) : 0;
  if (scrollGoal > 0.008) opening = 0;
  if (scrollGoal !== progress) invalidate();
}
function resizeStudio() {
  interactive = !reduced.matches && !widePhone.matches;
  sequence.classList.toggle('cinematic', interactive);
  if (!interactive && playing) endFilm(false);
  if (!interactive) opening = 0;
  measure();
  scrollScene();
  progress = scrollGoal;
  invalidate();
}

// The camera first moves in on the front panel, then cranes up and crosses
// to the right so the previous headset can enter from the other side.
function poseAt(t, intro) {
  const { width, height, mobile, w, h, cx, cy } = layout;
  const macro = ease(t, 0.035, 0.395);
  const compare = ease(t, 0.56, 0.905);
  const close = macro - compare;
  const overhead = Math.sin(Math.PI * compare);
  const rise = 1 - intro;
  const frame = { ...layout };
  let az = yaw,
    el = pitch,
    roll = 17,
    focus = zoom;
  if (rise > 0) {
    az -= rise * 91;
    el += rise * 23;
    roll -= rise * 36;
    focus += rise * 0.77;
  }
  const front = az + (wrap(-27 - az + 180) - 180);
  az = mix(az, front, macro) + compare * 55;
  el = mix(el, 19, macro) + overhead * 57 + compare * 8;
  roll = mix(roll, -10, macro) + compare * 25 + overhead * 11;
  focus = mix(focus, mobile ? 1.03 : 1.29, macro) * (1 - ease(compare, 0, 0.52));
  frame.cx = mix(
    mix(cx, width * (mobile ? 0.49 : 0.675), macro),
    width * (mobile ? 0.74 : 0.725),
    compare,
  );
  frame.cy = mix(
    mix(cy, height * (mobile ? 0.306 : 0.534), macro),
    height * (mobile ? 0.475 : 0.514),
    compare,
  );
  frame.w = mix(w, width * (mobile ? 0.45 : 0.345), compare);
  frame.h = mix(h, height * (mobile ? 0.245 : 0.355), compare) + height * 0.15 * overhead;
  frame.cy += rise * height * 0.046;
  if (!mobile) frame.cx += close * width * 0.018;
  hero.style.setProperty('--scrim', mobile ? 0 : close);
  const beam =
    -0.07 - 1.3 * rise + 0.26 * Math.sin(t * Math.PI * 3) + clamp(speed * 0.0006, -0.55, 0.55);
  hero.style.setProperty('--light-shift', (beam + 0.07) * 4 + '%');
  if (render) render(az, el, roll, focus, beam, frame);
  else {
    showFrame(az);
    band.style.left = frame.cx + 'px';
    band.style.top = frame.cy + 'px';
    const far = Math.abs(Math.cos(((az + 25) * Math.PI) / 180));
    const fit = Math.min(frame.w, frame.h * (1.43 + 0.61 * far));
    band.style.width = fit * (1.06 + focus * 0.44) + 'px';
  }
  const lift = ease(t, 0.015, 0.27);
  title.style.translate = '0 ' + -height * 0.062 * lift + 'px';
  title.style.scale = 1 - 0.73 * lift;
  title.style.opacity = 1 - ease(t, 0.12, 0.26);
  title.style.zIndex = t > 0.035 ? '4' : '0';
  orbit.style.opacity = (1 - ease(t, 0.04, 0.305)) * (1 - zoom * 0.95);
  orbit.style.rotate = rise * -9 + Math.sin((az * Math.PI) / 180) * 2 - 1 + 'deg';
  const [x, y] = arcPoint(az);
  beacon.setAttribute('cx', x);
  beacon.setAttribute('cy', y);
  trace.setAttribute(
    'd',
    Array.from({ length: 21 }, (_, i) => (i ? 'L' : 'M') + arcPoint(az + i - 10)).join(''),
  );
  dial.style.translate = -((wrap(az - 27) * 2) % 40) + 'px 0';
  angle.textContent = String(Math.round(wrap(az)) % 360).padStart(3, '0') + '°';
  const introUI = ease(intro, 0.72, 1);
  const ui = (1 - ease(t, 0, 0.145)) * introUI;
  for (const element of [views, controls]) {
    element.style.opacity = ui;
    element.style.translate = '0 ' + (1 - ui) * 16 + 'px';
    element.inert = t > 0.13 || !!playing;
  }
  hero.style.setProperty('--spot-x', (100 * frame.cx) / width + '%');
  hero.style.setProperty('--spot-y', (100 * frame.cy) / height + '%');
  hero.style.setProperty('--shade', 0.74 * close + 0.34 * compare);
  hero.classList.toggle('showing-detail', t > 0.13);
  if (interactive) {
    const copy = ease(t, 0.25, 0.405) - ease(t, 0.53, 0.65);
    detail.style.opacity = copy;
    detail.style.translate = '0 ' + (1 - copy) * 28 + 'px';
    const pair = ease(t, 0.7, 0.88);
    comparison.style.opacity = pair;
    comparison.style.setProperty('--entry', 1 - pair);
  } else {
    detail.style.cssText = '';
    comparison.style.cssText = '';
  }
}
function updateScene(time) {
  animation = 0;
  const dt = clamp((time - (last || time - 16)) / 1000, 0.001, 0.05);
  last = time;
  let intro = 1;
  if (playing) {
    const ms = pausedAt ?? Math.max(0, time - playing);
    if (ms >= duration) {
      endFilm(true);
      return;
    }
    timeline.value = ms;
    const seconds = Math.floor(ms / 1000);
    const stamp = '0:' + String(seconds).padStart(2, '0');
    if (clock.textContent !== stamp) clock.textContent = stamp;
    timeline.setAttribute('aria-valuetext', seconds + ' of 12 seconds');
    intro = 1 - Math.pow(1 - clamp(ms / 1570), 3);
    progress = 0.47 * ease(ms, 2020, 3580) + 0.53 * ease(ms, 5770, 7820) - ease(ms, 10300, 11950);
  } else {
    if (opening) {
      const f = clamp((time - opening) / 1830);
      intro = 1 - Math.pow(1 - f, 3);
      if (f === 1) opening = 0;
    }
    progress = mix(progress, scrollGoal, 1 - Math.exp(-dt * 20));
    if (Math.abs(scrollGoal - progress) < 0.0004) progress = scrollGoal;
  }
  const smooth = reduced.matches ? 1 : 1 - Math.exp(-dt * (grab ? 47 : 10));
  if (!grab && speed) {
    targetYaw += speed * dt;
    speed *= Math.exp(-dt * 5.5);
    if (Math.abs(speed) < 1) speed = 0;
  }
  function follow(value, target) {
    return Math.abs(target - value) < 0.001 ? target : mix(value, target, smooth);
  }
  yaw = follow(yaw, targetYaw);
  pitch = follow(pitch, targetPitch);
  zoom = follow(zoom, targetZoom);
  poseAt(progress, intro);

  if (
    (playing && pausedAt === null) ||
    opening ||
    speed ||
    yaw !== targetYaw ||
    zoom !== targetZoom ||
    pitch !== targetPitch ||
    (!playing && progress !== scrollGoal)
  )
    invalidate();
}
function setZoom(on) {
  targetZoom = on ? 1 : 0;
  inspect.setAttribute('aria-pressed', String(on));
  inspect.querySelector('span').textContent = on ? 'Full view' : 'Close-up';
  invalidate();
}
function homeView() {
  opening = 0;
  speed = 0;
  targetYaw = yaw + wrap(27 - yaw + 180) - 180;
  targetPitch = 26;
  setZoom(false);
}
function endFilm(restore) {
  playing = 0;
  progress = scrollGoal;
  transport.hidden = true;
  pausedAt = null;
  hero.classList.remove('playing-film');
  controls.inert = views.inert = false;
  if (restore) film.focus({ preventScroll: true });
  invalidate();
}
film.addEventListener('click', (event) => {
  // The native MP4 remains available without WebGL or when motion is reduced.
  if (!interactive || !render || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  stopCue();
  homeView();
  yaw = targetYaw = 27;
  pitch = 26;
  zoom = 0;
  playing = performance.now();
  hero.classList.add('playing-film');
  transport.hidden = false;
  setFilmPause(null);
  pauseFilm.focus({ preventScroll: true });
  invalidate();
});
stopFilm.addEventListener('click', () => endFilm(true));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (playing) endFilm(true);
    else if (targetZoom) homeView();
  }
});
inspect.addEventListener('click', () => {
  if (targetZoom) return homeView();
  homeView();
  targetYaw -= 14;
  targetPitch = 17;
  setZoom(true);
});
document.querySelector('.reset').addEventListener('click', homeView);
function nudge(degrees) {
  opening = 0;
  speed = 0;
  targetYaw += degrees;
  invalidate();
}
document.querySelector('.rotate').addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    nudge(e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowRight' ? 5 : 0);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
      targetPitch = clamp(targetPitch + (e.key === 'ArrowUp' ? 5 : -5), -16, 78);
  }
});
for (const button of document.querySelectorAll('[data-move]')) {
  button.addEventListener('click', () => nudge(45 * Number(button.dataset.move)));
}
for (const el of [instrument, dial.parentElement]) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || playing || progress > 0.13) return;
    opening = 0;
    speed = 0;
    grab = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      px: e.clientX,
      time: e.timeStamp,
      ratio: el === dial.parentElement ? 1 : 320 / layout.w,
      startYaw: yaw,
      startPitch: pitch,
    };
    el.setPointerCapture(e.pointerId);
    hero.classList.add('adjusting');
  });
  el.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const diff = e.timeStamp - grab.time;
    if (diff > 0) {
      speed = clamp(
        0.55 * speed + (0.45 * (e.clientX - grab.px) * grab.ratio * 1000) / diff,
        -460,
        460,
      );
      grab.time = e.timeStamp;
      grab.px = e.clientX;
    }
    targetYaw = grab.startYaw + (e.clientX - grab.x) * grab.ratio;
    if (el !== dial.parentElement && render)
      targetPitch = clamp(grab.startPitch + (e.clientY - grab.y) * 0.26, -16, 78);
    invalidate();
  });
  function release(e) {
    if (!grab || e.pointerId !== grab.id) return;
    if (
      reduced.matches ||
      e.type === 'pointercancel' ||
      e.timeStamp - grab.time > 70 ||
      Math.abs(speed) < 36
    )
      speed = 0;
    grab = null;
    hero.classList.remove('adjusting');
    invalidate();
  }
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  render = null;
  hero.classList.remove('has-gl');
  invalidate();
});
canvas.addEventListener('webglcontextrestored', () => {
  setupStudio();
  invalidate();
});
setupStudio();
resizeStudio();
if (interactive && !location.hash && scrollY === 0) opening = performance.now();
// WebKit can report the canvas's intrinsic 300 × 150 size before styles settle.
// Observe the CSS box independently of the drawing buffer and window resize events.
if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    measure();
    invalidate();
  }).observe(instrument);
}
addEventListener('resize', resizeStudio);
reduced.addEventListener('change', resizeStudio);
addEventListener('scroll', scrollScene, { passive: true });

function onDrag(element, read, write) {
  let grab;
  element.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    grab = { x: event.clientX, value: read(), id: event.pointerId };
    element.setPointerCapture(event.pointerId);
    element.classList.add('dragging');
  });
  element.addEventListener('pointermove', (event) => {
    if (grab?.id === event.pointerId) {
      write(grab.value, (event.clientX - grab.x) / element.clientWidth);
    }
  });
  element.addEventListener('lostpointercapture', () => {
    grab = null;
    element.classList.remove('dragging');
  });
}

// One degree per view, rendered from the app's portrait. Only keep nearby frames warm.
const headSlider = document.querySelector('#yaw');
const head = document.querySelector('.model img');
const degrees = document.querySelector('#degrees');
const headFrames = new Map();
const headPath = (angle) => 'assets/current/angles/' + (angle + 50) + '.webp';
let currentTurn = headSlider.valueAsNumber;
let displayedTurn = currentTurn;
let desiredTurn = currentTurn;
let turnFrame, previousTime, manualTurn;

function showHead(angle) {
  const value = Math.round(angle);
  if (displayedTurn === value) return;
  const direction = Math.sign(value - displayedTurn);
  displayedTurn = value;
  head.parentElement.style.setProperty('--yaw', value + 'deg');
  headSlider.value = value;
  headSlider.setAttribute('aria-valuetext', value + ' degrees');
  degrees.value = (value > 0 ? '+' : '') + value + '°';
  head.src = headPath(value);
  if (navigator.connection?.saveData || reduced.matches) return;
  for (let i = 1; i <= 4; i++) {
    const next = value + direction * i;
    if (Math.abs(next) > 50 || headFrames.has(next)) continue;
    const image = new Image();
    image.src = headPath(next);
    headFrames.set(next, image);
    if (headFrames.size > 10) headFrames.delete(headFrames.keys().next().value);
  }
}

const device = document.getElementById('tracking');
const turnStage = device.querySelector('.split');
const explanations = [...device.querySelectorAll('.turn-step')];
const turnTrack = device.querySelector('.turn-track');
const stepLinks = [...turnTrack.querySelectorAll('button')];
stepLinks.forEach((button, i) => {
  button.style.setProperty('--step', i);
  button.addEventListener('click', () => {
    if (!scrollRange) return;
    manualTurn = null;
    const top = scrollY + device.getBoundingClientRect().top - header.offsetHeight;
    const destination = i / (stepLinks.length - 1);
    window.scrollTo({ top: top + scrollRange * destination, behavior: 'smooth' });
  });
});
let scrollRange = 0;
let captionIndex = 0;

// Keep the portrait in view while the explanations pass. For short
// windows and zoomed text, use the space the content needs in normal flow.
function layoutPortrait() {
  device.classList.toggle('scroll-turn', !reduced.matches && innerHeight >= 620);
  if (turnStage.scrollHeight > turnStage.clientHeight + 2) device.classList.remove('scroll-turn');
  scrollRange = device.classList.contains('scroll-turn')
    ? device.offsetHeight - turnStage.offsetHeight
    : 0;
  followPortrait();
}
function portraitProgress() {
  const bar = header.offsetHeight;
  if (scrollRange) return clamp((bar - device.getBoundingClientRect().top) / scrollRange);
  const rect = head.getBoundingClientRect();
  const center = (rect.top + rect.height / 2 - bar) / Math.max(1, innerHeight - bar);
  return ease(1 - center, 0.14, 0.86);
}
function explainTurn(point) {
  const progress = point * explanations.length;
  const active = Math.min(explanations.length - 1, Math.floor(progress));
  if (active !== captionIndex) {
    explanations[captionIndex].classList.remove('is-current');
    explanations[active].classList.add('is-current');
    stepLinks[captionIndex].removeAttribute('aria-current');
    stepLinks[active].setAttribute('aria-current', 'step');
    captionIndex = active;
  }
  turnTrack.style.setProperty('--turn', progress);
}
function animateTurn(time) {
  const dt = previousTime ? Math.min(64, time - previousTime) : 16;
  previousTime = time;
  currentTurn = mix(currentTurn, desiredTurn, 1 - Math.exp(-dt / 85));
  if (Math.abs(currentTurn - desiredTurn) < 0.25) currentTurn = desiredTurn;
  showHead(currentTurn);
  turnFrame = 0;
  if (currentTurn !== desiredTurn) turnFrame = requestAnimationFrame(animateTurn);
  else previousTime = 0;
}

function followPortrait() {
  if (reduced.matches) {
    cancelAnimationFrame(turnFrame);
    turnFrame = previousTime = 0;
    return;
  }
  const point = portraitProgress();
  // Browser focus can scroll a keyboard-operated range into view.
  if (
    manualTurn &&
    document.activeElement === headSlider &&
    performance.now() - manualTurn.time < 450
  ) {
    manualTurn.point = point;
    manualTurn.scrollY = scrollY;
    return;
  }
  if (scrollRange) explainTurn(point);
  if (point === 0 || point === 1) {
    if (manualTurn?.point === point && Math.abs(scrollY - manualTurn.scrollY) < 2) return;
    manualTurn = null;
  }
  // A user-picked pose becomes a control point until the model leaves the scene.
  if (!manualTurn) desiredTurn = mix(-45, 45, point);
  else if (point < manualTurn.point) desiredTurn = mix(-45, manualTurn.angle, point / manualTurn.point);
  else desiredTurn = mix(manualTurn.angle, 45, (point - manualTurn.point) / (1 - manualTurn.point));
  if (!turnFrame && currentTurn !== desiredTurn) turnFrame = requestAnimationFrame(animateTurn);
}
function setHeadAngle(angle) {
  cancelAnimationFrame(turnFrame);
  turnFrame = previousTime = 0;
  currentTurn = desiredTurn = clamp(Math.round(angle), -50, 50);
  manualTurn = { point: portraitProgress(), angle: currentTurn, scrollY, time: performance.now() };
  showHead(currentTurn);
}
headSlider.addEventListener('input', () => setHeadAngle(headSlider.valueAsNumber));
onDrag(
  head,
  () => headSlider.valueAsNumber,
  (start, delta) => setHeadAngle(start + 120 * delta),
);
addEventListener('scroll', followPortrait, { passive: true });
addEventListener('resize', layoutPortrait);
reduced.addEventListener('change', layoutPortrait);
addEventListener('pageshow', layoutPortrait);
document.fonts.ready.then(layoutPortrait);
layoutPortrait();

// The four samples share the single audio player with the introduction.
function setupAppPreview() {
  const section = document.querySelector('#app');
  const deck = section.querySelector('.handset');
  const appStage = section.querySelector('.app-stage');
  const tour = section.querySelector('.play-tour');
  const slots = [...deck.querySelectorAll('.slot')];
  const screens = [...deck.querySelectorAll('img')];
  const selector = section.querySelector('.cue-switch');
  const choices = [...selector.querySelectorAll('button')];
  const samples = [...section.querySelectorAll('.sample')];
  const viewer = section.querySelector('dialog');
  const ribbon = section.querySelector('canvas');
  const ctx = ribbon.getContext('2d');
  const ribbonStyle = getComputedStyle(ribbon);
  const waveColor = ribbonStyle.getPropertyValue('--wave');
  const edgeColor = ribbonStyle.getPropertyValue('--ice');
  let selected = choices.findIndex((button) => button.getAttribute('aria-pressed') === 'true');
  let visible = false,
    raf = 0;
  const levels = samples.map((sample) => {
    const clip = sample.querySelector('.clip');
    const peaks = clip.dataset.levels?.split(',').map(Number) || [];
    const bars = peaks
      .map((amp, i) => {
        const h = 3 + amp * 0.45;
        return 'M' + (i * 5 + 2) + ' ' + (25 - h / 2) + 'v' + h;
      })
      .join('');
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 50" preserveAspectRatio="none"><path stroke="white" stroke-width="2.6" stroke-linecap="round" d="' +
      bars +
      '"/></svg>';
    clip.style.setProperty('--shape', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
    clip.insertAdjacentHTML(
      'afterbegin',
      '<svg class="icon" aria-hidden="true"><use href="#play"/></svg><i class="peaks" aria-hidden="true"></i>',
    );
    if (clip.dataset.duration) {
      const time = document.createElement('small');
      time.textContent = cueDuration(clip);
      clip.append(time);
    }
    return peaks;
  });
  let touring = false,
    nextCue;
  function endTour() {
    clearTimeout(nextCue);
    touring = false;
    tour.classList.remove('running');
    tour.querySelector('use').setAttribute('href', '#play');
    tour.querySelector('span').textContent = 'Play all';
  }
  function updateViewer() {
    const image = viewer.querySelector('img');
    image.src = screens[selected].src;
    image.alt = screens[selected].alt;
    viewer.querySelector('strong').textContent = choices[selected].textContent;
    viewer.scrollTop = 0;
  }
  function select(index) {
    selected = index;
    appStage.style.setProperty('--index', index);
    choices.forEach((button, i) => {
      const current = i === index;
      button.setAttribute('aria-pressed', current);
      samples[i].hidden = !current;
      slots[i].classList.toggle('active', current);
      const phone = slots[i].querySelector('.phone');
      phone.tabIndex = current ? 0 : -1;
      phone.setAttribute('aria-label', (current ? 'Enlarge ' : 'Show ') + choices[i].textContent + ' screen');
      phone.setAttribute('aria-haspopup', current ? 'dialog' : 'false');
    });
    if (viewer.open) updateViewer();
    drawSoon();
  }
  // Use native vertical scrolling so links, momentum and reverse scrolling still work.
  let travel = 0;
  let scrollPhase = 0;
  function layoutDeck() {
    appStage.style.removeProperty('--fit');
    const available = parseFloat(getComputedStyle(appStage).minHeight);
    const excess = appStage.offsetHeight - available;
    if (excess > 1) {
      const fit = (deck.offsetHeight - excess - 3) / 2.2;
      if (fit >= 110) appStage.style.setProperty('--fit', fit + 'px');
    }
    const pin = !reduced.matches && !widePhone.matches && appStage.offsetHeight <= available + 1;
    section.classList.toggle('app-scroll', pin);
    travel = pin ? section.offsetHeight - appStage.offsetHeight : 0;
    if (visible) followDeck();
    drawSoon();
  }
  function followDeck() {
    if (!travel || viewer.open) return;
    const distance = header.offsetHeight - section.getBoundingClientRect().top;
    scrollPhase = clamp(distance / travel);
    selector.style.setProperty('--through', scrollPhase);
    const index = Math.min(choices.length - 1, Math.floor(scrollPhase * choices.length));
    if (index === selected) return;
    endTour();
    if (section.contains(activeCue)) stopCue();
    select(index);
  }
  function goToMoment(index) {
    select(index);
    if (!travel || viewer.open) return;
    const start = section.getBoundingClientRect().top - header.offsetHeight;
    // Align manual navigation with the middle of its stop without moving the pinned view.
    window.scrollTo({
      top: scrollY + start + (travel * (index + 0.5)) / choices.length,
      behavior: 'instant',
    });
  }
  function choose(index) {
    endTour();
    stopCue();
    goToMoment((index + choices.length) % choices.length);
  }
  function playMoment(i) {
    goToMoment(i);
    samples[i].querySelector('.clip').click();
  }
  tour.addEventListener('click', () => {
    stopCue();
    if (touring) return endTour();
    touring = true;
    tour.classList.add('running');
    tour.querySelector('use').setAttribute('href', '#pause');
    tour.querySelector('span').textContent = 'Stop';
    playMoment(0);
  });
  // Playback advances only after the listener requests the whole walkthrough.
  sound.addEventListener('ended', () => {
    if (!touring) return;
    if (selected === samples.length - 1) return endTour();
    nextCue = setTimeout(() => playMoment(selected + 1), 430);
  });
  section.addEventListener('cueerror', endTour);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && touring) {
      endTour();
      stopCue();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && touring) {
      endTour();
      stopCue();
    }
  });
  addEventListener('pagehide', endTour);
  document.addEventListener(
    'click',
    (e) => {
      if (touring && e.isTrusted && e.target.closest('[data-cue],.film')) endTour();
    },
    true,
  );
  choices.forEach((button, i) => {
    button.addEventListener('click', () => choose(i));
    button.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      choose(i + (e.key === 'ArrowRight' ? 1 : -1));
      choices[selected].focus({ preventScroll: true });
    });
  });
  select(selected);
  layoutDeck();
  document.fonts.ready.then(layoutDeck);
  addEventListener('pageshow', layoutDeck);
  addEventListener('resize', layoutDeck);
  reduced.addEventListener('change', layoutDeck);

  // Leave vertical scrolling to the browser. A horizontal swipe selects a screen.
  let drag,
    ignoreTap = false;
  deck.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    ignoreTap = false;
    if (!compact.matches) return;
    drag = { x: e.clientX, y: e.clientY };
  });
  deck.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x;
    if (!ignoreTap && Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
      drag = null;
      return;
    }
    if (Math.abs(dx) > 8) {
      ignoreTap = true;
      deck.setPointerCapture(e.pointerId);
      deck.classList.add('swiping');
      deck.style.setProperty('--swipe', clamp(dx, -100, 100) + 'px');
    }
  });
  function release(e) {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x;
    deck.classList.remove('swiping');
    deck.style.removeProperty('--swipe');
    if (e.type === 'pointerup' && ignoreTap && Math.abs(dx) > 31) {
      choose(clamp(selected - Math.sign(dx), 0, slots.length - 1));
    }
    drag = null;
  }
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);
  slots.forEach((slot, i) =>
    slot.querySelector('button').addEventListener('click', (e) => {
      if (e.detail && ignoreTap && compact.matches) return;
      const side = selected !== i;
      choose(i);
      if (side) return;
      updateViewer();
      viewer.showModal();
    }),
  );
  viewer.addEventListener('click', (e) => {
    const step = e.target.closest('[data-skip]');
    if (step) choose(selected + Number(step.dataset.skip));
    if (e.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    slots[selected].querySelector('button').focus({ preventScroll: true });
  });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
      choose(selected + (e.key === 'ArrowRight' ? 1 : -1));
  });
  // Draw a bundle of fine waves behind the phones. Scroll drives the spread,
  // and the same amplitude samples as the player drive the sound response.
  function drawSoon() {
    if (visible && !raf) raf = requestAnimationFrame(draw);
  }
  function draw() {
    raf = 0;
    if (!visible) return;
    const clip = samples[selected].querySelector('.clip');
    const playingClip = activeCue === clip && !sound.paused && sound.duration;
    const progress = playingClip ? clamp(sound.currentTime / sound.duration) : 0;
    if (playingClip) {
      clip.style.setProperty('--played', progress * 100 + '%');
      drawSoon();
    }
    const box = ribbon.getBoundingClientRect();
    const offset = reduced.matches
      ? 0
      : clamp((box.top + box.height / 2 - innerHeight / 2) / innerHeight, -1, 1);
    const entrance = innerHeight - header.offsetHeight - deck.offsetTop;
    const spread = reduced.matches
      ? 1
      : ease(innerHeight - deck.getBoundingClientRect().top, entrance * 0.24, entrance * 0.96);
    appStage.style.setProperty('--spread', spread);
    if (!ctx) return;
    const ratio = Math.min(devicePixelRatio, 2);
    const w = Math.round(box.width * ratio),
      h = Math.round(box.height * ratio);
    if (ribbon.width !== w || ribbon.height !== h) {
      ribbon.width = w;
      ribbon.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const peaks = levels[selected];
    const pos = progress * (peaks.length - 1);
    const left = Math.floor(pos);
    const level = reduced.matches ? 0 : mix(peaks[left] || 0, peaks[left + 1] || 0, pos - left) / 100;
    const phase = offset * 3 + (reduced.matches ? 0 : progress * 5 + scrollPhase * 4);
    ctx.lineWidth = ratio * 0.85;
    for (let i = 0; i <= 44; i++) {
      const t = i / 44;
      const k = t * 2 - 1;
      ctx.beginPath();
      for (let x = 0; x <= 1.01; x += 0.004) {
        const angle = x * 15 + phase;
        const envelope = 0.12 + 0.07 * Math.sin(x * 9 + 1) + level * 0.095;
        const y =
          0.5 +
          envelope * Math.sin(angle + k * 1.42) +
          0.084 * Math.sin(x * 23 - phase - t * 1.5) -
          0.075 * k;
        ctx.lineTo(w * x, h * y);
      }
      ctx.strokeStyle = i > 36 ? edgeColor : waveColor;
      ctx.globalAlpha = Math.min(1, 0.22 + 0.46 * t * t + level * 0.25);
      ctx.stroke();
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) followDeck();
    // Load all four screens before the deck opens.
    if (visible)
      screens.forEach((image) => {
        image.loading = 'eager';
      });
    else {
      endTour();
      if (section.contains(activeCue)) stopCue();
    }
    drawSoon();
  }).observe(section);
  addEventListener(
    'scroll',
    () => {
      if (visible) followDeck();
      drawSoon();
    },
    { passive: true },
  );
  sound.addEventListener('playing', drawSoon);
  sound.addEventListener('pause', drawSoon);
}
setupAppPreview();

// Each column contains eleven paired readings, for 418 matches in two bench runs.
const plot = document.querySelector('.sample-map');
const paths = [];
for (let x = 0; x < 38; x++) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    Array.from({ length: 11 }, (_, y) => 'M' + (x * 10 + 5) + ' ' + (y * 10 + 5) + 'h.01').join(''),
  );
  path.style.setProperty('--column', x);
  paths.push(path);
}
plot.append(...paths);

// Bring the question in at speaking pace, keeping its emphasis and natural line breaks.
const question = document.getElementById('story-title');
let beat = 0;
for (const container of [question, question.querySelector('em')]) {
  for (const node of [...container.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const words = node.textContent.split(/(\s+)/).map((word) => {
      if (!word.trim()) return word;
      const span = document.createElement('span');
      span.textContent = word;
      span.style.setProperty('--beat', beat++);
      return span;
    });
    node.replaceWith(...words);
  }
}

// The divider carries the waveform of the actual spoken correction.
const traceSource = document.querySelector('.clip[data-cue="f-over-turn-right"]');
if (traceSource.dataset.levels) {
  const signal = document.createElement('div');
  signal.className = 'story-signal';
  signal.setAttribute('aria-hidden', 'true');
  for (const [i, level] of traceSource.dataset.levels.split(',').entries()) {
    const bar = document.createElement('i');
    bar.style.setProperty('--beat', i);
    bar.style.height = Math.max(6, Number(level)) + '%';
    signal.append(bar);
  }
  document.querySelector('.origin').before(signal);
}

const reveals = new IntersectionObserver(
  (entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  },
  { threshold: 0.08 },
);
document
  .querySelectorAll('.matches,.measures,#story-title,.story-signal,.origin,.portraits,.signoff,.questions')
  .forEach((el) => reveals.observe(el));
