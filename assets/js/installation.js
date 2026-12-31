// 94 luminous rings. Each is defined by a centre and two axes in 3D.
(() => {
  'use strict';
  const room = document.querySelector('[data-installation]');
  if (!room) return;
  const canvas = room.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { PI, sin, cos, min, max } = Math;
  const tau = 2 * PI;
  const names = ['궤도', '파동', '구체'];
  const N = 94;
  const steps = 72;
  const circle = Array.from({ length: steps }, (_, j) => [cos(tau*j/steps), sin(tau*j/steps)]);
  const rings = Array.from({ length: N }, () => new Float64Array(9));
  const local = rings.map(r => r.slice());
  const previous = rings.map(r => r.slice());
  const order = Array.from({ length: N }, (_, i) => i);
  const points = rings.map(() => new Float32Array(steps * 3));
  let width, height, span, clearance, mobile;
  let index = 0, time = 0, blend = 1;
  let aimX = 0, aimY = 0, yaw = 0, pitch = 0;

  function geometry(i, r) {
    const u = i / N, a = u * tau;
    const t = time * .47;
    if (index === 0) {
      // A twisted elliptical tube following a non-planar closed loop.
      const b = a + t * .24, c = cos(b), s = sin(b);
      const twist = a * 1.5 - t * .75 + .65;
      const f = cos(twist), g = sin(twist);
      const radius = .756 + .066 * sin(3*b - t);
      r.set([radius*c, .215*sin(2*b + t + .72), radius*s,
        .376*f*c, .376*g, .376*f*s, -.212*g*c, .212*f, -.212*g*s]);
    } else if (index === 1) {
      // A travelling wave changes the tilt and aperture of each hoop.
      const x = 2*u - 1, b = 3.6*x + 1.65*t;
      const v = .30 + .095*sin(1.6*b - t);
      r.set([x, .29*sin(b), .23*cos(b), .20*cos(b), v, .09*sin(b),
        .09*sin(b), .11*cos(b), .37]);
    } else {
      // Latitude rings on a rippling shell. The poles stay closed.
      const h = (2*i + 1)/N - 1;
      const radius = Math.sqrt(1-h*h) * (.94 + .065*sin(4*a-2*t));
      r.set([.045*sin(2*a-t), .94*h, .04*cos(3*a-t),
        radius, .11*radius*cos(a+t), 0, 0, .12*radius*sin(a+t), radius]);
    }
  }

  function stroke(color, opacity, weight) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.globalAlpha = opacity;
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const t = time*.47;
    const tilt = .49 + .115*sin(t*.63) + pitch*.30;
    const roll = -.265 + .12*sin(t*.71) - (mobile ? .47 : 0);
    const turn = yaw*.48 + .21*sin(t*.54);
    const ct = cos(tilt), st = sin(tilt), cr = cos(roll), sr = sin(roll);
    const ca = cos(turn), sa = sin(turn);
    const mix = blend*blend*(3 - 2*blend);
    const lift = sin(time*.72)*.033;
    let maxX = 0, maxY = 0, floor = .80;
    for (let i=0; i<N; i++) {
      const r = rings[i];
      geometry(i, r);
      if (blend < 1) {
        for (let k=0; k<9; k++) r[k] = previous[i][k]*(1-mix) + mix*r[k];
      }
      local[i].set(r);
      // Camera rotation is linear, so rotate the three vectors once per ring.
      for (let j=0; j<9; j+=3) {
        const x = ca*r[j] - sa*r[j+2], z = sa*r[j] + ca*r[j+2];
        const y = ct*r[j+1] + st*z;
        r[j+2] = ct*z - st*r[j+1];
        r[j] = x*cr - y*sr;
        r[j+1] = x*sr + y*cr;
      }
      // Keep every orientation inside the stage, including during transitions.
      const vertices = points[i];
      for (let j=0; j<steps; j++) {
        const p = circle[j][0], q = circle[j][1];
        const x = r[0]+p*r[3]+q*r[6], y = r[1]+p*r[4]+q*r[7]+lift, z = r[2]+p*r[5]+q*r[8];
        const perspective = 4.6/(4.6-z);
        vertices[3*j] = x*perspective;
        vertices[3*j+1] = y*perspective;
        vertices[3*j+2] = perspective;
        maxX = max(maxX, Math.abs(x*perspective));
        maxY = max(maxY, Math.abs(y*perspective));
        floor = max(floor, y+.085);
      }
    }
    const scale = min(span, width*.45/maxX, clearance/maxY);
    const weight = min(1.75, max(.67, scale/224));
    const cx = width*.5, cy = height*.49;
    order.sort((a,b) => rings[a][2] - rings[b][2]);
    ctx.lineJoin = 'round';
    for (const i of order) {
      const r = rings[i], vertices = points[i];
      const glint = (.5+.5*cos(tau*i/N*3 - t*1.9))**8;
      const energy = min(1, .54 + .46*r[2] + .45*glint);
      // Mirror the rings in the floor plane, keeping each vertex's depth.
      ctx.beginPath();
      for (let k=0; k<vertices.length; k+=3) {
        const mirrored = 2*floor*vertices[k+2]-vertices[k+1];
        ctx.lineTo(cx+scale*vertices[k], cy+scale*mirrored);
      }
      ctx.closePath();
      stroke('#92f735', .037*energy, 8*weight);
      ctx.beginPath();
      for (let k=0; k<vertices.length; k+=3) {
        ctx.lineTo(cx+scale*vertices[k], cy+scale*vertices[k+1]);
      }
      ctx.closePath();
      stroke('#89ff0c', .066*energy, 9*weight);
      stroke('#9bff17', .24*energy, 2.7*weight);
      const tint = glint>.78 ? '#f1ffb8' : energy>.48 ? '#afff3d' : '#73e522';
      stroke(tint, min(1, .21 + energy*.9), weight);
    }
    ctx.globalAlpha = 1;
  }

  const control = room.querySelector('[data-play]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches, visible = true, raf = 0, last = 0;
  function frame(now) {
    // Avoid redrawing the entire canvas at 120 or 144 Hz.
    if (last && now-last < 15) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const dt = last ? min(.06, (now-last)/1000) : 0;
    last = now;
    time += dt;
    blend = min(1, blend + dt/1.05);
    yaw += (aimX - yaw) * (1-Math.exp(-dt*4));
    pitch += (aimY - pitch) * (1-Math.exp(-dt*4));
    draw();
    raf = requestAnimationFrame(frame);
  }
  function schedule() {
    cancelAnimationFrame(raf);
    last = 0;
    if (!paused && visible && !document.hidden) raf = requestAnimationFrame(frame);
    control.setAttribute('aria-label', paused ? '재생' : '일시 정지');
    room.classList.toggle('still', paused);
  }
  function resize() {
    width = room.clientWidth;
    height = room.clientHeight;
    if (!(width && height)) return;
    mobile = width < height*.82;
    const dpr = min(devicePixelRatio || 1, 2, Math.sqrt(2800000/(width*height)));
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    span = min(width*.39, height*.37);
    const margin = width < 512 || (width <= 640 && height > 480) ? 126 : height <= 480 ? 66 : 93;
    clearance = height*.49 - margin;
    draw();
  }
  function select(step) {
    index = (index + step + names.length) % names.length;
    // Store the old pose in local coordinates, so the camera stays interactive.
    for (let i=0; i<N; i++) previous[i].set(local[i]);
    blend = paused ? 1 : 0;
    room.querySelector('.position').textContent = String(index+1).padStart(2, '0');
    room.querySelector('.piece-name').textContent = names[index];
    if (paused) draw();
  }
  control.addEventListener('click', () => { paused = !paused; schedule(); });
  for (const button of room.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => select(Number(button.dataset.step)));
  }
  room.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') select(1);
    if (event.key === 'ArrowLeft') select(-1);
  });
  let start;
  room.addEventListener('pointerdown', e => {
    if (e.isPrimary && !e.target.closest('a, button')) start = [e.pointerId,e.clientX,e.clientY];
  });
  room.addEventListener('pointermove', e => {
    if (paused || !e.isPrimary) return;
    const bounds = room.getBoundingClientRect();
    aimX = 2*(e.clientX-bounds.left)/width-1;
    aimY = 2*(e.clientY-bounds.top)/height-1;
  });
  room.addEventListener('pointerup', e => {
    if (!start || e.pointerId !== start[0]) return;
    const dx = e.clientX - start[1], dy = e.clientY - start[2];
    if (Math.abs(dx) > max(46, Math.abs(dy)*1.5)) select(dx < 0 ? 1 : -1);
    start = null;
  });
  function resetAim() { aimX = aimY = 0; start = null; }
  room.addEventListener('pointercancel', resetAim);
  room.addEventListener('pointerleave', resetAim);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => { paused = motion.matches; schedule(); });
  resize();
  new ResizeObserver(resize).observe(room);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(room);
  room.querySelector('.piece').hidden = room.querySelector('.playback').hidden = false;
  schedule();
})();
