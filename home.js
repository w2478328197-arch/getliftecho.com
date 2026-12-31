// Keep distant screenshots out of the first viewport's request queue.
function reveal(img) {
  if (!img.dataset.src) return;
  img.src = img.dataset.src;
  delete img.dataset.src;
}
const deferred = document.querySelectorAll('img[data-src]');
if ('IntersectionObserver' in window) {
  const near = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      near.unobserve(entry.target);
      reveal(entry.target);
    }
  }, {rootMargin:'160px'});
  deferred.forEach(img => near.observe(img));
} else deferred.forEach(reveal);

const english = document.documentElement.lang === 'en';
const screens = document.querySelectorAll('.demo .glass img');
const result = document.querySelector('output');

// These are independent examples. Switching the watch never changes the bench press set.
function selectable(group, render) {
  const buttons = [...document.querySelectorAll(group + ' button')];
  function update(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    render(index, buttons);
  }
  buttons.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener('click', () => update(index));
    button.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const last = buttons.length - 1;
      const target = {
        ArrowLeft: index === 0 ? last : index - 1,
        ArrowRight: index === last ? 0 : index + 1,
        Home: 0, End: last
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      buttons[target].focus();
      update(target);
    });
  });
  update(buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true'));
}

selectable('.steps', index => {
  screens.forEach((screen, i) => { screen.hidden = i !== index; });
  document.querySelector('.phase').textContent = screens[index].alt;
});

selectable('.bars', (index, buttons) => {
  const speed = buttons[index].dataset.v;
  const delta = (buttons[0].dataset.v - speed).toFixed(2);
  result.querySelector('strong').textContent = speed;
  result.querySelector('.rep').textContent = english ? `Rep ${index + 1}` : `第 ${index + 1} 次`;
  result.querySelector('.change').textContent = english
    ? (index ? `${delta} m/s slower than rep 1` : 'Starting speed')
    : (index ? `比第一下慢 ${delta} 米/秒` : '第一下的腕速');
});

function enableAnatomy() {
  const clip = document.querySelector('#squat');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sources = [...clip.querySelectorAll('source')];
  const source = sources.find(s => clip.canPlayType(s.type));
  if (!source || !('IntersectionObserver' in window)) return;
  let visible = false, started = false, ready = false, resume = !reduced.matches;
  const progress = document.createElement('progress');
  progress.setAttribute('aria-label',english ? 'Loading video' : '视频加载中');
  progress.style.cssText = 'position:absolute;bottom:6px;left:10%;width:80%;height:5px;accent-color:#ff682d;pointer-events:none';
  const play = () => {
    if (ready && visible && resume) clip.play().catch(() => {});
  };
  async function download(stop) {
    const size = Number(source.dataset.bytes);
    const step = 65536;
    const chunks = [];
    let offset = 0, whole;
    progress.max = size;
    progress.value = 0;
    async function worker() {
      while (!stop.aborted && offset < size && !whole) {
        const start = offset;
        offset += step;
        const end = Math.min(size, offset)-1;
        const controller = new AbortController();
        const cancel = () => controller.abort();
        stop.addEventListener('abort',cancel,{once:true});
        const timeout = setTimeout(() => controller.abort(), 25000);
        try {
          const response = await fetch(source.src, {
            headers:{Range:'bytes='+start+'-'+end}, signal:controller.signal
          });
          if (response.status === 200) {
            if (start !== 0) { await response.body?.cancel(); return; }
            const file = await response.blob();
            if (file.size !== size) throw Error('Incomplete movie');
            whole = file;
            return;
          }
          if (response.status !== 206 || response.headers.get('Content-Range') !== 'bytes '+start+'-'+end+'/'+size) throw Error('Unexpected range');
          const part = await response.arrayBuffer();
          if (part.byteLength !== end-start+1) throw Error('Incomplete range');
          chunks[start/step] = part;
          progress.value += part.byteLength;
        } finally { clearTimeout(timeout); stop.removeEventListener('abort',cancel); }
      }
    }
    await Promise.all(Array.from({length:4},worker));
    return new Blob(whole ? [whole] : chunks,{type:'video/mp4'});
  }
  // Same public movie, pinned to the release that introduced it.
  async function mirror(stop) {
    const controller = new AbortController();
    stop.addEventListener('abort', () => controller.abort(), {once:true});
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const url = 'https://raw.githubusercontent.com/w2478328197-arch/getliftecho.com/feef59cbdad37b7fc738b6101e8f18f365f95188/' + source.getAttribute('src');
      const response = await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error('Unavailable');
      const bytes = await response.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256',bytes);
      const hex = Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      if (hex !== source.dataset.hash) throw Error('Movie version mismatch');
      return new Blob([bytes],{type:'video/mp4'});
    } finally { clearTimeout(timer); }
  }
  async function completeMovie() {
    // A slow or unreachable mirror must never block the direct path.
    const controller = new AbortController();
    const signal = controller.signal;
    let timer;
    const direct = new Promise((resolve,reject) => {
      timer = setTimeout(() => download(signal).then(resolve,reject), 350);
    });
    try {
      return await Promise.any([mirror(signal),direct]);
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }
  async function prepare() {
    if (started) return;
    started = true;
    clip.controls = false;
    clip.parentElement.append(progress);
    try {
      const cache = await window.caches?.open('liftecho-video-60-v1').catch(() => null);
      const cached = await cache?.match(source.src).catch(() => null);
      const file = cached ? await cached.blob() : await completeMovie();
      if (file.size !== Number(source.dataset.bytes)) throw Error('Incorrect size');
      if (!cached) cache?.put(source.src,new Response(file)).catch(() => {});
      clip.addEventListener('error', () => {
        clip.src = sources.at(-1).src;
        play();
      }, {once:true});
      clip.src = URL.createObjectURL(file);
    } catch {
      // Native playback remains available if byte ranges or local storage are unavailable.
      clip.preload = 'auto';
      clip.load();
    } finally {
      progress.remove();
      clip.controls = true;
      ready = true;
      play();
    }
  }
  const native = location.protocol === 'file:' || reduced.matches || navigator.connection?.saveData;
  if (native) { started = ready = true; resume = !reduced.matches && !navigator.connection?.saveData; }
  clip.muted = true;
  reduced.addEventListener('change', () => {
    if (reduced.matches) { resume = false; clip.pause(); }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .35;
    if (visible) { prepare(); play(); }
    else if (!entry.isIntersecting && ready) {
      if (clip.currentTime > 0) resume = !clip.paused;
      clip.pause();
    }
  }, {threshold:[0,.35]}).observe(clip);
  if (!native) {
    const near = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { near.disconnect(); prepare(); }
    }, {rootMargin:'450px'});
    near.observe(clip);
  }
}

function enablePlates() {
  if (!window.barDemo) return;
  const buttons = document.querySelectorAll('[data-add]');
  const total = document.querySelector('.total');
  const plates = document.querySelector('.plates');
  const snapshots = document.querySelectorAll('.loader-screen img');
  let weight = 60;
  function refresh() {
    const stack = window.barDemo.perSide();
    const side = english ? 'Each side' : '每侧';
    total.textContent = weight + ' kg';
    for (const image of snapshots) {
      image.hidden = Number(image.dataset.kg) !== weight;
      if (!image.hidden && weight !== 60) image.loading = 'eager';
    }
    plates.textContent = stack.length ? side + ' · ' + stack.join(' + ') + ' kg' : (english ? 'Empty bar' : '空杆');
    buttons.forEach(button => {
      const next = weight + Number(button.dataset.add);
      button.disabled = next < 20 || next > 120;
    });
  }
  buttons.forEach(button => {
    button.onclick = () => {
      weight = window.barDemo.setWeight(weight + Number(button.dataset.add));
      refresh();
    };
  });
  refresh();
}
enableAnatomy();
enablePlates();

// Let visitors inspect the simulator screens without leaving their place on the page.
const gallery = document.querySelector('.gallery');
const viewer = document.querySelector('.viewer');
if (viewer && typeof viewer.showModal === 'function') {
  const reports = [...gallery.querySelectorAll('img')];
  let items = reports;
  const large = viewer.querySelector('img');
  let current = 0;
  function preview(index) {
    current = (index + items.length) % items.length;
    reveal(items[current]);
    large.src = items[current].src;
    large.alt = items[current].alt;
    viewer.querySelector('strong').textContent = large.alt;
  }
  const show = (images, index) => {
    items = images;
    viewer.classList.toggle('single', items.length === 1);
    preview(index);
    viewer.showModal();
  };
  const anatomy = document.querySelector('.anatomy-screen');
  anatomy.disabled = false;
  anatomy.onclick = () => show([anatomy.querySelector('img')], 0);
  reports.forEach((img, index) => {
    const button = img.closest('button');
    button.disabled = false;
    button.addEventListener('click', () => {
      show(reports, index);
    });
  });
  viewer.querySelector('.previous').onclick = () => preview(current - 1);
  viewer.querySelector('.next').onclick = () => preview(current + 1);
  viewer.querySelector('.close').onclick = () => viewer.close();
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') preview(current + 1);
    if (e.key === 'ArrowLeft') preview(current - 1);
  });
}

;(()=>{
const english = document.documentElement.lang === "en";
const qrDialog = document.querySelector('#author dialog');
for (const account of document.querySelectorAll('.account')) {
  const link = account.querySelector('.qr');
  if (qrDialog?.showModal) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const poster = qrDialog.querySelector('img');
      poster.src = link.href;
      poster.alt = link.getAttribute('aria-label');
      qrDialog.showModal();
    });
  }

  if (!navigator.clipboard?.writeText) continue;
  const copy = account.querySelector('button');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const name = account.querySelector('strong').textContent;
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(name);
      status.textContent = english ? 'Copied ' + name : '已复制「' + name + '」';
    } catch {
      status.textContent = english ? 'Select ' + name + ' to copy it manually.' : '请选中「' + name + '」手动复制';
    }
  });
}
})();
