// Preferencias pequeñas. En modo privado localStorage puede fallar: se ignora.

export function load(key, fallback = '') {
  try {
    return localStorage.getItem(`rosco-minero:${key}`) ?? fallback;
  } catch {
    return fallback;
  }
}

export function store(key, value) {
  try {
    localStorage.setItem(`rosco-minero:${key}`, value);
  } catch { /* sin almacenamiento, se juega igual */ }
}