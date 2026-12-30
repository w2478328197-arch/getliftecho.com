const english = document.documentElement.lang === 'en';
const screens = document.querySelectorAll('.glass img');
const result = document.querySelector('output');

function selector(group, select) {
  const buttons = document.querySelectorAll(group + ' button');
  function update(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    select(index, buttons);
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => update(i));
    if (button.getAttribute('aria-pressed') === 'true') update(i);
  });
}

selector('.steps', index => {
  screens.forEach((screen, i) => screen.hidden = i !== index);
});

selector('.bars', (index, buttons) => {
  const speed = buttons[index].dataset.v;
  const delta = (buttons[0].dataset.v - speed).toFixed(2);
  const label = english
    ? (index ? `Rep ${index + 1} · ${delta} m/s slower than rep 1` : 'Rep 1 · Starting speed')
    : (index ? `第 ${index + 1} 次 · 比第一下慢 ${delta} 米/秒` : '第 1 次 · 起始速度');
  const value = document.createElement('strong');
  value.textContent = speed;
  const note = document.createElement('span');
  note.textContent = label;
  result.replaceChildren(value, ' m/s', note);
});
