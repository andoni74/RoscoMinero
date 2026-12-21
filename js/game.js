// La partida (portada de gameplay.gd).
//   ENTER → comprobar (con el campo vacío = pasapalabra)
//   TAB   → pasapalabra (también vale escribir «pasapalabra»)

import { QUESTIONS, isCorrect, normalize } from './questions.js';
import * as ring from './ring.js';
import { buildKeyboard } from './keyboard.js';
import { sparks } from './effects.js';
import { play, buzz } from './sound.js';
import { startGameMusic, stopMusic } from './music.js';

const MATCH_SECONDS = 600;
const MAX_LENGTH = 32;
const $ = (id) => document.getElementById(id);

const screen = document.querySelector('[data-screen="game"]');
const input = $('answer');
const display = $('display');
const clue = $('clue');
const feedback = $('feedback');
const countdown = $('countdown');
const touch = window.matchMedia('(pointer: coarse), (max-width: 899.98px)');

let phase = 'idle'; // idle → counting → playing → over
let session = 0;
let states = [];
let current = 0;
let deadline = 0;
let clockTimer = 0;
let lastSecond = 0;
let onFinish = () => {};

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const count = (state) => states.filter((value) => value === state).length;
const isPaused = () => document.querySelector('dialog[open]') !== null;

export const isRunning = () => phase === 'counting' || phase === 'playing';

// ---------------------------------------------------------------- Ciclo

export function setup(finishCallback) {
  onFinish = finishCallback;
  ring.build(QUESTIONS.map((question) => question.letter));
  buildKeyboard($('keyboard'), { onType: type, onErase: erase });
  touch.addEventListener('change', applyInputMode);
  applyInputMode();
  bindControls();
  new ResizeObserver(() => { if (phase === 'playing') fitClue(); }).observe($('ring'));
}

/** Deja la pantalla lista antes de que se abra el telón. */
export function prepare(nick) {
  stop();
  states = QUESTIONS.map(() => 'pending');
  current = 0;
  $('game-nick').textContent = nick;
  ring.reset();
  ring.toggle('is-counting', true);
  countdown.textContent = '';
  setAnswer('');
  setFeedback('', '');
  updateCounters();
  showTime(MATCH_SECONDS);
}

export async function begin() {
  const mine = ++session;
  const alive = () => mine === session;
  phase = 'counting';
  ring.toggle('is-hidden', false);
  ring.toggle('is-entering', true);
  for (const step of ['3', '2', '1', '¡A picar!']) {
    countdown.textContent = step;
    countdown.classList.toggle('is-word', step.length > 1);
    ring.replay(countdown, 'is-new');
    play(step.length > 1 ? 'go' : 'count');
    await wait(step.length > 1 ? 620 : 640);
    if (!alive()) return;
  }
  ring.toggle('is-entering', false);
  ring.toggle('is-counting', false);
  phase = 'playing';
  deadline = Date.now() + MATCH_SECONDS * 1000;
  startGameMusic();
  lastSecond = MATCH_SECONDS;
  clockTimer = setInterval(updateClock, 200);
  showQuestion();
}

export function stop() {
  session += 1;
  phase = 'idle';
  clearInterval(clockTimer);
  stopMusic();
}

async function finish(completed, reason) {
  clearInterval(clockTimer);
  phase = 'over';
  const mine = session;
  const remaining = Math.max(0, (deadline - Date.now()) / 1000);
  document.querySelector('dialog[open]')?.close();
  input.blur();
  ring.setActive(-1);
  ring.toggle('is-over', true);
  ring.toggle('is-urgent', false);
  ring.toggle('is-cheering', completed);
  $('mode').textContent = 'Fin de la partida';
  clue.style.fontSize = '';
  clue.textContent = reason;
  setFeedback(`Aciertos: ${count('correct')} · Fallos: ${count('incorrect')}`, '');
  play('over');
  await wait(1700);
  if (mine !== session) return;
  phase = 'idle';
  onFinish({
    playedAt: new Date().toISOString(),
    seconds: MATCH_SECONDS - remaining,
    correct: count('correct'),
    errors: count('incorrect'),
    pending: count('pending'),
    completed,
    reason,
    states: [...states],
  });
}

// ---------------------------------------------------------------- Jugadas

function submit(emptyPasses) {
  if (phase !== 'playing' || isPaused()) return;
  const answer = input.value.trim();
  const clean = normalize(answer);
  if (clean === 'pasapalabra' || (clean === '' && emptyPasses)) {
    pass();
    return;
  }
  if (clean === '') {
    setFeedback('Escribe la respuesta o pasa palabra', 'pass');
    ring.replay($('field'), 'is-shaking');
    return;
  }
  const question = QUESTIONS[current];
  const right = isCorrect(answer, question);
  const outcome = right ? 'correct' : 'incorrect';
  states[current] = outcome;
  ring.setState(current, outcome);
  const letter = ring.react(current, outcome);
  if (right) {
    setFeedback(`¡Correcto! ${question.answer}`, 'ok');
    sparks(letter, ['#ffe08a', '#ffb347', '#6fe39a', '#fff8e6']);
    buzz(25);
  } else {
    setFeedback(`Incorrecto: era ${question.answer}`, 'ko');
    ring.replay($('card'), 'is-shaking');
    buzz([60, 40, 60]);
  }
  play(right ? 'correct' : 'wrong');
  updateCounters(right ? 'count-ok' : 'count-ko');
  advance();
}

function pass() {
  if (phase !== 'playing' || isPaused()) return;
  setAnswer('');
  if (count('pending') <= 1) {
    setFeedback('Es la última letra: ¡responde!', 'pass');
    ring.replay($('field'), 'is-shaking');
    return;
  }
  setFeedback(`La ${QUESTIONS[current].letter} queda para la otra vuelta`, 'pass');
  ring.react(current, 'pass');
  play('pass');
  buzz(12);
  advance();
}

function advance() {
  for (let offset = 1; offset <= states.length; offset++) {
    const next = (current + offset) % states.length;
    if (states[next] === 'pending') {
      current = next;
      showQuestion();
      return;
    }
  }
  finish(true, '¡Rosco completado!');
}

// ---------------------------------------------------------------- Presentación

function showQuestion() {
  const { letter, mode, clue: text } = QUESTIONS[current];
  $('letter').textContent = letter;
  $('mode').textContent = mode === 'starts' ? 'Empieza por' : 'Contiene la';
  clue.textContent = text;
  fitClue();
  ring.replay(clue, 'is-new');
  setAnswer('');
  ring.setActive(current);
  focusAnswer();
}

/** Reduce la letra de la pista hasta que cabe en su hueco. */
function fitClue() {
  const range = document.createRange();
  range.selectNodeContents(clue);
  clue.style.fontSize = '';
  let size = parseFloat(getComputedStyle(clue).fontSize);
  const smallest = Math.min(size, 12.5);
  while (size > smallest && range.getBoundingClientRect().height > clue.clientHeight) {
    size -= 0.5;
    clue.style.fontSize = `${size}px`;
  }
}

function setFeedback(message, tone) {
  feedback.textContent = message;
  feedback.dataset.tone = tone;
  ring.replay(feedback, 'is-new');
}

function updateCounters(bumped) {
  $('count-ok').textContent = count('correct');
  $('count-ko').textContent = count('incorrect');
  $('count-todo').textContent = count('pending');
  if (bumped) ring.replay($(bumped).parentElement, 'is-bumped');
}

function updateClock() {
  const remaining = Math.max(0, (deadline - Date.now()) / 1000);
  const second = Math.ceil(remaining);
  if (second === lastSecond) return;
  lastSecond = second;
  showTime(second);
  if (second <= 10 && second > 0) play('tick');
  if (remaining <= 0) finish(false, 'Se agotó el tiempo');
}

function showTime(second) {
  $('clock-value').textContent = `${String(Math.floor(second / 60)).padStart(2, '0')}:${String(second % 60).padStart(2, '0')}`;
  $('clock').classList.toggle('is-urgent', second <= 60);
  ring.toggle('is-urgent', second <= 60);
}

// ---------------------------------------------------------------- Escritura

function applyInputMode() {
  screen.dataset.input = touch.matches ? 'touch' : 'keys';
  input.readOnly = touch.matches;
  if (phase === 'playing') focusAnswer();
}

function focusAnswer() {
  if (touch.matches) input.blur();
  else input.focus({ preventScroll: true });
}

function setAnswer(value) {
  input.value = value.slice(0, MAX_LENGTH);
  display.textContent = input.value;
  display.style.setProperty('--len', Math.max(1, input.value.length));
  $('field').classList.toggle('is-typing', input.value !== '');
  $('submit').classList.toggle('is-idle', input.value.trim() === '');
}

function type(character) {
  if (phase !== 'playing' || isPaused()) return;
  setAnswer((input.value + character).trimStart());
  play('key');
  buzz(6);
}

function erase() {
  if (phase !== 'playing' || isPaused()) return;
  setAnswer(input.value.slice(0, -1));
  play('key');
}

function bindControls() {
  // pointerdown sin quitar el foco al campo; el clic queda para teclado y lectores.
  const tap = (id, action) => {
    $(id).addEventListener('pointerdown', (event) => event.preventDefault());
    $(id).addEventListener('click', action);
  };
  tap('submit', () => submit(false));
  tap('pass', pass);

  $('card').addEventListener('submit', (event) => { event.preventDefault(); submit(true); });
  input.addEventListener('input', () => {
    const caret = input.selectionStart;
    setAnswer(input.value.toUpperCase());
    input.setSelectionRange(caret, caret);
  });
  // Si algo roba el foco (un clic fuera, por ejemplo) se lo devolvemos al campo.
  input.addEventListener('blur', () => setTimeout(() => {
    if (phase === 'playing' && !isPaused() && !touch.matches) focusAnswer();
  }, 0));

  document.addEventListener('keydown', (event) => {
    if (phase !== 'playing' || isPaused() || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab') {
      event.preventDefault();
      if (!event.repeat) pass();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) submit(true);
    } else if (touch.matches && event.key === 'Backspace') {
      event.preventDefault();
      erase();
    } else if (touch.matches && /^[\p{L}\d ]$/u.test(event.key)) {
      event.preventDefault();
      type(event.key.toUpperCase());
    }
  });
}
