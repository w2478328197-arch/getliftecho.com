const english = document.documentElement.lang === 'en';
const screens = document.querySelectorAll('.glass img');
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
  let weight = 60;
  function refresh() {
    const each = (weight - 20) / 2;
    const stack = Array(Math.floor(each / 20)).fill('20');
    if (each % 20) stack.push('10');
    const side = english ? 'Each side' : '每侧';
    total.textContent = weight + ' kg';
    plates.textContent = each ? side + ' · ' + stack.join(' + ') + ' kg' : (english ? 'Empty bar' : '空杆');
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
