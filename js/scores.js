// Clasificación compartida por Supabase, con copia local si aún no está configurado.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

const KEY = 'rosco-minero:clasificacion';
const MAX_SAVED = 200;
const TABLE = 'rosco_scores';

export function isSupabaseConfigured() {
  return /^https:\/\/[a-z\d-]+\.supabase\.co$/i.test(SUPABASE_URL)
    && SUPABASE_ANON_KEY.length > 20
    && !SUPABASE_ANON_KEY.includes('PEGA_AQUI');
}

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

function readLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === 'object').map(clean) : [];
  } catch {
    return [];
  }
}

const clamp = (value) => Math.min(25, Math.max(0, Math.trunc(Number(value)) || 0));

function clean(item) {
  return {
    nick: String(item.nick ?? 'Invitado').trim().slice(0, 24) || 'Invitado',
    playedAt: String(item.playedAt ?? item.played_at ?? ''),
    seconds: Math.max(0, Number(item.seconds) || 0),
    correct: clamp(item.correct),
    errors: clamp(item.errors),
    pending: clamp(item.pending),
    completed: Boolean(item.completed),
  };
}

/** Primero los roscos completados (por tiempo); después, por aciertos. */
function compare(a, b) {
  if (a.completed !== b.completed) return a.completed ? -1 : 1;
  const order = a.completed
    ? [a.seconds - b.seconds, a.errors - b.errors]
    : [b.correct - a.correct, a.errors - b.errors, a.seconds - b.seconds];
  return order.find((difference) => difference !== 0) ?? a.playedAt.localeCompare(b.playedAt);
}

function remember(score) {
  try {
    const scores = [...readLocal(), clean(score)].sort(compare).slice(0, MAX_SAVED);
    localStorage.setItem(KEY, JSON.stringify(scores));
    return true;
  } catch {
    return false; // el resultado compartido sigue disponible aunque localStorage falle
  }
}

function headers() {
  return {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  };
}

async function request(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { ...headers(), ...options.headers },
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Supabase respondió ${response.status}: ${details.slice(0, 240)}`);
  }
  return response.status === 204 ? null : response.json();
}

export async function saveScore(result) {
  const localScore = clean(result);
  const savedLocally = remember(localScore);

  if (!isSupabaseConfigured()) return { saved: savedLocally, shared: false, playedAt: localScore.playedAt };

  const payload = {
    nick: localScore.nick,
    seconds: localScore.seconds,
    correct: localScore.correct,
    errors: localScore.errors,
    pending: localScore.pending,
    completed: localScore.completed,
  };
  try {
    const rows = await request(`${TABLE}?select=nick,played_at,seconds,correct,errors,pending,completed`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });
    const shared = clean(rows[0]);
    remember(shared);
    return { saved: true, shared: true, playedAt: shared.playedAt };
  } catch (error) {
    console.error('No se pudo enviar el resultado a la clasificación compartida.', error);
    return { saved: savedLocally, shared: false, playedAt: localScore.playedAt };
  }
}

export async function topScores(limit = 10) {
  if (!isSupabaseConfigured()) return { scores: readLocal().sort(compare).slice(0, limit), shared: false };

  try {
    const fields = 'nick,played_at,seconds,correct,errors,pending,completed';
    const order = 'completed.desc,sort_seconds.asc.nullslast,sort_correct.desc.nullslast,errors.asc,played_at.asc';
    const scores = await request(`${TABLE}?select=${fields}&order=${order}&limit=${encodeURIComponent(limit)}`);
    return { scores: scores.map(clean), shared: true };
  } catch (error) {
    console.error('No se pudo cargar la clasificación compartida.', error);
    return { scores: readLocal().sort(compare).slice(0, limit), shared: false, unavailable: true };
  }
}
