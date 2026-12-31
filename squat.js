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
  let visible = false, hd, active, drag, seeking = false, timer, tick, turn, detail, next;
  const wrap = i => (i % 24 + 24) % 24;
  const number = i => String(i).padStart(2,'0');
  function request(path) {
    const image = new Image();
    image.src = 'squat/' + path + '.webp';
    image.onload = () => { image.ready = true; draw(); };
    return image;
  }
  // Keep only the current and upcoming eight-frame strips in the player.
  function sharpen() {
    const strip = Math.floor(frame/8);
    const key = n => 'detail-' + number(view) + '-' + n;
    if (detail?.key !== key(strip)) {
      detail = next?.key === key(strip) ? next : {key:key(strip), image:request(key(strip))};
      next = null;
    }
    if (playing && visible && !next && detail.image.ready) {
      next = {key:key((strip+1)%3), image:request(key((strip+1)%3))};
    }
  }
  function draw() {
    label.textContent = view * 15 + '°';
    seek.value = frame;
    let source, index;
    if (hd?.view === view) {
      if (!drag && !seeking) sharpen();
      const sharp = detail?.key === 'detail-' + number(view) + '-' + Math.floor(frame/8) && detail.image.ready;
      source = sharp ? detail.image : hd.image;
      index = sharp ? frame%8 : frame;
    } else if (turn?.frame === frame && turn.image.ready) {
      source = turn.image;
      index = view;
    } else return;
    const w = source.naturalWidth/4, h = w*59/66;
    ctx.drawImage(source,index%4*w,Math.floor(index/4)*h,w,h,0,0,canvas.width,canvas.height);
    poster.hidden = true;
  }
  function schedule() {
    clearTimeout(tick);
    if (!visible || !playing || document.hidden || drag || seeking || hd?.view !== view) return;
    tick = setTimeout(() => { frame = wrap(frame + 1); draw(); schedule(); }, 3400/24);
  }
  function rotation() {
    if (turn?.frame !== frame) turn = {frame,image:request('turn-' + number(frame))};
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
      item.image.onerror = () => { if (item === active) {
          active = null;
          document.querySelector('.load-note').hidden = false;
        } };
      item.image.src = 'squat/view-' + String(view).padStart(2,'0') + '.webp';
    }, 100);
  }
  function init() {
    rotation();
    loadView();
  }
  function show(i) { rotation(); view = wrap(i); draw(); if (!drag) loadView(); schedule(); }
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
  seek.oninput = () => { if (playing) document.querySelector(".play").click(); seeking = true; frame = Number(seek.value); draw(); schedule(); };
  seek.onchange = seek.onblur = () => { seeking = false; draw(); schedule(); };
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
