const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

let width, height;
function resize() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  width = rect.width;
  height = rect.height;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resize);

// Audio Context & Sound Synthesis
let audioCtx = null;
let isMuted = false;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'shoot') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'score') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'gameOver') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(60, now + 0.5);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch (e) {
    console.error(e);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Game States
const STATE_START = 0;
const STATE_PLAYING = 1;
const STATE_GAMEOVER = 2;
let gameState = STATE_START;

let score = 0;
let highScore = localStorage.getItem('orbit_highScore') || 0;
bestEl.textContent = highScore;

// Entities
let ship = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  radius: 8,
  active: false,
  trail: []
};

let planets = [];
let orbs = [];
let debrisList = [];

// Interaction / Sling variables
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragCurrentX = 0;
let dragCurrentY = 0;

function initLevel() {
  ship.x = width / 2;
  ship.y = height - 80;
  ship.vx = 0;
  ship.vy = 0;
  ship.active = false;
  ship.trail = [];

      planets = [
    { x: width * 0.52, y: height * 0.36, radius: 32, mass: 1150, color: '#38bdf8' }
  ];


  orbs = [];
  debrisList = [];
  spawnOrbs(4);
  spawnDebris(3);
}

function getSafePoint(margin = 45) {
  for (let tries = 0; tries < 25; tries++) {
    const x = Math.random() * (width - margin * 2) + margin;
    const y = Math.random() * (height * 0.65) + 45;
    const nearPlanet = planets.some(p => Math.hypot(x - p.x, y - p.y) < p.radius + 36);
    if (!nearPlanet) return { x, y };
  }
  return { x: width * 0.5, y: height * 0.5 };
}

function spawnOrbs(count) {
  for (let i = 0; i < count; i++) {
    const pos = getSafePoint(40);
    orbs.push({
      x: pos.x,
      y: pos.y,
      radius: 11,
      collected: false,
      pulse: Math.random() * Math.PI
    });
  }
}

function spawnDebris(count) {
  for (let i = 0; i < count; i++) {
    const pos = getSafePoint(45);
    debrisList.push({
      x: pos.x,
      y: pos.y,
      vx: (Math.random() - 0.5) * 0.9,
      vy: (Math.random() - 0.5) * 0.9,
      radius: 10
    });
  }
}


// Input handlers
function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
}

canvas.addEventListener('mousedown', onPointerDown);
canvas.addEventListener('mousemove', onPointerMove);
canvas.addEventListener('mouseup', onPointerUp);

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  onPointerDown(e);
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  onPointerMove(e);
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  onPointerUp(e);
}, { passive: false });

function onPointerDown(e) {
  initAudio();
  if (gameState !== STATE_PLAYING) return;
    const coords = getCanvasCoords(e);
    const dist = Math.hypot(coords.x - ship.x, coords.y - ship.y);
    if (dist < 80) {
      isDragging = true;
      ship.active = false;
      dragStartX = ship.x;
      dragStartY = ship.y;
      dragCurrentX = coords.x;
      dragCurrentY = coords.y;
    }
}

function onPointerMove(e) {
  if (!isDragging) return;
  const coords = getCanvasCoords(e);
  dragCurrentX = coords.x;
  dragCurrentY = coords.y;
}

function onPointerUp(e) {
  if (!isDragging) return;
  isDragging = false;

  const dx = dragCurrentX - dragStartX;
  const dy = dragCurrentY - dragStartY;
  const power = 0.15;

  ship.vx = -dx * power;
  ship.vy = -dy * power;
  ship.active = true;
  playSound('shoot');
}

startBtn.addEventListener('click', () => {
  initAudio();
  score = 0;
  scoreEl.textContent = score;
  overlay.style.opacity = '0';
  setTimeout(() => {
    overlay.style.display = 'none';
  }, 300);
  gameState = STATE_PLAYING;
  resize();
  initLevel();
});

function triggerGameOver(reason) {
  gameState = STATE_GAMEOVER;
  playSound('gameOver');
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('orbit_highScore', highScore);
    bestEl.textContent = highScore;
  }
  overlayTitle.textContent = "MISSION FAILED";
  overlayDesc.textContent = reason + ` Final Score: ${score}`;
  startBtn.textContent = "TRY AGAIN";
  overlay.style.display = 'flex';
  setTimeout(() => overlay.style.opacity = '1', 10);
}

// Main Loop
let lastTime = performance.now();

function gameLoop(time) {
  const dt = Math.min((time - lastTime) / 1000, 0.1);
  lastTime = time;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function update(dt) {
  if (gameState !== STATE_PLAYING) return;

  // Debris movement
  for (let d of debrisList) {
    d.x += d.vx;
    d.y += d.vy;
    if (d.x < d.radius || d.x > width - d.radius) d.vx *= -1;
    if (d.y < d.radius || d.y > height - d.radius) d.vy *= -1;
  }

  if (ship.active) {
    // Gravity calculation
    for (let p of planets) {
      const dx = p.x - ship.x;
      const dy = p.y - ship.y;
      const distSq = dx * dx + dy * dy + 400; // damping distance
      const dist = Math.sqrt(distSq);
      const force = (p.mass / distSq);

      ship.vx += (dx / dist) * force;
      ship.vy += (dy / dist) * force;

      // Planet collision check
      if (dist < p.radius + ship.radius) {
        triggerGameOver("Probe crashed into a planet gravity well!");
        return;
      }
    }
 // Gentle damping + speed cap for smoother control
  ship.vx *= 0.996;
  ship.vy *= 0.996;
  const spd = Math.hypot(ship.vx, ship.vy);
  if (spd > 9.5) {
    ship.vx = (ship.vx / spd) * 9.5;
    ship.vy = (ship.vy / spd) * 9.5;
  }
    // Update ship position
    ship.x += ship.vx;
    ship.y += ship.vy;

    // Trail tracking
    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 25) ship.trail.shift();

    // Screen bounds check
        if (ship.x < ship.radius) {
      ship.x = ship.radius;
      ship.vx = Math.abs(ship.vx) * 0.85;
    } else if (ship.x > width - ship.radius) {
      ship.x = width - ship.radius;
      ship.vx = -Math.abs(ship.vx) * 0.85;
    }
    if (ship.y < ship.radius) {
      ship.y = ship.radius;
      ship.vy = Math.abs(ship.vy) * 0.85;
    } else if (ship.y > height - ship.radius) {
      ship.y = height - ship.radius;
      ship.vy = -Math.abs(ship.vy) * 0.85;
    }

   // Debris collision check (deflects probe instead of instant game over)
  for (let d of debrisList) {
    const dx = ship.x - d.x;
    const dy = ship.y - d.y;
    const dist = Math.hypot(dx, dy);
    if (dist < ship.radius + d.radius && dist > 0) {
      playSound('hit');
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = d.x + nx * (ship.radius + d.radius + 2);
      ship.y = d.y + ny * (ship.radius + d.radius + 2);
      ship.vx = nx * 4.2;
      ship.vy = ny * 4.2;
    }
  }

    // Orb collection check
    for (let o of orbs) {
      if (!o.collected) {
        const dist = Math.hypot(ship.x - o.x, ship.y - o.y);
        if (dist < ship.radius + o.radius) {
          o.collected = true;
          score += 100;
          scoreEl.textContent = score;
          playSound('score');

          //          // Check if all orbs collected
          if (orbs.every(item => item.collected)) {
            score += 500; // Bonus
            scoreEl.textContent = score;

            // Gradually add a 2nd and 3rd planet as waves are cleared
            if (planets.length === 1) {
              planets.push({ x: width * 0.25, y: height * 0.55, radius: 26, mass: 950, color: '#ec4899' });
            } else if (planets.length === 2) {
              planets.push({ x: width * 0.75, y: height * 0.28, radius: 24, mass: 850, color: '#22c55e' });
            }

            spawnOrbs(4);
            spawnDebris(1); // Add difficulty
          }

          }
        }
      }
    }
  }
}

function render() {
  ctx.clearRect(0, 0, width, height);

  // Render Space background grid/stars effect
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  for (let i = 0; i < 40; i++) {
    let px = (i * 73) % width;
    let py = (i * 137) % height;
    ctx.fillRect(px, py, 1.5, 1.5);
  }

  // Render Planets & Gravity Rings
  for (let p of planets) {
    // Gravity influence ring
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
    ctx.strokeStyle = p.color + '22';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Planet body
    const grad = ctx.createRadialGradient(p.x - p.radius * 0.3, p.y - p.radius * 0.3, p.radius * 0.1, p.x, p.y, p.radius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, p.color);
    grad.addColorStop(1, '#0f172a');

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.color;
    ctx.stroke();
  }

  // Render Orbs
  for (let o of orbs) {
    if (!o.collected) {
      o.pulse += 0.05;
      let currentRadius = o.radius + Math.sin(o.pulse) * 2;
      
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#facc15';
      ctx.beginPath();
      ctx.arc(o.x, o.y, currentRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // Render Debris
  for (let d of debrisList) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#64748b';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
  }

  // Render Trail
  if (ship.trail.length > 1) {
    ctx.beginPath();
    ctx.moveTo(ship.trail[0].x, ship.trail[0].y);
    for (let i = 1; i < ship.trail.length; i++) {
      ctx.lineTo(ship.trail[i].x, ship.trail[i].y);
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Render Ship
   // Render Ship
  ctx.save();
  ctx.translate(ship.x, ship.y);
  let angle = ship.active ? Math.atan2(ship.vy, ship.vx) : -Math.PI / 2;
  if (isDragging) {
    // Point the ship nose forward along the launch trajectory (opposite the pull)
    angle = Math.atan2(-(dragCurrentY - dragStartY), -(dragCurrentX - dragStartX));
  }
  ctx.rotate(angle);

  // Ship hull
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fillStyle = '#38bdf8';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  // Render Sling Aim Line + Forward Arrowhead
  if (isDragging) {
    const aimX = ship.x - (dragCurrentX - dragStartX);
    const aimY = ship.y - (dragCurrentY - dragStartY);

    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(aimX, aimY);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw solid arrowhead at the tip of the trajectory line
    const headLen = 10;
    ctx.beginPath();
    ctx.moveTo(aimX, aimY);
    ctx.lineTo(aimX - headLen * Math.cos(angle - Math.PI / 6), aimY - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(aimX - headLen * Math.cos(angle + Math.PI / 6), aimY - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = '#22c55e';
    ctx.fill();
  }
}
// Initial setup
resize();
initLevel();
requestAnimationFrame(gameLoop);
