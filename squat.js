(() => {
  'use strict';
  const canvas = document.getElementById('squat');
  const ctx = canvas.getContext('2d');
  const seek = document.querySelector('#pose');
  const label = document.querySelector('.orientation');
  const poster = document.querySelector('.pose-poster');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let view = 3, frame = 12, playing = !reduced.matches;
  // One angle at a time. Never wait for an entire animation before drawing.
  let visible = false, drag, seeking = false, tick, timer, spinTimer, turn;
  const poses = new Map();
  const wrap = i => (i % 24 + 24) % 24;
  const number = i => String(i).padStart(2,'0');
  const note = document.querySelector('.load-note');
  function cancel(image) {
    image.onerror = image.onload = null;
    if (!image.ready) image.removeAttribute('src');
  }
  const key = i => number(view) + '-' + number(i);
  function pose(i) {
    if (view === 3 && i === 12 && poster.naturalWidth) return poster;
    const path = key(i);
    if (!poses.has(path)) {
      const image = new Image();
      poses.set(path,image);
      image.fetchPriority = i === frame ? 'high' : 'auto';
      image.onload = () => {
        image.ready = true;
        if (path === key(frame)) draw();
        if (!tick && visible && !drag && !seeking) schedule();
      };
      image.onerror = () => {
        poses.delete(path);
        if (path === key(frame) || path === key(wrap(frame+1))) note.hidden = false;
      };
      image.src = 'squat/pose/' + path + '.webp';
    }
    const image = poses.get(path);
    return image.ready ? image : null;
  }
  function draw() {
    label.textContent = view * 15 + '°';
    seek.value = frame;
    const image = view === 3 && frame === 12 && poster.naturalWidth ? poster : poses.get(key(frame));
    if (image === poster || image?.ready) {
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      canvas.dataset.render = [view,frame,image.naturalWidth].join('-');
      note.hidden = true;
    } else if (turn?.frame === frame && turn.image.ready) {
      ctx.drawImage(turn.image,view%4*660,Math.floor(view/4)*590,660,590,0,0,canvas.width,canvas.height);
      canvas.dataset.render = [view,frame,660].join('-');
    } else return;
    poster.hidden = true;
  }
  function prune() {
    for (const [path,img] of poses) {
      if (path.startsWith(number(view)+'-') && (img.ready || path === key(frame))) continue;
      cancel(img);
      poses.delete(path);
    }
  }
  function schedule() {
    clearTimeout(tick);
    tick = null;
    if (!visible || document.hidden || drag || seeking) { prune(); return; }
    if (!pose(frame)) return;
    if (!playing) { prune(); return; }
    const next = wrap(frame+1);
    const ready = pose(next);
    pose(wrap(frame+2));
    if (!ready) return;
    tick = setTimeout(() => {
      frame = next;
      draw();
      schedule();
    },3400/24);
  }
  function rotation() {
    if (turn?.frame === frame || !drag) return;
    if (turn) cancel(turn.image);
    const image = new Image();
    turn = {frame,image};
    image.onload = () => { image.ready = true; draw(); };
    image.src = 'squat/turn-' + number(frame) + '.webp';
  }
  function loadView() {
    clearTimeout(timer);
    timer = setTimeout(() => { prune(); schedule(); },70);
  }
  function show(i) {
    clearTimeout(tick);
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
    clearTimeout(spinTimer);
    spinTimer = setTimeout(rotation,350);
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
    if (drag?.id === e.pointerId) { clearTimeout(spinTimer); if (turn && !turn.image.ready) { cancel(turn.image); turn = null; } drag = null; draw(); loadView(); }
  });
  seek.disabled = false;
  seek.oninput = () => { if (playing) document.querySelector(".play").click(); seeking = true; frame = Number(seek.value); draw(); schedule();
    clearTimeout(timer); timer = setTimeout(() => pose(frame),70); };
  seek.onchange = seek.onblur = () => { clearTimeout(timer); seeking = false; draw(); schedule(); };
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
