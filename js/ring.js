// El aro: coloca las letras y las bombillas, y mueve el haz del casco.

const RADIUS = 44.6; // % del lado del aro

const ring = document.getElementById('ring');
const list = document.getElementById('letters');
const bulbs = document.getElementById('bulbs');
const beam = document.getElementById('beam');
const disc = ring.querySelector('.ring__disc');

const STATE_NAMES = { pending: 'pendiente', correct: 'acierto', incorrect: 'fallo' };
let items = [];
let turns = 0;
let active = -1;

export function build(letters) {
  const step = 360 / letters.length;
  items = letters.map((letter, index) => {
    const angle = ((index * step - 90) * Math.PI) / 180;
    const item = document.createElement('li');
    item.style.setProperty('--i', index);
    item.style.setProperty('--x', `${(50 + RADIUS * Math.cos(angle)).toFixed(3)}%`);
    item.style.setProperty('--y', `${(50 + RADIUS * Math.sin(angle)).toFixed(3)}%`);
    const gem = document.createElement('span');
    gem.className = 'gem';
    gem.textContent = letter;
    item.append(gem);
    return item;
  });
  list.replaceChildren(...items);
  bulbs.replaceChildren(...letters.map((_, index) => {
    const bulb = document.createElement('i');
    bulb.style.setProperty('--i', index);
    bulb.style.setProperty('--a', `${((index + 0.5) * step).toFixed(3)}deg`);
    return bulb;
  }));
}

export function reset() {
  ring.className = 'ring is-hidden';
  items.forEach((item, index) => {
    item.className = '';
    setState(index, 'pending');
  });
  active = -1;
  turns = 0;
  beam.style.setProperty('--beam', '0deg');
}

export function setState(index, state) {
  const item = items[index];
  item.dataset.state = state;
  item.setAttribute('aria-label', `${item.textContent}, ${STATE_NAMES[state]}`);
}

/** El haz avanza siempre en el sentido del reloj, también al dar la vuelta. */
export function setActive(index) {
  items[active]?.classList.remove('is-active');
  items[active]?.removeAttribute('aria-current');
  if (index < 0) {
    active = -1;
    return;
  }
  if (active >= 0 && index <= active) turns += 1;
  active = index;
  items[index].classList.add('is-active');
  items[index].setAttribute('aria-current', 'true');
  beam.style.setProperty('--beam', `${turns * 360 + (index * 360) / items.length}deg`);
}

/** Vuelve a lanzar una animación CSS aunque la clase ya estuviera puesta. */
export function replay(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

const EFFECTS = { correct: ['is-hit', 'is-ok'], incorrect: ['is-miss', 'is-ko'], pass: ['is-passed', 'is-pass'] };

export function react(index, outcome) {
  const [letterClass, discClass] = EFFECTS[outcome];
  const item = items[index];
  item.classList.remove('is-hit', 'is-miss', 'is-passed');
  disc.classList.remove('is-ok', 'is-ko', 'is-pass');
  replay(item, letterClass);
  replay(disc, discClass);
  return item;
}

list.addEventListener('animationend', (event) => {
  if (/^gem-(hit|miss|pass)$/.test(event.animationName)) {
    event.target.parentElement.classList.remove('is-hit', 'is-miss', 'is-passed');
  }
});

export const toggle = (name, on) => ring.classList.toggle(name, on);