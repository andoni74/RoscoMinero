// Teclado propio para el móvil: con Ñ, sin correcciones automáticas y sin que
// el teclado del sistema tape el rosco.

const ROWS = ['QWERTYUIOP', 'ASDFGHJKLÑ', ' ZXCVBNM<'];
const BACKSPACE = '<';
const SPECIAL = {
  ' ': { label: 'Espacio', icon: '<path d="M4 10v5h16v-5"/>' },
  [BACKSPACE]: { label: 'Borrar', icon: '<path d="M8.500 5H21v14H8.500L2.500 12zM12 9.500l5 5M17 9.500l-5 5"/>' },
};

export function buildKeyboard(container, { onType, onErase }) {
  const press = (key) => (key === BACKSPACE ? onErase() : onType(key));

  container.replaceChildren(...ROWS.map((row) => {
    const line = document.createElement('div');
    line.className = 'keyboard__row';
    line.append(...[...row].map((key) => createKey(key, press)));
    return line;
  }));
}

function createKey(key, press) {
  const button = document.createElement('button');
  const special = SPECIAL[key];
  button.type = 'button';
  button.className = special ? 'key key--wide' : 'key';
  if (special) {
    button.setAttribute('aria-label', special.label);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${special.icon}</svg>`;
  } else {
    button.textContent = key;
  }

  let wait = 0;
  let repeat = 0;
  const release = () => {
    clearTimeout(wait);
    clearInterval(repeat);
    button.classList.remove('is-down');
  };

  // pointerdown responde al instante; el clic queda para lectores de pantalla.
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.classList.add('is-down');
    press(key);
    if (key === BACKSPACE) wait = setTimeout(() => { repeat = setInterval(press, 70, key); }, 380);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((name) => button.addEventListener(name, release));
  button.addEventListener('click', (event) => { if (event.detail === 0) press(key); });
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  return button;
}