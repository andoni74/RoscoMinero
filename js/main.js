// Pantallas, navegación, portada, resultados y clasificación.

import { QUESTIONS } from './questions.js';
import { formatTime, saveScore, topScores } from './scores.js';
import { load, store } from './storage.js';
import { unlock, play, isEnabled, setEnabled } from './sound.js';
import { setMusicScreen, unlockMusic, setMusicEnabled, tryAutoplayMusic } from './music.js';
import { confetti } from './effects.js';
import * as game from './game.js';

const $ = (id) => document.getElementById(id);
const BACKDROPS = { menu: 'lago', game: 'mina', howto: 'cantera', leaderboard: 'panorama', results: 'lago', victory: 'lago' };
const LETTER_COUNT = QUESTIONS.length;

const curtain = $('curtain');
const nickInput = $('nick');
const quitDialog = $('quit-dialog');

let current = 'menu';
let changing = false;
let lastResult = null;

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const screenOf = (name) => document.querySelector(`[data-screen="${name}"]`);
const nick = () => nickInput.value.trim();

// ---------------------------------------------------------------- Navegación

async function show(name) {
  if (changing || name === current) {
    if (name !== 'game' || changing) return;
  }
  changing = true;
  curtain.classList.add('is-closed');
  await wait(190);
  confetti(false);
  if (current === 'game') game.stop();
  BEFORE[name]?.();
  screenOf(current).hidden = true;
  screenOf(name).hidden = false;
  screenOf(name).scrollTop = 0;
  document.querySelectorAll('.backdrop').forEach((backdrop) => {
    backdrop.classList.toggle('is-visible', backdrop.dataset.backdrop === BACKDROPS[name]);
  });
  document.body.dataset.current = name;
  current = name;
  setMusicScreen(name);
  curtain.classList.remove('is-closed');
  changing = false;
  AFTER[name]?.();
}

/** La portada es la base del historial: el botón «atrás» del móvil vuelve a ella. */
function go(name) {
  if (changing) return;
  if (name === 'menu' && history.state?.away) {
    history.back();
    return;
  }
  if (name !== 'menu' && !history.state?.away) history.pushState({ away: true }, '');
  show(name);
}

window.addEventListener('popstate', () => {
  if (current === 'game' && game.isRunning()) {
    history.pushState({ away: true }, '');
    askToQuit();
    return;
  }
  quitDialog.close();
  show('menu');
});

const BEFORE = {
  game: () => game.prepare(nick()),
  results: renderResults,
  leaderboard: renderLeaderboard,
  victory: renderVictory,
};

const AFTER = {
  game: () => game.begin(),
  menu: focusMenu,
  victory: () => { confetti(true); play('victory'); focusFirst(); },
  results: focusFirst,
  leaderboard: focusFirst,
  howto: focusFirst,
};

const isDesktop = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
function focusFirst() {
  if (isDesktop()) screenOf(current).querySelector('[data-go]')?.focus({ preventScroll: true });
}
function focusMenu() {
  if (isDesktop()) (nick() ? document.querySelector('.btn--play') : nickInput).focus({ preventScroll: true });
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-go]');
  if (target) go(target.dataset.go);
});

document.addEventListener('keydown', (event) => {
  if (quitDialog.open) return;
  if (event.key === 'Escape') {
    event.preventDefault(); // si no, el propio navegador cierra el aviso recién abierto
    if (current === 'game') askToQuit();
    else if (current === 'victory') go('results');
    else if (current !== 'menu') go('menu');
  } else if (event.key.startsWith('Arrow') && current !== 'game') {
    moveFocus(event);
  }
});

/** Flechas para moverse por los menús, como en la versión de Godot. */
function moveFocus(event) {
  const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
  const typing = document.activeElement === nickInput;
  if (typing && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return;
  const stops = [...screenOf(current).querySelectorAll('input, button')];
  const index = stops.indexOf(document.activeElement);
  if (index < 0) return;
  event.preventDefault();
  stops[(index + (forward ? 1 : -1) + stops.length) % stops.length].focus();
}

// ---------------------------------------------------------------- Portada

nickInput.value = load('nick');
nickInput.addEventListener('input', () => {
  store('nick', nick());
  if (nick()) $('nick-notice').classList.remove('is-visible');
});

$('menu-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (nick()) {
    nickInput.blur();
    go('game');
    return;
  }
  const notice = $('nick-notice');
  notice.textContent = 'Escribe tu nick para comenzar';
  notice.classList.add('is-visible');
  const field = nickInput.parentElement;
  field.classList.remove('is-shaking');
  void field.offsetWidth;
  field.classList.add('is-shaking');
  nickInput.focus();
});

// ---------------------------------------------------------------- Partida

function askToQuit() {
  if (game.isRunning() && !quitDialog.open) quitDialog.showModal();
}
$('quit').addEventListener('click', askToQuit);
$('quit-stay').addEventListener('click', () => quitDialog.close());
$('quit-leave').addEventListener('click', () => {
  quitDialog.close();
  game.stop();
  go('menu');
});
quitDialog.addEventListener('close', () => {
  if (game.isRunning() && isDesktop()) $('answer').focus({ preventScroll: true });
});

game.setup(async (result) => {
  lastResult = { nick: nick(), ...result };
  const save = await saveScore(lastResult);
  lastResult.saved = save.saved;
  lastResult.shared = save.shared;
  lastResult.playedAt = save.playedAt;
  go(result.correct === LETTER_COUNT ? 'victory' : 'results');
});

// ---------------------------------------------------------------- Resultados

function renderResults() {
  const { nick: name, completed, reason, seconds, correct, errors, pending, states, saved } = lastResult;
  $('results-title').textContent = completed ? '¡Rosco completado!' : 'Partida no completada';
  $('results-nick').textContent = name;
  $('results-reason').textContent = completed ? '' : `${reason}.`;
  $('res-time').textContent = formatTime(seconds);
  countUp($('res-ok'), correct);
  countUp($('res-ko'), errors);
  countUp($('res-todo'), pending);
  $('results-saved').textContent = !saved
    ? 'No se pudo guardar el resultado.'
    : lastResult.shared
      ? 'Resultado añadido a la clasificación compartida.'
      : 'Resultado guardado en este dispositivo. La clasificación compartida no está conectada.';
  $('review-detail').textContent = 'Toca una letra para ver su pregunta y su respuesta.';
  $('review-letters').replaceChildren(...QUESTIONS.map((question, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = question.letter;
    chip.dataset.state = states[index];
    chip.style.setProperty('--i', index);
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', () => showAnswer(chip, question));
    return chip;
  }));
}

function showAnswer(chip, { answer, clue }) {
  $('review-letters').querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  chip.setAttribute('aria-pressed', 'true');
  const title = document.createElement('b');
  title.textContent = answer;
  $('review-detail').replaceChildren(title, clue);
}

function countUp(element, target) {
  const started = performance.now();
  const step = (now) => {
    const progress = Math.min(1, Math.max(0, (now - started - 250) / 800));
    element.textContent = Math.round(target * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(step);
  };
  element.textContent = target;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(step);
}

$('share').addEventListener('click', async () => {
  const blocks = { correct: '🟩', incorrect: '🟥', pending: '🟦' };
  const rows = lastResult.states.map((state) => blocks[state]).join('').match(/(?:..){5}/g).join('\n');
  const text = `El Rosco Minero ⛏️\n${lastResult.nick}: ${lastResult.correct} de ${LETTER_COUNT} en ${formatTime(lastResult.seconds)}\n${rows}`;
  const url = `${location.origin}/`;
  try {
    if (navigator.share) {
      await navigator.share({ text, url });
    } else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast('Resultado copiado: pégalo donde quieras');
    }
  } catch (error) {
    if (error.name !== 'AbortError') toast('No se ha podido compartir');
  }
});

function renderVictory() {
  $('victory-stats').textContent = `${lastResult.nick} · ${LETTER_COUNT} de ${LETTER_COUNT} · ${formatTime(lastResult.seconds)}`;
}

// ---------------------------------------------------------------- Clasificación

async function renderLeaderboard() {
  const status = $('board-status');
  status.textContent = 'Cargando clasificación…';
  const { scores, shared, unavailable } = await topScores();
  status.textContent = shared
    ? 'Clasificación compartida entre todos los jugadores.'
    : unavailable
      ? 'No se pudo conectar con Supabase. Se muestran solo los resultados de este dispositivo.'
      : 'Clasificación local. Configura Supabase para compartir los resultados.';
  $('board').hidden = scores.length === 0;
  $('board-empty').hidden = scores.length > 0;
  const dates = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' });
  $('board-body').replaceChildren(...scores.map((score, index) => {
    const row = document.createElement('tr');
    const date = new Date(score.playedAt);
    const cells = [
      [index + 1],
      [score.nick],
      [Number.isNaN(date.getTime()) ? '–' : dates.format(date), 'board__extra'],
      [score.completed ? 'Completado' : 'Incompleto', 'board__extra'],
      [formatTime(score.seconds)],
      [`${score.correct} / ${LETTER_COUNT}`],
      [score.errors],
    ];
    row.append(...cells.map(([text, className = '']) => {
      const cell = document.createElement('td');
      cell.textContent = text;
      cell.className = className;
      return cell;
    }));
    row.classList.toggle('is-last', lastResult?.playedAt === score.playedAt);
    return row;
  }));
}

// ---------------------------------------------------------------- Sonido y avisos

const soundButton = $('sound');
const paintSound = () => soundButton.setAttribute('aria-pressed', String(isEnabled()));
paintSound();
soundButton.addEventListener('pointerdown', (event) => event.preventDefault());
soundButton.addEventListener('click', () => {
  setEnabled(!isEnabled());
  setMusicEnabled(isEnabled());
  paintSound();
  play('correct');
});
['pointerdown', 'pointerup', 'keydown'].forEach((name) => document.addEventListener(name, () => {
  unlock();
  unlockMusic();
}, { passive: true }));

let toastTimer = 0;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('is-visible'), 2600);
}

// ---------------------------------------------------------------- Arranque

document.body.dataset.current = 'menu';
setMusicEnabled(isEnabled());
setMusicScreen('menu');
tryAutoplayMusic();
focusMenu();
// Con la portada ya pintada, se adelantan los demás fondos para que no parpadeen.
window.addEventListener('load', () => setTimeout(() => {
  document.querySelectorAll('.backdrop').forEach((backdrop) => backdrop.classList.add('is-loaded'));
}, 800));
