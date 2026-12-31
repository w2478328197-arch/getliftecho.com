const english = document.documentElement.lang === 'en';
const screens = document.querySelectorAll('.demo .glass img');

// Independent examples. Switching the watch screen never changes the bench press chart.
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
  const demo = window.squatDemo;
  const canvas = document.querySelector('#squat');
  const toggle = document.querySelector('.play');
  if (!demo || !canvas || !toggle) return;
  function label() {
    toggle.textContent = demo.playing ? (english ? 'Pause' : '暂停') : (english ? 'Play' : '播放');
  }
  function play() { demo.toggle(); label(); }
  document.querySelectorAll('.tools button').forEach(button => button.disabled = false);
  document.querySelectorAll('[data-turn]').forEach(button => {
    button.onclick = () => demo.rotate(Number(button.dataset.turn));
  });
  document.querySelector('.reset').onclick = () => { demo.reset(); label(); };
  toggle.onclick = play;
  canvas.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (!['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) return;
    event.preventDefault();
    if (event.key === ' ') { if (!event.repeat) play(); }
    else demo.rotate(event.key === 'ArrowRight' ? 15 : -15);
  });
  label();
}

function enablePlates() {
  if (!window.barDemo) return;
  const buttons = document.querySelectorAll('[data-add]');
  const total = document.querySelector('.total');
  const plates = document.querySelector('.plates');
  const snapshots = document.querySelectorAll('.loader-screen img');
  if ('IntersectionObserver' in window) {
    const loader = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      loader.disconnect();
      snapshots.forEach(image => { image.loading = 'eager'; });
    }, {rootMargin:'400px'});
    const section = document.querySelector('#plates');
    if (section) loader.observe(section);
  }
  let weight = 60;
  function refresh() {
    const stack = window.barDemo.perSide();
    const side = english ? 'Each side' : '每侧';
    total.textContent = weight + ' kg';
    for (const image of snapshots) {
      image.hidden = Number(image.dataset.kg) !== weight;
      if (!image.hidden) image.loading = 'eager';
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

// Preload review gallery before it scrolls in, and support fullscreen inspection.
const gallery = document.querySelector('.gallery');
const viewer = document.querySelector('.viewer');
if (gallery && 'IntersectionObserver' in window) {
  const recap = document.querySelector('#recap');
  if (recap) {
    const preloader = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      preloader.disconnect();
      gallery.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
    }, {rootMargin:'500px'});
    preloader.observe(recap);
  }
}
if (gallery && viewer && typeof viewer.showModal === 'function') {
  const reports = [...gallery.querySelectorAll('img')];
  let items = reports;
  const large = viewer.querySelector('img');
  let current = 0;
  function preview(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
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
