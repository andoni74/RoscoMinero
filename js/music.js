const menuTrack = new Audio(new URL('../assets/audio/intro.mp3', import.meta.url));
const gameTracks = Array.from({ length: 8 }, (_, index) => {
  const part = String(index + 1).padStart(2, '0');
  return new Audio(new URL(`../assets/audio/rosco-${part}.wav`, import.meta.url));
});

const tracks = [menuTrack, ...gameTracks];
for (const track of tracks) {
  track.preload = 'none';
  track.volume = 0.7;
}

let wanted = 'menu';
let current = null;
let unlocked = false;
let prepared = false;
let enabled = true;
let playback = 0;

function stop() {
  playback += 1;
  for (const track of tracks) {
    track.pause();
    track.currentTime = 0;
    track.onended = null;
  }
  current = null;
}

function start(name) {
  wanted = name;
  if (!unlocked || !enabled) return;
  if (name === 'menu' && current === menuTrack && !menuTrack.paused) return;
  if (name === 'game' && current && !current.paused) return;

  stop();
  const turn = playback;
  if (name === 'menu') {
    current = menuTrack;
    menuTrack.play().catch(() => {
      if (turn === playback) current = null;
    });
    return;
  }

  if (name !== 'game') return;
  let index = 0;
  const playNext = () => {
    if (turn !== playback || !enabled || wanted !== 'game') return;
    const track = gameTracks[index++];
    if (!track) {
      current = null;
      return;
    }
    current = track;
    track.onended = playNext;
    track.play().catch(() => {
      if (turn === playback) current = null;
    });
  };
  playNext();
}

/** Reintenta el audio dentro de una acción del jugador y prepara las pistas de la partida. */
export function unlockMusic() {
  unlocked = true;
  if (!prepared) {
    prepared = true;
    for (const track of tracks) {
      track.preload = 'auto';
      track.load();
    }
  }
  if (wanted === 'menu') start('menu');
}

/** Prueba la reproducción automática al cargar; el navegador puede bloquearla. */
export function tryAutoplayMusic() {
  unlocked = true;
  start(wanted || 'menu');
}

export function setMusicScreen(name) {
  if (name === 'menu') {
    start('menu');
  } else {
    wanted = name === 'game' ? 'game' : '';
    stop();
  }
}

export function startGameMusic() {
  start('game');
}

export function stopMusic() {
  stop();
}

export function setMusicEnabled(value) {
  enabled = value;
  if (!enabled) stop();
  else if (wanted === 'menu' || wanted === 'game') start(wanted);
}
