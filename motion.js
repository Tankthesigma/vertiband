const slider = document.getElementById('tilt');
const needle = document.getElementById('needle');
const angle = document.getElementById('angle');
const state = document.querySelector('.meter-state');
const progress = document.querySelector('progress');
const enable = document.getElementById('motion');
const reset = document.getElementById('reset');
const help = document.getElementById('help');
const mode = document.getElementById('mode');
const defaultHelp = help.textContent;
const elapsed = document.querySelector('.elapsed');
function displayTime(ms) {
  progress.value = ms;
  const label = (Math.floor(ms / 100) / 10).toFixed(1) + ' / 2.0 s';
  if (elapsed.textContent !== label) elapsed.textContent = label;
}
let startTime;
let timer;
let lastReading;
let initialTilt;
let request = 0;
let source = 'slider';

function announce(text) {
  if (state.textContent !== text) state.textContent = text;
}
function tick(now) {
  displayTime(Math.min(progress.max, now - startTime));
  if (progress.value === progress.max) {
    announce('Hold complete');
  } else {
    timer = requestAnimationFrame(tick);
  }
}
function clearHold() {
  cancelAnimationFrame(timer);
  startTime = undefined;
  displayTime(0);
}
function update(value) {
  const tilt = Math.max(-45, Math.min(45, Math.round(value)));
  slider.value = tilt;
  angle.textContent = tilt + '°';
  slider.setAttribute('aria-valuetext', tilt + ' degrees');
  needle.setAttribute('transform', 'rotate(' + 2 * tilt + ' 160 166)');
  needle.classList.toggle('aligned', tilt >= 10 && tilt <= 20);
  if (tilt < 10 || tilt > 20) {
    clearHold();
    announce(tilt < 10 ? 'Move right' : 'Move left');
  } else if (startTime === undefined) {
    announce('On target · Hold');
    startTime = performance.now();
    timer = requestAnimationFrame(tick);
  }
}
function simulate(message = defaultHelp) {
  request++;
  source = 'slider';
  clearTimeout(lastReading);
  window.removeEventListener('deviceorientation', onMotion);
  initialTilt = undefined;
  mode.textContent = 'Simulated tilt';
  enable.textContent = 'Use phone tilt';
  slider.disabled = false;
  help.textContent = message;
  update(0);
}
function onMotion(event) {
  if (!Number.isFinite(event.gamma) || source === 'slider') return;
  clearTimeout(lastReading);
  lastReading = setTimeout(() => simulate('Motion readings stopped. Try the slider.'), 1800);
  if (initialTilt === undefined) {
    initialTilt = event.gamma;
    source = 'live';
    mode.textContent = 'Phone tilt from starting angle';
    help.textContent = 'Tilt the phone in your hand. Reset to use the slider.';
  }
  update(event.gamma - initialTilt);
}

slider.addEventListener('input', () => update(slider.valueAsNumber));
reset.addEventListener('click', () => simulate());
enable.addEventListener('click', async () => {
  if (source !== 'slider') return simulate();
  const sensor = window.DeviceOrientationEvent;
  if (!sensor || !window.isSecureContext) {
    simulate('Phone tilt is unavailable here. You can still use the slider.');
    return;
  }
  const token = ++request;
  source = 'waiting';
  slider.disabled = true;
  update(0);
  enable.textContent = 'Use slider';
  help.textContent = 'Hold your phone still in portrait orientation.';
  try {
    if (typeof sensor.requestPermission === 'function') {
      const result = await sensor.requestPermission();
      if (token !== request) return;
      if (result !== 'granted') return simulate('Motion access was declined. The slider is ready.');
    }
    window.addEventListener('deviceorientation', onMotion);
    lastReading = setTimeout(() => simulate('No motion readings received. Try the slider.'), 3500);
  } catch {
    if (token === request) simulate('Motion access is unavailable. Try the slider.');
  }
});
window.addEventListener('pagehide', () => simulate());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) simulate();
});
update(0);
