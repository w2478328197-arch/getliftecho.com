// HD strips contain eight frames. Turn sheets contain all angles of a single pose.
(() => {
  'use strict';
  const canvas = document.getElementById('squat');
  const ctx = canvas.getContext('2d');
  const seek = document.querySelector('#pose');
  const label = document.querySelector('.orientation');
  const poster = document.querySelector('.pose-poster');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const en = document.documentElement.lang === 'en';
  let view = 3, frame = 12, playing = !reduced.matches;
  let visible = false, drag, seeking = false, tick, turn, timer, pending = false;
  const strips = new Map();
  const wrap = i => (i % 24 + 24) % 24;
  const number = i => String(i).padStart(2,'0');
  const key = i => 'detail-' + number(view) + '-' + Math.floor(i/8);
  const note = document.querySelector('.load-note');
  function request(path) {
    const image = new Image();
    image.onload = () => { image.ready = true; draw(); };
    image.onerror = () => {
      if (path === key(frame)) note.hidden = false;
      strips.delete(path);
    };
    image.src = 'squat/' + path + '.webp';
    return image;
  }
  // Only fetch the visible angle. Reuse its three full-resolution strips on subsequent loops.
  function strip(i) {
    const path = key(i);
    if (!strips.has(path)) strips.set(path,request(path));
    return strips.get(path);
  }
  function paint(source,index) {
    const w = source.naturalWidth/4, h = w*59/66;
    canvas.dataset.render = [view,frame,w].join("-");
    ctx.drawImage(source,index%4*w,Math.floor(index/4)*h,w,h,0,0,canvas.width,canvas.height);
    poster.hidden = true;
  }
  function draw() {
    label.textContent = view * 15 + '°';
    seek.value = frame;
    const hd = strips.get(key(frame));
    if (hd?.ready) {
      paint(hd,frame%8);
      note.hidden = true;
    } else if (view === 3 && frame === 12 && poster.naturalWidth) {
      ctx.drawImage(poster,0,0,canvas.width,canvas.height);
      poster.hidden = true;
    } else if (turn?.frame === frame && turn.image.ready) {
      paint(turn.image,view);
    }
    if (pending && hd?.ready) schedule();
  }
  function schedule() {
    clearTimeout(tick);
    pending = false;
    if (!visible || document.hidden || drag || seeking) return;
    if (!playing && view === 3 && frame === 12) return;
    if (!strip(frame).ready) { pending = true; return; }
    if (!playing) return;
    const following = wrap(frame+1);
    strip(wrap(frame+8));
    tick = setTimeout(() => {
      if (strip(following).ready) { frame = following; draw(); }
      schedule();
    }, 3400/24);
  }
  function rotation() {
    if (turn?.frame !== frame) turn = {frame,image:request('turn-' + number(frame))};
  }
  function loadView() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      for (const [path,img] of strips) {
        if (path.startsWith('detail-' + number(view) + '-')) continue;
        strips.delete(path);
        if (!img.ready) { img.onerror = null; img.removeAttribute('src'); }
      }
      schedule();
    },90);
  }
  function show(i) {
    clearTimeout(tick);
    pending = false;
    rotation();
    view = wrap(i);
    draw();
    if (!drag) loadView();
  }
  function toggle() { playing = !playing; schedule(); return playing; }
  window.squatDemo = {
    toggle, get playing(){return playing;},
    rotate(deg) { show(view + Math.round(deg/15)); },
    reset(){show(3);}
  };
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    rotation();
    canvas.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX, start:view};
    schedule();
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const index = wrap(drag.start + Math.round(24*(e.clientX-drag.x)/canvas.clientWidth));
    if (index !== view) show(index);
  });
  canvas.addEventListener('lostpointercapture', e => {
    if (drag?.id === e.pointerId) { drag = null; draw(); loadView(); schedule(); }
  });
  seek.disabled = false;
  seek.oninput = () => { if (playing) document.querySelector(".play").click(); seeking = true; frame = Number(seek.value); draw(); schedule();
    clearTimeout(timer); timer = setTimeout(() => strip(frame),70); };
  seek.onchange = seek.onblur = () => { seeking = false; draw(); schedule(); };
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => {
    if (reduced.matches && playing) document.querySelector('.play').click();
  });
  poster.addEventListener('load',draw);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .25;
      schedule();
    }, {threshold:[0,.25]}).observe(canvas);
  } else { visible = true; schedule(); }
  draw();
})();
