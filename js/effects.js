// Partículas en un único canvas: chispas de los picos y confeti del rosco perfecto.

const canvas = document.getElementById('effects');
const context = canvas.getContext('2d');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const CONFETTI = ['#ffd273', '#e4783f', '#6fe39a', '#fff2d6', '#4f9de0'];

let particles = [];
let raining = false;
let frame = 0;
let last = 0;

const random = (min, max) => min + Math.random() * (max - min);

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function start() {
  if (frame) return;
  resize();
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

function tick(now) {
  const delta = Math.min(0.05, (now - last) / 1000);
  last = now;
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (raining && particles.length < 170) addConfetti(-20);
  particles = particles.filter((particle) => {
    particle.life -= delta;
    particle.vy += particle.gravity * delta;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    if (particle.life <= 0 || particle.y > window.innerHeight + 30) return false;
    (particle.spin === undefined ? drawSpark : drawConfetti)(particle, delta);
    return true;
  });
  context.globalAlpha = 1;
  frame = particles.length || raining ? requestAnimationFrame(tick) : 0;
}

function drawSpark({ x, y, vx, vy, life, span, color, size }) {
  context.globalAlpha = Math.max(0, life / span);
  context.strokeStyle = color;
  context.lineWidth = size;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x - vx * 0.035, y - vy * 0.035);
  context.stroke();
}

function drawConfetti(particle, delta) {
  particle.angle += particle.spin * delta;
  context.save();
  context.globalAlpha = Math.min(1, particle.life);
  context.translate(particle.x + Math.sin(particle.angle) * 8, particle.y);
  context.rotate(particle.angle);
  context.scale(1, Math.cos(particle.angle * 1.7));
  context.fillStyle = particle.color;
  context.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
  context.restore();
}

/** Chispas desde el centro de un elemento, lanzadas en todas direcciones. */
export function sparks(element, colors, amount = 26) {
  if (calm.matches) return;
  const box = element.getBoundingClientRect();
  for (let i = 0; i < amount; i++) {
    const angle = random(0, Math.PI * 2);
    const speed = random(90, 380);
    const span = random(0.35, 0.8);
    particles.push({
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      gravity: 620,
      life: span,
      span,
      size: random(1.4, 3),
      color: colors[i % colors.length],
    });
  }
  start();
}

function addConfetti(y) {
  particles.push({
    x: random(-0.05, 1.05) * window.innerWidth,
    y,
    vx: random(-35, 35),
    vy: random(40, 120),
    gravity: 60,
    life: 7,
    angle: random(0, Math.PI * 2),
    spin: random(-3.8, 3.8),
    size: random(8, 15),
    color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
  });
}

export function confetti(on) {
  raining = on && !calm.matches;
  if (!raining) {
    particles = particles.filter((particle) => particle.spin === undefined);
    return;
  }
  for (let i = 0; i < 90; i++) addConfetti(random(-window.innerHeight, window.innerHeight * 0.6));
  start();
}

window.addEventListener('resize', () => { if (frame) resize(); });