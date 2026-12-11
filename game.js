'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

const SPEED_BOOST_DURATION = 5;   // duración del boost de velocidad (s)
const TRIPLE_SHOT_DURATION = 5;   // duración del triple disparo (s)
const TRIPLE_SHOT_OFFSET   = 12;  // separación lateral de las balas laterales (px)

// Escudo: absorbe impactos con asteroides/estrellas fugaces
const SHIELD_DURATION = 8;        // duración del escudo (s)
const SHIELD_COST = 1;            // segundos de escudo que cuesta cada absorción
const SHIELD_COLOR = '#b48cff';   // violeta, para distinguirlo del boost cian

// Estrella fugaz: asteroide especial más rápido, efímero y más valioso
const SHOOTING_STAR = {
  SPEED: 160,        // px/s (más rápido que un asteroide grande ~32)
  TTL: 6,            // segundos antes de desaparecer
  POINTS: 30,        // 1.5× el asteroide grande (20)
  SPAWN_MIN: 6,      // segundos mínimos entre apariciones
  SPAWN_MAX: 12,     // segundos máximos entre apariciones
};

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Skins de la nave ──────────────────────────────────────────────────────────
// Cada skin define color de trazo, color de la llama y silueta (polilínea).
const SKINS = [
  {
    id: 'clasica', name: 'CLÁSICA',
    stroke: '#fff',
    flame: 'rgba(255, 130, 0, 0.85)',
    verts: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
  },
  {
    id: 'delta', name: 'DELTA',
    stroke: '#4ff0ff',
    flame: 'rgba(79, 240, 255, 0.9)',
    verts: [[22, 0], [-10, -11], [-4, 0], [-10, 11]],
  },
  {
    id: 'doblecola', name: 'DOBLE COLA',
    stroke: '#ffd24a',
    flame: 'rgba(255, 140, 0, 0.9)',
    verts: [[20, 0], [-10, -10], [-15, -3], [-7, 0], [-15, 3], [-10, 10]],
  },
  {
    id: 'lanceta', name: 'LANCETA',
    stroke: '#4dff6a',
    flame: 'rgba(120, 255, 150, 0.85)',
    verts: [[25, 0], [-11, -6], [-5, 0], [-11, 6]],
  },
  {
    id: 'bucle', name: 'BUCLE',
    stroke: '#ff4fa3',
    flame: 'rgba(255, 90, 170, 0.85)',
    verts: [[18, 0], [-15, -11], [-4, 0], [-15, 11]],
  },
];

const SKIN_KEY = 'asteroids.skin';
let currentSkin = 0;

// Carga la skin guardada (por id, para tolerar reordenamientos); si es
// inválida o localStorage no está disponible, usa la clásica.
try {
  const savedId = localStorage.getItem(SKIN_KEY);
  const idx = SKINS.findIndex(s => s.id === savedId);
  if (idx >= 0) currentSkin = idx;
} catch (e) { /* modo privado / localStorage bloqueado → skin 0 */ }

function cycleSkin() {
  currentSkin = (currentSkin + 1) % SKINS.length;
  try { localStorage.setItem(SKIN_KEY, SKINS[currentSkin].id); } catch (e) {}
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260;  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      const thrust = speedTimer > 0 ? THRUST * 2 : THRUST;
      this.vx += Math.cos(this.angle) * thrust * dt;
      this.vy += Math.sin(this.angle) * thrust * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;

    // Triple disparo: 3 balas paralelas en línea recta (misma dirección)
    if (tripleTimer > 0) {
      const px = Math.cos(this.angle + Math.PI / 2);
      const py = Math.sin(this.angle + Math.PI / 2);
      return [
        new Bullet(ox + px * TRIPLE_SHOT_OFFSET, oy + py * TRIPLE_SHOT_OFFSET, this.angle),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox - px * TRIPLE_SHOT_OFFSET, oy - py * TRIPLE_SHOT_OFFSET, this.angle),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = SKINS[currentSkin];

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = skin.stroke;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Silueta de la skin activa (polilínea cerrada)
    ctx.beginPath();
    ctx.moveTo(skin.verts[0][0], skin.verts[0][1]);
    for (let i = 1; i < skin.verts.length; i++)
      ctx.lineTo(skin.verts[i][0], skin.verts[i][1]);
    ctx.closePath();
    ctx.stroke();

    // Llama del propulsor (cian durante el boost de velocidad)
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = speedTimer > 0
        ? 'rgba(79, 240, 255, 0.9)'
        : skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-ups (Velocidad / Triple disparo / Escudo) ───────────────────────────
class PowerUp {
  constructor(x, y, type = null) {
    this.x = x;
    this.y = y;
    // Tipo al azar: 1/3 de probabilidad para cada power-up
    this.type = type || ['speed', 'triple', 'shield'][randInt(0, 2)];
    const angle = rand(0, Math.PI * 2);
    const speed = rand(15, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = 14;
    this.ttl  = 10;   // desaparece si no se recoge a tiempo
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadeo cuando está por expirar
    if (this.ttl < 3 && Math.floor(this.ttl * 6) % 2 === 0) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    const color = this.type === 'triple' ? '#ff4ff0'
                : this.type === 'shield' ? SHIELD_COLOR
                : '#4ff0ff';

    // Círculo
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    if (this.type === 'triple') {
      // Tres balitas en línea horizontal (triple disparo)
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 6, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.type === 'shield') {
      // Icono de escudo (rombo puntiagudo abajo)
      ctx.beginPath();
      ctx.moveTo( 0, -9);
      ctx.lineTo( 7, -4);
      ctx.lineTo( 7,  2);
      ctx.lineTo( 0,  9);
      ctx.lineTo(-7,  2);
      ctx.lineTo(-7, -4);
      ctx.closePath();
      ctx.fill();
    } else {
      // Rayo (velocidad)
      ctx.beginPath();
      ctx.moveTo( 3, -9);
      ctx.lineTo(-4,  1);
      ctx.lineTo( 0,  1);
      ctx.lineTo(-3,  9);
      ctx.lineTo( 5, -2);
      ctx.lineTo( 1, -2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
class ShootingStar {
  constructor() {
    // Entra por un borde aleatorio y cruza el mapa
    const side = randInt(0, 3);
    if (side === 0) { this.x = -20;        this.y = rand(0, H); }
    if (side === 1) { this.x = W + 20;     this.y = rand(0, H); }
    if (side === 2) { this.x = rand(0, W); this.y = -20;        }
    if (side === 3) { this.x = rand(0, W); this.y = H + 20;     }

    const angle = rand(0, Math.PI * 2);
    this.vx = Math.cos(angle) * SHOOTING_STAR.SPEED;
    this.vy = Math.sin(angle) * SHOOTING_STAR.SPEED;
    this.radius = 14;
    this.ttl  = SHOOTING_STAR.TTL;
    this.dead = false;

    // Polígono irregular (más pequeño y puntiagudo)
    const n = randInt(5, 7);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * (i % 2 === 0 ? 1 : 0.55);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    this.rot = rand(0, Math.PI * 2);
    this.rotSpeed = rand(-3, 3);
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadeo cuando está por expirar
    if (this.ttl < 2 && Math.floor(this.ttl * 6) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Estela (dirección opuesta al movimiento)
    const speed = Math.hypot(this.vx, this.vy) || 1;
    const nx = -this.vx / speed;
    const ny = -this.vy / speed;
    ctx.strokeStyle = 'rgba(79, 240, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx * 12, ny * 12);
    ctx.lineTo(nx * 34, ny * 34);
    ctx.stroke();

    ctx.rotate(this.rot);
    ctx.strokeStyle = '#4ff0ff';
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Popup de puntuación ───────────────────────────────────────────────────────
class ScorePopup {
  constructor(x, y, points) {
    this.x = x;
    this.y = y;
    this.points = points;
    this.vy = -35;       // px/s hacia arriba
    this.ttl = 1.0;
    this.life = 1.0;
    this.dead = false;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = Math.max(0, this.ttl / this.life).toFixed(2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = `rgba(77, 255, 77, ${alpha})`;
    ctx.fillText(`+${this.points}`, this.x, this.y);
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps, shootingStars, scorePopups;
let score, lives, level;
let speedTimer;   // segundos restantes del boost de velocidad
let tripleTimer;  // segundos restantes del triple disparo
let shieldTimer;  // segundos restantes del escudo
let starSpawnTimer;  // cuenta atrás para la próxima estrella fugaz
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  shootingStars = [];
  scorePopups = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  speedTimer = 0;
  tripleTimer = 0;
  shieldTimer = 0;
  starSpawnTimer = rand(SHOOTING_STAR.SPAWN_MIN, SHOOTING_STAR.SPAWN_MAX);
  state  = 'playing';
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  shootingStars = [];
  scorePopups = [];
  speedTimer = 0;
  tripleTimer = 0;
  shieldTimer = 0;
  starSpawnTimer = rand(SHOOTING_STAR.SPAWN_MIN, SHOOTING_STAR.SPAWN_MAX);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Cambiar skin (funciona durante el juego y en la pantalla de game over)
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    scorePopups.forEach(p => p.update(dt));
    scorePopups = scorePopups.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    powerUps.forEach(p => p.update(dt));
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    scorePopups.forEach(p => p.update(dt));
    scorePopups = scorePopups.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));
  shootingStars.forEach(s => s.update(dt));
  scorePopups.forEach(p => p.update(dt));

  if (speedTimer  > 0) speedTimer  = Math.max(0, speedTimer  - dt);
  if (tripleTimer > 0) tripleTimer = Math.max(0, tripleTimer - dt);
  if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);

  // Aparición aleatoria de estrellas fugaces
  starSpawnTimer -= dt;
  if (starSpawnTimer <= 0) {
    shootingStars.push(new ShootingStar());
    starSpawnTimer = rand(SHOOTING_STAR.SPAWN_MIN, SHOOTING_STAR.SPAWN_MAX);
  }

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerUps  = powerUps.filter(p => !p.dead);
  shootingStars = shootingStars.filter(s => !s.dead);
  scorePopups    = scorePopups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size];
        scorePopups.push(new ScorePopup(a.x, a.y, POINTS[a.size]));
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        // Drop de power-up (solo asteroides grandes/medianos)
        // 15% total: tipo al azar (velocidad, triple disparo o escudo — 1/3 c/u)
        if (a.size >= 2 && Math.random() < 0.15)
          powerUps.push(new PowerUp(a.x, a.y));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Bala vs estrella fugaz (sin división)
  for (const b of bullets) {
    for (const s of shootingStars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        score += SHOOTING_STAR.POINTS;
        scorePopups.push(new ScorePopup(s.x, s.y, SHOOTING_STAR.POINTS));
        explode(s.x, s.y, 12);
      }
    }
  }
  shootingStars = shootingStars.filter(s => !s.dead);
  bullets        = bullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (shieldTimer > 0) {
          // El escudo absorbe el impacto: anula el asteroide sin dividirlo
          a.dead = true;
          shieldTimer = Math.max(0, shieldTimer - SHIELD_COST);
          explode(a.x, a.y, a.size * 4);
        } else {
          killShip();
          break;
        }
      }
    }
  }

  // Nave vs estrella fugaz (respeta invencibilidad)
  if (ship.invincible <= 0) {
    for (const s of shootingStars) {
      if (!s.dead && dist(ship, s) < ship.radius + s.radius * 0.82) {
        if (shieldTimer > 0) {
          s.dead = true;
          shieldTimer = Math.max(0, shieldTimer - SHIELD_COST);
          explode(s.x, s.y, 10);
        } else {
          killShip();
          break;
        }
      }
    }
  }

  // Nave vs power-up (no requiere invencibilidad)
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'triple') tripleTimer = TRIPLE_SHOT_DURATION;
      else if (p.type === 'shield') shieldTimer = SHIELD_DURATION;
      else speedTimer = SPEED_BOOST_DURATION;
      explode(p.x, p.y, 6);
    }
  }
  powerUps = powerUps.filter(p => !p.dead);
  asteroids = asteroids.filter(a => !a.dead);        // limpia los absorbidos por el escudo
  shootingStars = shootingStars.filter(s => !s.dead);

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = SKINS[currentSkin].stroke;
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo( 9,  0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3,  0);
  ctx.lineTo(-6,  5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

// Indicador de un power-up activo (barra proporcional al tiempo restante)
function drawBoostIndicator(label, timer, duration, yText, color) {
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.fillText(`${label} ${timer.toFixed(1)}s`, 14, yText);

  const BAR_W = 100;
  const BAR_H = 6;
  const yBar = yText + 8;
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(14.5, yBar + 0.5, BAR_W, BAR_H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.fillRect(14, yBar, BAR_W * (timer / duration), BAR_H);
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  // Indicador de skin activa (abajo a la izquierda, en su color)
  ctx.textAlign = 'left';
  ctx.font = '13px monospace';
  ctx.fillStyle = SKINS[currentSkin].stroke;
  ctx.fillText(`SKIN  ${SKINS[currentSkin].name}`, 14, H - 14);
  ctx.font = '15px monospace';

  // Indicadores de power-ups activos
  if (speedTimer > 0)
    drawBoostIndicator('×2', speedTimer, SPEED_BOOST_DURATION, 48, '#4ff0ff');
  if (tripleTimer > 0)
    drawBoostIndicator('×3', tripleTimer, TRIPLE_SHOT_DURATION, 78, '#ff4ff0');
  if (shieldTimer > 0)
    drawBoostIndicator('ESCUDO', shieldTimer, SHIELD_DURATION, 108, SHIELD_COLOR);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  powerUps.forEach(p => p.draw());
  shootingStars.forEach(s => s.draw());
  asteroids.forEach(a => a.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  // Escudo activo (se dibuja aunque la nave parpadee por invencibilidad)
  if (shieldTimer > 0 && !ship.dead && state === 'playing') {
    // Parpadeo cuando está por expirar
    if (shieldTimer >= 2 || Math.floor(shieldTimer * 6) % 2 === 0) {
      const alpha = shieldTimer < 2 ? 0.45 : 0.8;
      ctx.strokeStyle = SHIELD_COLOR;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, ship.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Puntuación flotante (encima de todo lo demás)
  scorePopups.forEach(p => p.draw());

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
