function reveal(el) {
  if (el?.dataset?.src) {
    el.src = el.dataset.src;
    delete el.dataset.src;
  }
}

const deferred = document.querySelectorAll('img[data-src]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        reveal(entry.target);
      }
    }
  }, { rootMargin: '200px' });
  deferred.forEach(img => observer.observe(img));
} else {
  deferred.forEach(reveal);
}

const english = document.documentElement.lang === 'en';
const screens = document.querySelectorAll('.demo .glass img');

function selectable(group, render) {
  const buttons = [...document.querySelectorAll(group + ' button')];
  if (!buttons.length) return;
  function update(index) {
    const safe = index < 0 ? 0 : index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === safe)));
    render(safe, buttons);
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
  const phase = document.querySelector('.phase');
  if (phase && screens[index]) phase.textContent = screens[index].alt;
});

function enableSetFeedback() {
  const chart = document.querySelector('.chart');
  if (!chart) return;
  const result = chart.querySelector('output');
  const vButtons = [...chart.querySelectorAll('.bars button')];
  const rButtons = [...chart.querySelectorAll('.rom-bars button')];
  const sButtons = [...chart.querySelectorAll('.scenarios button')];
  const verdict = chart.querySelector('.verdict');
  if (!result || !vButtons.length || vButtons.length !== rButtons.length) return;

  const scenarios = {
    held: {
      v: [0.71, 0.69, 0.67, 0.65, 0.63, 0.61],
      r: [49, 49, 48, 48, 47, 46],
      tone: 'ok',
      zh: {
        title: '速度与幅度均保持',
        detail: '末两下速度未低于前四下均值 80%，幅度未低于 85%，可按计划继续。'
      },
      en: {
        title: 'Speed and range held',
        detail: 'Last two reps stayed above 80% of baseline speed and 85% of baseline range. Continue as planned.'
      }
    },
    slow: {
      v: [0.71, 0.69, 0.66, 0.62, 0.53, 0.50],
      r: [49, 49, 48, 48, 47, 46],
      tone: 'slow',
      zh: {
        title: '末两下速度放慢',
        detail: '第 5、6 次均速低于前四下均值 80% 且掉速超过 20%，幅度保持稳定。保持出力并按计划休息。'
      },
      en: {
        title: 'Velocity dropped on the last two reps',
        detail: 'Reps 5–6 fell below 80% of baseline speed (>20% loss) while range held steady. Keep intent high and take full rest.'
      }
    },
    short: {
      v: [0.71, 0.70, 0.69, 0.68, 0.67, 0.66],
      r: [49, 49, 48, 48, 40, 38],
      tone: 'short',
      zh: {
        title: '末两下动作幅度缩短',
        detail: '速度看似保持，但第 5、6 次幅度低于前四下均值 85%。先核对起点和终点，不因速度好就加重。'
      },
      en: {
        title: 'Range shortened on the last two reps',
        detail: 'Speed stayed high, but reps 5–6 fell below 85% of baseline range. Check depth before adding load.'
      }
    }
  };

  let sceneKey = 'held';
  let activeRep = 5;

  function renderReadout() {
    const data = scenarios[sceneKey];
    const maxV = Math.max(...data.v);
    const refR = (data.r[0] + data.r[1] + data.r[2] + data.r[3]) / 4;
    const speed = data.v[activeRep];
    const rom = data.r[activeRep];
    const romWarn = rom < refR * 0.85;
    const delta = (maxV - speed).toFixed(2);
    const loss = ((1 - speed / maxV) * 100).toFixed(1);
    const rDiff = rom - data.r[0];

    vButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === activeRep)));
    rButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === activeRep)));

    result.querySelector('strong').textContent = speed.toFixed(2);
    result.querySelector('.rep').textContent = english ? `Rep ${activeRep + 1}` : `第 ${activeRep + 1} 次`;
    const badge = result.querySelector('.rom-badge');
    if (badge) {
      badge.textContent = `${rom} cm`;
      badge.dataset.warn = String(romWarn);
    }

    const change = result.querySelector('.change');
    if (activeRep === 0 && speed === maxV) {
      change.textContent = english
        ? `Fastest baseline · ${rom} cm range`
        : `最快基准 · 幅度 ${rom} 厘米`;
    } else if (english) {
      const rText = rDiff === 0 ? 'same range' : `${rDiff > 0 ? '+' : '−'}${Math.abs(rDiff)} cm vs rep 1`;
      change.textContent = `${loss}% velocity loss (${delta} m/s slower) · ${rText}`;
    } else {
      const rText = rDiff === 0 ? '幅度与首下持平' : `幅度较首下 ${rDiff > 0 ? '+' : '−'}${Math.abs(rDiff)} cm`;
      change.textContent = `掉速 ${loss}%（比最快慢 ${delta} 米/秒）· ${rText}`;
    }
  }

  function applyScenario(key) {
    if (!scenarios[key]) return;
    sceneKey = key;
    const data = scenarios[key];
    const maxV = Math.max(...data.v);
    const refR = (data.r[0] + data.r[1] + data.r[2] + data.r[3]) / 4;

    vButtons.forEach((button, i) => {
      const v = data.v[i];
      const lossPct = (1 - v / maxV) * 100;
      button.style.setProperty('--h', `${((v / 0.80) * 100).toFixed(2)}%`);
      button.querySelector('span').textContent = v.toFixed(2);
      button.dataset.warn = String(lossPct >= 20);
      button.setAttribute('aria-label', english
        ? `Rep ${i + 1} speed, ${v.toFixed(2)} m/s`
        : `第 ${i + 1} 次速度，${v.toFixed(2)} 米每秒`);
    });

    rButtons.forEach((button, i) => {
      const r = data.r[i];
      button.style.setProperty('--h', `${((r / 64) * 100).toFixed(2)}%`);
      button.querySelector('span').textContent = String(r);
      button.dataset.warn = String(r < refR * 0.85);
      button.setAttribute('aria-label', english
        ? `Rep ${i + 1} range, ${r} cm`
        : `第 ${i + 1} 次幅度，${r} 厘米`);
    });

    if (verdict) {
      const copy = english ? data.en : data.zh;
      verdict.dataset.tone = data.tone;
      verdict.querySelector('strong').textContent = copy.title;
      verdict.querySelector('span').textContent = copy.detail;
    }

    sButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.scene === key));
    });

    renderReadout();
  }

  function bindRepGroup(buttons) {
    buttons.forEach((button, index) => {
      button.disabled = false;
      button.addEventListener('click', () => {
        activeRep = index;
        renderReadout();
      });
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
        activeRep = target;
        buttons[target].focus();
        renderReadout();
      });
    });
  }

  bindRepGroup(vButtons);
  bindRepGroup(rButtons);

  sButtons.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener('click', () => applyScenario(button.dataset.scene));
    button.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const last = sButtons.length - 1;
      const target = {
        ArrowLeft: index === 0 ? last : index - 1,
        ArrowRight: index === last ? 0 : index + 1,
        Home: 0, End: last
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      sButtons[target].focus();
      applyScenario(sButtons[target].dataset.scene);
    });
  });

  applyScenario('held');
}

function enableAnatomy() {
  const video = document.querySelector('#squat');
  if (!video) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sources = [...video.querySelectorAll('source')];
  const preferred = sources.find(source => video.canPlayType(source.type));
  if (!preferred || !('IntersectionObserver' in window)) return;

  let inView = false;
  let started = false;
  let ready = false;
  let wantsPlay = !reduced.matches;

  const progress = document.createElement('progress');
  progress.setAttribute('aria-label', english ? 'Loading video' : '视频加载中');
  progress.style.cssText = 'position:absolute;bottom:6px;left:10%;width:80%;height:5px;accent-color:#ff682d;pointer-events:none';

  const tryPlay = () => {
    if (ready && inView && wantsPlay) video.play().catch(() => {});
  };

  async function fetchSameOriginRanges(signal) {
    const total = Number(preferred.dataset.bytes);
    const chunk = 65536;
    const parts = [];
    let offset = 0;
    let whole;
    progress.max = total;
    progress.value = 0;

    async function worker() {
      while (!signal.aborted && offset < total && !whole) {
        const start = offset;
        offset += chunk;
        const end = Math.min(total, offset) - 1;
        const controller = new AbortController();
        const abort = () => controller.abort();
        signal.addEventListener('abort', abort, { once: true });
        const timer = setTimeout(() => controller.abort(), 25000);
        try {
          const res = await fetch(preferred.src, { headers: { Range: `bytes=${start}-${end}` }, signal: controller.signal });
          if (res.status === 200) {
            if (start !== 0) {
              await res.body?.cancel();
              return;
            }
            const blob = await res.blob();
            if (blob.size !== total) throw Error('Incomplete movie');
            whole = blob;
            return;
          }
          if (res.status !== 206 || res.headers.get('Content-Range') !== `bytes ${start}-${end}/${total}`) {
            throw Error('Unexpected range');
          }
          const buf = await res.arrayBuffer();
          if (buf.byteLength !== end - start + 1) throw Error('Incomplete range');
          parts[start / chunk] = buf;
          progress.value += buf.byteLength;
        } finally {
          clearTimeout(timer);
          signal.removeEventListener('abort', abort);
        }
      }
    }

    await Promise.all(Array.from({ length: 4 }, worker));
    return new Blob(whole ? [whole] : parts, { type: 'video/mp4' });
  }

  async function fetchMirrorFallback(signal) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const mirrorUrl = 'https://raw.githubusercontent.com/w2478328197-arch/getliftecho.com/feef59cbdad37b7fc738b6101e8f18f365f95188/' + preferred.getAttribute('src');
      const res = await fetch(mirrorUrl, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw Error('Unavailable');
      const buf = await res.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
      if (hex !== preferred.dataset.hash) throw Error('Movie version mismatch');
      return new Blob([buf], { type: 'video/mp4' });
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }

  // Prefer same-origin first; only race mirror fallback if same-origin fails or stalls past 4s.
  async function loadMovieBlob() {
    const controller = new AbortController();
    const signal = controller.signal;
    let mirrorTimer;
    const mirrorPromise = new Promise((resolve, reject) => {
      mirrorTimer = setTimeout(() => fetchMirrorFallback(signal).then(resolve, reject), 4000);
    });
    const sameOriginPromise = fetchSameOriginRanges(signal).catch(err => {
      clearTimeout(mirrorTimer);
      return fetchMirrorFallback(signal).catch(() => { throw err; });
    });
    try {
      return await Promise.any([sameOriginPromise, mirrorPromise]);
    } finally {
      clearTimeout(mirrorTimer);
      controller.abort();
    }
  }

  async function ensureLoaded() {
    if (started) return;
    started = true;
    // Keep native video controls visible while buffering so users can interact at any time.
    video.controls = true;
    video.parentElement.append(progress);
    try {
      const cache = await window.caches?.open('liftecho-video-60-v1').catch(() => null);
      const hit = await cache?.match(preferred.src).catch(() => null);
      const blob = hit ? await hit.blob() : await loadMovieBlob();
      if (blob.size !== Number(preferred.dataset.bytes)) throw Error('Incorrect size');
      if (!hit) cache?.put(preferred.src, new Response(blob)).catch(() => {});
      video.addEventListener('error', () => {
        video.src = sources.at(-1).src;
        tryPlay();
      }, { once: true });
      video.src = URL.createObjectURL(blob);
    } catch {
      video.preload = 'auto';
      video.load();
    } finally {
      progress.remove();
      video.controls = true;
      ready = true;
      tryPlay();
    }
  }

  const bypassCache = location.protocol === 'file:' || reduced.matches || navigator.connection?.saveData;
  if (bypassCache) {
    started = ready = true;
    wantsPlay = !reduced.matches && !navigator.connection?.saveData;
  }
  video.muted = true;
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      wantsPlay = false;
      video.pause();
    }
  });

  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.35;
    if (inView) {
      ensureLoaded();
      tryPlay();
    } else if (ready) {
      if (video.currentTime > 0) wantsPlay = !video.paused;
      video.pause();
    }
  }, { threshold: [0, 0.35] }).observe(video);

  if (!bypassCache) {
    const preloader = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        preloader.disconnect();
        ensureLoaded();
      }
    }, { rootMargin: '200px' });
    preloader.observe(video);
  }
}

function enablePlates() {
  if (!window.barDemo) return;
  const buttons = document.querySelectorAll('[data-add]');
  const total = document.querySelector('.total');
  const plates = document.querySelector('.plates');
  const snapshots = [...document.querySelectorAll('.loader-screen img')];
  const byKg = new Map(snapshots.map(img => [Number(img.dataset.kg), img]));
  const saveData = Boolean(navigator.connection?.saveData);

  function preloadKg(kg) {
    const img = byKg.get(kg);
    if (!img) return;
    reveal(img);
    img.loading = 'eager';
  }

  if (!saveData && 'IntersectionObserver' in window) {
    const section = document.querySelector('#plates');
    if (section) {
      const loader = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        loader.disconnect();
        preloadKg(60);
        preloadKg(80);
        const idle = window.requestIdleCallback || (fn => setTimeout(fn, 600));
        idle(() => {
          [40, 100, 120, 20].forEach(preloadKg);
        });
      }, { rootMargin: '300px' });
      loader.observe(section);
    }
  }

  let weight = 60;
  let swapToken = 0;

  function showWeightImage(nextKg) {
    const target = byKg.get(nextKg);
    if (!target) return;
    reveal(target);
    target.loading = 'eager';
    const token = ++swapToken;
    const commit = () => {
      if (token !== swapToken) return;
      for (const img of snapshots) img.hidden = Number(img.dataset.kg) !== nextKg;
    };
    if (target.complete && target.naturalWidth > 0) {
      commit();
    } else if (typeof target.decode === 'function') {
      target.decode().then(commit, commit);
    } else {
      target.addEventListener('load', commit, { once: true });
      target.addEventListener('error', commit, { once: true });
    }
  }

  function refresh() {
    const stack = window.barDemo.perSide();
    const side = english ? 'Each side' : '每侧';
    total.textContent = weight + ' kg';
    showWeightImage(weight);
    if (!saveData) {
      preloadKg(weight + 20);
      preloadKg(weight - 20);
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

enableSetFeedback();
enableAnatomy();
enablePlates();

// Gallery fullscreen viewer
const gallery = document.querySelector('.gallery');
const viewer = document.querySelector('.viewer');
if (gallery && viewer && typeof viewer.showModal === 'function') {
  const reports = [...gallery.querySelectorAll('img')];
  let items = reports;
  const large = viewer.querySelector('img');
  let current = 0;

  function preview(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    reveal(item);
    large.src = item.src;
    large.alt = item.alt;
    const caption = item.closest('figure')?.querySelector('figcaption')?.textContent;
    viewer.querySelector('strong').textContent = caption || large.alt;
  }

  const show = (images, index) => {
    items = images;
    viewer.classList.toggle('single', items.length === 1);
    preview(index);
    viewer.showModal();
  };

  const anatomy = document.querySelector('.anatomy-screen');
  if (anatomy) {
    anatomy.disabled = false;
    anatomy.onclick = () => show([anatomy.querySelector('img')], 0);
  }
  reports.forEach((img, index) => {
    const button = img.closest('button');
    button.disabled = false;
    button.addEventListener('click', () => show(reports, index));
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

// Author section: independent copy + enhanced QR dialog (backdrop close, focus restore, mobile copy bar)
(() => {
  const qrDialog = document.querySelector('#author dialog');
  const status = document.getElementById('copy-status');
  let lastTrigger = null;

  async function copyText(name) {
    try {
      await navigator.clipboard.writeText(name);
      const msg = english ? 'Copied ' + name : '已复制「' + name + '」';
      if (status) status.textContent = msg;
      return msg;
    } catch {
      const msg = english ? 'Select ' + name + ' to copy it manually.' : '请选中「' + name + '」手动复制';
      if (status) status.textContent = msg;
      return msg;
    }
  }

  if (qrDialog) {
    qrDialog.addEventListener('click', e => {
      if (e.target === qrDialog) qrDialog.close();
    });
    qrDialog.addEventListener('close', () => {
      lastTrigger?.focus();
    });
  }

  for (const account of document.querySelectorAll('#author .account')) {
    const link = account.querySelector('.qr');
    const name = account.querySelector('strong')?.textContent || '';
    const platformLabel = account.querySelector('div')?.childNodes[0]?.textContent?.trim() || name;
    const copy = account.querySelector('button');

    if (qrDialog?.showModal && link) {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        lastTrigger = link;
        const poster = qrDialog.querySelector('img');
        poster.src = link.href;
        poster.alt = link.getAttribute('aria-label') || name;
        const titleEl = qrDialog.querySelector('.qr-head strong');
        if (titleEl) titleEl.textContent = platformLabel;
        const codeEl = qrDialog.querySelector('.qr-foot code');
        if (codeEl) codeEl.textContent = name;
        const dlgCopy = qrDialog.querySelector('.qr-foot button');
        if (dlgCopy) {
          dlgCopy.hidden = !navigator.clipboard?.writeText;
          dlgCopy.textContent = english ? 'Copy ID' : '复制账号';
          dlgCopy.onclick = async () => {
            await copyText(name);
            dlgCopy.textContent = english ? 'Copied' : '已复制';
          };
        }
        qrDialog.showModal();
      });
    }

    if (copy && navigator.clipboard?.writeText) {
      copy.hidden = false;
      copy.addEventListener('click', () => copyText(name));
    }
  }
})();
