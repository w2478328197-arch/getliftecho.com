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
  const demo = window.squatDemo;
  const canvas = document.querySelector('#squat');
  const toggle = document.querySelector('.play');
  if (!demo) return;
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
