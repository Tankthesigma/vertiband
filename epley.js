// A left posterior canal example. The path and camera are illustrations,
// independent of sensor data, gravity measurements and maneuver timing.
(() => {
  const section = document.querySelector('.anatomy');
  const stage = section.querySelector('.anatomy-stage');
  const field = section.querySelector('.ear-field');
  const canvas = section.querySelector('.overview');
  const tunnel = section.querySelector('.canal');
  let renderFlight;
  function prepareFlight() {
    if (renderFlight !== undefined || reduced.matches) return;
    try {
      renderFlight = createCanal(tunnel);
    } catch (error) {
      console.warn('Using the exterior canal view.', error);
      renderFlight = null;
    }
  }
  tunnel.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderFlight = null;
    repaint();
  });
  tunnel.addEventListener('webglcontextrestored', () => {
    renderFlight = undefined;
    prepareFlight();
    repaint();
  });
  const ctx = canvas.getContext('2d');
  const rail = section.querySelector('.ear-steps');
  const buttons = [...rail.querySelectorAll('button')];
  const copy = [...section.querySelectorAll('.ear-copy > div')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.querySelector('.header');
  const last = buttons.length - 1;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const ramp = (v, a, b) => smooth((v - a) / (b - a));
  const mix = (x, y, f) => x + (y - x) * f;
  const tau = Math.PI * 2;
  const source = 'assets/current/epley/';
  const sheets = new Map();
  const ear = new Image();
  let layout, visible = false, distance = 0;
  let current = 0, destination = 0, step = 0, task = 0, previous = 0;

  // Stills, full portrait turn, then smaller orientation views. Load on approach.
  function repaint() {
    if (visible && !task) illustrate(current);
  }
  function load(id) {
    if (sheets.has(id) || id < 0 || id > 20) return;
    const image = new Image();
    sheets.set(id, image);
    image.onload = () => { if (sheets.get(id) === image) repaint(); };
    image.src = source + id + '.webp';
  }
  function portrait(index) {
    const group = Math.ceil(index / 8);
    if (!reduced.matches && !navigator.connection?.saveData) {
      for (const id of sheets.keys()) {
        // During the pullback both views can be visible. Never evict the
        // other view's active frame when its image finishes loading.
        if (id && (id <= 4) === (group <= 4) && Math.abs(id-group) > 1) sheets.delete(id);
      }
      for (const id of [group, group+1, group-1]) {
        if ((id <= 4) === (group <= 4)) load(id);
      }
    }
    let frame = index, image = sheets.get(group), cols = 4, cell = (index - 1) % 8;
    if (!index || !image?.naturalWidth) {
      image = sheets.get(0);
      cell = Math.round(index / 32);
      cols = 3;
      frame = cell * 32;
    }
    return {frame, draw(x, y, width) {
      if (!image?.naturalWidth) return;
      const size = image.naturalWidth / cols;
      ctx.drawImage(image, (cell % cols) * size, Math.floor(cell / cols) * size, size, size,
        x - width / 2, y - width / 2, width, width);
    }};
  }
  function circle(x,y,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }
  function glow(x,y,r,from,to) {
    const light = ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,from);
    light.addColorStop(1,to);
    circle(x,y,r,light);
  }
  // Distances in the 600-unit labyrinth plane. The common limb joins the
  // circular arc tangentially before opening into the utricle.
  function path(s) {
    if (s < 537) {
      const a = s / 137;
      return [370 + 137 * Math.sin(a), 290 + 137 * Math.cos(a), -a];
    }
    const t = clamp((s - 537) / 155), u = 1 - t;
    const cubic = (a,b,c,d) => u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d;
    return [cubic(274,250,273,210),cubic(192,218,287,332),mix(2.35,2.11,t)];
  }
  // Two offset hexagons with tapered ends. Rotate and light each facet
  // independently so the grains catch the light as they tumble in the fluid.
  const rings = Array.from({length:12}, (_,i) => {
    const a = i * tau / 6;
    return [Math.cos(a), Math.sin(a)*.86, i < 6 ? -.86 : .86];
  });
  const solid = [...rings, [0,0,-1.48], [0,0,1.48]];
  const faces = rings.slice(0,6).flatMap((_,i) => {
    const j = (i+1)%6;
    return [[i,j,j+6,i+6], [12,j,i], [13,i+6,j+6]];
  });
  function mineral(x,y,size,spin,angle) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(size,size);
    const a = Math.cos(spin), b = Math.sin(spin), c = Math.cos(spin*.7), d = Math.sin(spin*.7);
    const vertices = solid.map(([x,y,z]) => [x*a+z*b, y*c+(x*b-z*a)*d, y*d+(z*a-x*b)*c]);
    for (const face of faces) {
      const [v,p,q] = face.map(i=>vertices[i]);
      const cross = (i,j) => (p[i]-v[i])*(q[j]-v[j]) - (p[j]-v[j])*(q[i]-v[i]);
      const nx = cross(1,2), ny = cross(2,0), nz = cross(0,1);
      if (nz <= 0) continue;
      const light = (.62*nz-.42*nx-.66*ny) / Math.hypot(nx,ny,nz);
      const shine = clamp(.44+light*.63);
      ctx.beginPath();
      for (const i of face) ctx.lineTo(vertices[i][0],vertices[i][1]);
      ctx.closePath();
      ctx.fillStyle = 'hsl('+(28+22*shine)+' 100% '+(36+59*shine**2)+'%)';
      ctx.fill();
      ctx.strokeStyle = '#fff9bcaa';
      ctx.lineWidth = .046;
      ctx.stroke();
    }
    ctx.restore();
  }
  const grains = [
    [-28,3,3.5],[-17,-5,5.3],[-13,9,4.5],[0,1,7],[9,-11,3.8],
    [12,10,5.3],[19,-2,4.7],[29,4,2.9],[-3,-12,2.2],
  ];
  function crystals(s, travel, handoff) {
    const [x,y] = path(s);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(x,y,50,'#ffac4388','#ffa60000');
    ctx.restore();
    // A short receding wake indicates the direction of travel.
    for (let i=0;i<40;i++) {
      const [u,v,w] = path(s - i*2.8);
      const offset = 9*Math.sin(i*4.47+s*.012);
      circle(u+Math.sin(w)*offset,v-Math.cos(w)*offset,.52+(i%4)*.13,
        'rgba(255,227,139,'+((1-i/40)*travel*.86)+')');
    }
    grains.forEach(([ds,h,r],i) => {
      const [u,v,angle] = path(s+ds*(1+travel*.31));
      const n = h+Math.sin(s*.029+i*7)*1.8;
      let px = u - n*Math.sin(angle), py = v + n*Math.cos(angle);
      if (handoff) {
        const {fx,fy,scale,tilt,projected,blend} = handoff;
        const [dx,dy,size] = projected[i];
        px = mix(px,fx+(dx*Math.cos(tilt)+dy*Math.sin(tilt))/scale,blend);
        py = mix(py,fy+(dy*Math.cos(tilt)-dx*Math.sin(tilt))/scale,blend);
        r = mix(r,size/scale,blend);
      }
      circle(px,py+1.1,r*1.05,'#89491450');
      mineral(px,py,r, s*.024+i*5.4,angle+s*.01+i);
    });
  }
  // A stable field of suspended specks gives depth without idle motion.
  const specks = Array.from({length:240},(_,i) => [
    (i*.618034)%1, (i*.7548777)%1, (i*.41589)%1,
  ]);
  function water(s,zoom) {
    const {w,h} = layout;
    for (const [u,v,d] of specks) {
      const x = ((u + 1 + d*(.085*zoom - s*.00026))%1)*w;
      const y = ((v + 1 + d*(.04*zoom + s*.00014))%1)*h;
      circle(x,y,.35 + d**4*2.2, 'rgba(173,232,255,'+(.08+.26*d)+')');
    }
  }
  function vignette(vertical, start, end) {
    const fade = ctx.createLinearGradient(...(vertical?[0,start,0,end]:[start,0,end,0]));
    fade.addColorStop(0,'black');
    fade.addColorStop(1,'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0,0,layout.w,layout.h);
  }
  function marker(x,y,r,opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    for (const size of [r,r*1.45]) {
      ctx.beginPath();
      ctx.arc(x,y,size,0,tau);
      ctx.strokeStyle = size===r ? '#ffffffce' : '#ffffff55';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    glow(x,y,r,'#ffb534ba','#ffb53400');
    circle(x,y,r*.32,'white');
    circle(x,y,r*.235,'#ffb32e');
    ctx.restore();
  }
  function orientation(index,alpha) {
    const {compact,fw,fh,l,t} = layout;
    const r = Math.min(fh*.117,fw*.109,82);
    const x = l+r, y = compact?t+1.35*r:t+fh-r*1.16;
    ctx.save();
    ctx.globalAlpha = alpha;
    circle(x,y,r,'#092853e6');
    ctx.strokeStyle = '#c8ecff75';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();
    portrait(index).draw(x,y,r*1.95);
    ctx.restore();
  }
  // The miniature uses the same coordinates as the full-size cutaway.
  // Keep it in view while the main camera is travelling inside the canal.
  function earMap(s,alpha) {
    if (!ear.naturalWidth || !alpha) return;
    const {compact,fw,fh,l,t} = layout;
    const r = Math.min(fh*.117,fw*.109,82);
    const x = l+fw-r, y = compact?t+1.35*r:t+fh-r*1.16;
    ctx.save();
    ctx.globalAlpha = alpha;
    circle(x,y,r,'#041c3ced');
    ctx.strokeStyle = '#c8ecff99';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.translate(x-r,y-r);
    ctx.scale(r/300,r/300);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(ear,0,0,600,600);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let d=0;d<s;d+=5) {
      const [x,y] = path(d);
      ctx.lineTo(x,y);
    }
    ctx.strokeStyle = '#ffdc88';
    ctx.lineWidth = 11;
    ctx.stroke();
    const [a,b] = path(s);
    glow(a,b,79,'#ffb817','#ffc75a00');
    circle(a,b,34,'white');
    circle(a,b,24,'#ffac11');
    ctx.restore();
  }
  function crystalLabel(x,y,alpha) {
    const {fw,fh,l,t} = layout;
    const font = clamp(fw*.023,12,18);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '550 '+font+'px Geist, sans-serif';
    const text = 'Calcium crystals';
    const width = ctx.measureText(text).width;
    const right = Math.min(l+fw,x+fw*.34);
    const baseline = Math.min(t+fh-font*.68,y+fh*.143);
    if (baseline-y > font*1.7) {
      ctx.strokeStyle = '#ffda79';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x,y+font*.7);
      ctx.lineTo(x+font,baseline-font*1.34);
      ctx.lineTo(right,baseline-font*1.34);
      ctx.stroke();
      ctx.fillStyle = '#ffe096';
      ctx.fillText(text,right-width,baseline);
    }
    ctx.restore();
  }
  function illustrate(position) {
    const {w,h,l,t,fw,fh,compact,dpr} = layout;
    const phase = Math.min(last-1,Math.floor(position));
    const u = position-phase;
    const inside = ramp(position,.32,.99)*(1-ramp(position,4.29,4.91));
    const depth = ramp(inside,.30,.78);
    const detail = ramp(position,1.03,1.8)*(1-ramp(position,3.50,4.24));
    const focus = ramp(position,1,1.68)*(1-ramp(position,4.05,4.38));
    const orientationPhase = phase + ramp(u,.025,phase===4?.53:.74);
    const stops = [0,0,270,463,660,660];
    const settle = ramp(u,.17,.98);
    const s = mix(stops[phase],stops[phase+1],settle);
    const [px,py] = path(s);
    // Glide from the outside view into the bore. Keep the overview as a
    // fallback on devices without WebGL or with reduced motion enabled.
    if (position > .1 && position < 4.9) prepareFlight();
    const fly = renderFlight && !reduced.matches ?
      ramp(position,1.25,1.65)*(1-ramp(position,3.53,3.93)) : 0;
    let projected;
    if (fly) {
      const progress = clamp((position-1.25)/2.68);
      projected = renderFlight(layout, progress, fly);
    }
    stage.style.setProperty('--flight',fly);
    const size = Math.min(fw*1.04,fh*1.08);
    const cx = l+fw*.5, cy = t+fh*.5;
    const outside = 1-ramp(inside,.24,.66);
    stage.style.setProperty('--depth',depth);
    stage.classList.toggle('inside',depth>.43);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.imageSmoothingQuality = detail > .5 ? 'low' : 'medium';
    if (depth && fly < 1) {
      ctx.globalAlpha = depth*(1-fly);
      water(s,detail);
      ctx.globalAlpha = 1;
    }
    // Center the camera on the projected left ear before dissolving the
    // surface. The labyrinth grows from the exact same point in screen space.
    if (outside) {
      const turn = ramp(position,0,.45)*(1-ramp(position,4.72,5));
      const face = portrait(Math.round(32*turn));
      const dx = (.168 - .123*face.frame/32)*size;
      const dy = .023*size;
      const zoom = Math.pow(14,inside);
      const ox = cx + dx*(1-ramp(inside,0,.46));
      const oy = cy + dy*(1-ramp(inside,0,.46));
      ctx.globalAlpha = outside;
      face.draw(ox-dx*zoom,oy-dy*zoom,size*zoom);
      ctx.globalAlpha = 1;
      if (inside<.42) marker(ox,oy,size*.046*zoom,1-ramp(inside,.14,.42));
    }
    const label = ramp(position,.77,.95)*(1-ramp(position,1.03,1.19));
    let anchor;
    if (inside>.16 && fly<1) {
      // First establish the whole canal. Then move the focal point onto the
      // moving group and push into a close shot with a little rotational drift.
      const open = ramp(inside,.16,1);
      const scale = size/600 * (.12+.88*open) * (1+2.54*detail+.39*focus+fly*4.9);
      const lock = renderFlight && !reduced.matches ? Math.max(focus, ramp(position,1.04,1.38)*(1-ramp(position,3.95,4.28))) : focus;
      const fx = mix(295,px,lock), fy = mix(290,py,lock);
      ctx.save();
      ctx.globalAlpha = ramp(inside,.16,.64)*(1-fly);
      ctx.translate(cx,cy);
      const tilt = .16*Math.sin(s*.007)*focus;
      ctx.rotate(tilt);
      ctx.scale(scale,scale);
      ctx.translate(-fx,-fy);
      if (ear.naturalWidth) {
        // Sample only the visible part of the 2160 px image at high zoom.
        const half = Math.hypot(w,h)/scale;
        const x = Math.max(0,fx-half), y = Math.max(0,fy-half);
        const sw = Math.min(600,fx+half)-x, sh = Math.min(600,fy+half)-y;
        const k = ear.naturalWidth/600;
        ctx.drawImage(ear,x*k,y*k,sw*k,sh*k,x,y,sw,sh);
        if (label) anchor = ctx.getTransform().transformPoint({x:px, y:py});
        const handoff = projected && {fx,fy,scale,tilt,projected,blend:ramp(fly,.01,.48)};
        crystals(s,phase===0||phase===4?0:Math.sin(settle*Math.PI),handoff);
      }
      ctx.restore();
    }
    // Let the art run to the edge of the screen but fade behind the text.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if (compact) vignette(true,t+2,t+fh*.16);
    else vignette(false,l-fw*.02,l+fw*.21);
    vignette(true,t+fh,t+fh*.85);
    ctx.restore();
    const inset = ramp(position,.78,.99)*(1-ramp(position,4.42,4.55));
    if (inset) orientation(Math.max(33,Math.round(orientationPhase*32)),inset);
    const locator = ramp(position,1.19,1.48)*(1-ramp(position,3.88,4.23));
    earMap(s,locator);
    if (anchor) crystalLabel(anchor.x/dpr,anchor.y/dpr,label);
    rail.style.setProperty('--phase',position);
    const next = position < .67 ? 0 : Math.min(last, Math.floor(position+.61));
    if (next !== step) {
      copy[step].hidden = true;
      buttons[step].removeAttribute('aria-current');
      step = next;
      copy[step].hidden = false;
      buttons[step].setAttribute('aria-current','step');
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
    const bounds = stage.getBoundingClientRect();
    const area = field.getBoundingClientRect();
    const w = bounds.width, h = bounds.height;
    const dpr = Math.min(devicePixelRatio,2,Math.sqrt(2900000/(w*h)));
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    layout = {
      w,h,dpr,l:area.left-bounds.left,t:area.top-bounds.top,fw:area.width,fh:area.height,
      compact:area.width > w*.72,
    };
    const pin = !reduced.matches && innerHeight >= 580 &&
      stage.offsetHeight <= available + 2;
    section.classList.toggle('pinned', pin);
    distance = pin ? section.offsetHeight - stage.offsetHeight : 0;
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
      if (!ear.src) {
        ear.onload = repaint;
        ear.src = source + 'ear.webp';
      }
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
