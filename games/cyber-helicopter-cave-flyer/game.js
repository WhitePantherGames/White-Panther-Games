const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const currentScoreEl = document.getElementById('current-score');
const bestScoreEl = document.getElementById('best-score');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const flyBtn = document.getElementById('fly-btn');

// Handle High DPI displays
function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Game States
const STATE_START = 0;
const STATE_PLAYING = 1;
const STATE_GAMEOVER = 2;
let gameState = STATE_START;

let score = 0;
let bestScore = localStorage.getItem('cyber_copter_best') || 0;
bestScoreEl.textContent = bestScore;

// Audio Setup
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
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'propeller') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.05);
  } else if (type === 'score') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.setValueAtTime(880, now + 0.08); // A5
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'hit') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.3);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Helicopter Entity
const copter = {
  x: 100,
  y: 200,
  radius: 14,
  vy: 0,
  gravity: 0.2,
  lift: -5.2,
  maxVel: 6.5,
  rotorAngle: 0,
  hoverGrace: 0
};

// Cave Obstacles
let cave = [];
const segmentWidth = 30;
let caveSpeed = 3.5;
let topHeight = 80;
let bottomHeight = 80;
let distanceTraveled = 0;

function resetGame() {
  resizeCanvas();
  copter.x = 100;
  copter.y = canvas.clientHeight / 2;
  copter.vy = 0;
  copter.hoverGrace = 50;
  score = 0;
  distanceTraveled = 0;
  caveSpeed = 3.0;
  const wallStart = Math.max(24, Math.round(canvas.clientHeight * 0.14));
  topHeight = wallStart;
  bottomHeight = wallStart;
  currentScoreEl.textContent = score;
  
  cave = [];
  const totalSegments = Math.ceil(canvas.clientWidth / segmentWidth) + 5;
  let currentTop = topHeight;
  let currentBottom = bottomHeight;
  
  for (let i = 0; i < totalSegments; i++) {
    cave.push({
      x: i * segmentWidth,
      top: currentTop,
      bottom: currentBottom
    });
  }
}

// Input handling
let isHolding = false;

function handleInputStart(e) {
  e.preventDefault();
  initAudio();
  isHolding = true;
  if (gameState === STATE_START || gameState === STATE_GAMEOVER) {
    startGame();
  }
}

function handleInputEnd(e) {
  e.preventDefault();
  isHolding = false;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    handleInputStart(e);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    handleInputEnd(e);
  }
});

flyBtn.addEventListener('pointerdown', handleInputStart);
flyBtn.addEventListener('pointerup', handleInputEnd);
flyBtn.addEventListener('pointerleave', handleInputEnd);

canvas.addEventListener('pointerdown', handleInputStart);
window.addEventListener('pointerup', handleInputEnd);

startBtn.addEventListener('click', () => {
  initAudio();
  startGame();
});

function startGame() {
  resetGame();
  gameState = STATE_PLAYING;
  overlay.style.display = 'none';
}

function gameOver() {
  gameState = STATE_GAMEOVER;
  playSound('hit');
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('cyber_copter_best', bestScore);
    bestScoreEl.textContent = bestScore;
  }
  overlayTitle.textContent = 'MISSION FAILED';
  overlayDesc.textContent = `Score: ${score} | Best: ${bestScore}`;
  startBtn.textContent = 'FLY AGAIN';
  overlay.style.display = 'flex';
}

// Main Loop
let lastTime = 0;
function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;

  update();
  render();

  requestAnimationFrame(gameLoop);
}

function update() {
  if (gameState !== STATE_PLAYING) return;

  // Physics
    if (isHolding) {
    copter.hoverGrace = 0;
    copter.vy += copter.lift * 0.16;
    playSound('propeller');
  }
  if (copter.hoverGrace > 0) {
    copter.hoverGrace--;
    copter.vy = Math.sin(copter.hoverGrace * 0.2) * 0.4;
  } else {
    copter.vy += copter.gravity;
  }
  if (copter.vy > copter.maxVel) copter.vy = copter.maxVel;
  if (copter.vy < -copter.maxVel) copter.vy = -copter.maxVel;
  
  copter.y += copter.vy;
  copter.rotorAngle += 0.8;

  // Cave progression
  caveSpeed = 3.5 + Math.floor(score / 10) * 0.3;
  distanceTraveled += caveSpeed;

  for (let i = 0; i < cave.length; i++) {
    cave[i].x -= caveSpeed;
  }

  // Recycle & generate cave segments
    // Recycle & generate cave segments
  if (cave[0].x + segmentWidth < 0) {
    cave.shift();
    score += 1;
    currentScoreEl.textContent = score;
    if (score % 10 === 0) playSound('score');

    const lastSegment = cave[cave.length - 1];
    const clientH = canvas.clientHeight;
    const minWall = Math.max(20, Math.round(clientH * 0.08));
  // Keep 68% wide open until score 25 (~8-10 seconds), then narrow gradually
    const effectiveScore = Math.max(0, score - 25);
    const gapRatio = Math.max(0.48, 0.68 - effectiveScore * 0.0012);
    const tunnelGap = Math.max(195, Math.round(clientH * gapRatio));

       // Gentle waves during the first 25 points, normal waves after
    const waveSize = score < 25 ? 16 : 28;
    const heightChange = (Math.random() - 0.5) * waveSize;
    
    let newTop = lastSegment.top + heightChange;
    const maxTop = clientH - tunnelGap - minWall;

    if (newTop < minWall) newTop = minWall;
    if (newTop > maxTop) newTop = maxTop;

    const newBottomH = Math.max(minWall, clientH - newTop - tunnelGap);

    cave.push({
      x: lastSegment.x + segmentWidth,
      top: newTop,
      bottom: newBottomH
    });
  }

  // Collision Detection
  const clientH = canvas.clientHeight;
  if (copter.y - copter.radius <= 0 || copter.y + copter.radius >= clientH) {
    gameOver();
    return;
  }

  // Check cave wall collision
  for (let i = 0; i < cave.length; i++) {
    const seg = cave[i];
    if (copter.x + copter.radius > seg.x && copter.x - copter.radius < seg.x + segmentWidth) {
      const topLimit = seg.top;
      const bottomLimit = clientH - seg.bottom;
      if (copter.y - copter.radius < topLimit || copter.y + copter.radius > bottomLimit) {
        gameOver();
        return;
      }
    }
  }
}

function render() {
  const clientW = canvas.clientWidth;
  const clientH = canvas.clientHeight;

  ctx.clearRect(0, 0, clientW, clientH);

  // Render Background Grid
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  const gridSize = 40;
  const gridOffset = (distanceTraveled * 0.5) % gridSize;
  ctx.beginPath();
  for (let x = -gridOffset; x < clientW; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, clientH);
  }
  for (let y = 0; y < clientH; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(clientW, y);
  }
  ctx.stroke();

  // Render Neon Cave
  if (cave.length > 0) {
    // Top Wall
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    
    ctx.beginPath();
    ctx.moveTo(cave[0].x, 0);
    for (let i = 0; i < cave.length; i++) {
      ctx.lineTo(cave[i].x, cave[i].top);
    }
    ctx.lineTo(clientW, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cave[0].x, cave[0].top);
    for (let i = 1; i < cave.length; i++) {
      ctx.lineTo(cave[i].x, cave[i].top);
    }
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.stroke();

    // Bottom Wall
    ctx.beginPath();
    ctx.moveTo(cave[0].x, clientH);
    for (let i = 0; i < cave.length; i++) {
      ctx.lineTo(cave[i].x, clientH - cave[i].bottom);
    }
    ctx.lineTo(clientW, clientH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cave[0].x, clientH - cave[0].bottom);
    for (let i = 1; i < cave.length; i++) {
      ctx.lineTo(cave[i].x, clientH - cave[i].bottom);
    }
    ctx.shadowColor = '#22c55e';
    ctx.strokeStyle = '#22c55e';
    ctx.stroke();
    ctx.shadowBlur = 0; // Reset
  }

  // Render Helicopter
  ctx.save();
  ctx.translate(copter.x, copter.y);

  // Body
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cockpit window
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(8, -2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-26, -5);
  ctx.stroke();

  // Tail Rotor
  ctx.lineWidth = 2;
  ctx.beginPath();
  const tailRotY = Math.sin(copter.rotorAngle * 2) * 6;
  ctx.moveTo(-26, -8);
  ctx.lineTo(-26, -2);
  ctx.stroke();

  // Main Rotor Blade
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const bladeWidth = Math.cos(copter.rotorAngle) * 22;
  ctx.moveTo(-bladeWidth, -12);
  ctx.lineTo(bladeWidth, -12);
  ctx.stroke();

  ctx.restore();
}

requestAnimationFrame(gameLoop);
