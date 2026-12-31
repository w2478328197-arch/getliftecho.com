// Rendered views only: 24 azimuths, each a 4 × 6 atlas of one squat.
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
  let visible = false, low, hd, active, drag, seeking = false, timer, tick;
  const wrap = i => (i % 24 + 24) % 24;
  function draw() {
    const full = hd?.view === view;
    const source = full ? hd.image : low;
    label.textContent = view * 15 + '°';
    seek.value = frame;
    if (!source) return;
    const w = full ? 660 : 132, h = full ? 590 : 118;
    const x = (full ? 0 : (view % 6) * 4) + frame % 4;
    const y = (full ? 0 : Math.floor(view / 6) * 6) + Math.floor(frame / 4);
    ctx.drawImage(source, x*w, y*h, w,h, 0,0,660,590);
    poster.hidden = true;
  }
  function schedule() {
    clearTimeout(tick);
    if (!visible || !playing || document.hidden || drag || seeking || (!low && hd?.view !== view)) return;
    tick = setTimeout(() => { frame = wrap(frame + 1); draw(); schedule(); }, 3400/24);
  }
  function loadView() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (hd?.view === view || active?.view === view) return;
      if (active) active.image.removeAttribute('src');
      const item = {view, image:new Image()};
      active = item;
      item.image.onload = () => {
        if (active !== item) return;
        active = null;
        if (view === item.view) { hd = item; draw(); schedule(); }
      };
      item.image.onerror = () => { if (item === active) active = null; };
      item.image.src = 'squat/view-' + String(view).padStart(2,'0') + '.webp';
    }, 100);
  }
  function init() {
    const atlas = new Image();
    atlas.onload = () => { low = atlas; draw(); schedule(); };
    atlas.onerror = () => { document.querySelector('.load-note').hidden = false; };
    atlas.src = 'squat/motion.webp';
    loadView();
  }
  function show(i) { view = wrap(i); draw(); loadView(); schedule(); }
  function toggle() { playing = !playing; schedule(); return playing; }
  window.squatDemo = {
    toggle, get playing(){return playing;},
    rotate(deg) { show(view + Math.round(deg/15)); },
    reset(){show(3);}
  };
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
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
    if (drag?.id === e.pointerId) { drag = null; schedule(); }
  });
  seek.disabled = false;
  seek.oninput = () => { if (playing) document.querySelector(".play").click(); seeking = true; frame = Number(seek.value); draw(); schedule(); };
  seek.onchange = seek.onblur = () => { seeking = false; schedule(); };
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => {
    if (reduced.matches && playing) document.querySelector('.play').click();
  });
  if ('IntersectionObserver' in window) {
    const preload = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { preload.disconnect(); init(); }
    }, {rootMargin:'360px'});
    preload.observe(canvas);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(canvas);
  } else { visible = true; init(); }
  draw();
})();
