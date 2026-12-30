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
