const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const playerSpan = document.getElementById('player-score');
const aiSpan = document.getElementById('ai-score');
const bestSpan = document.getElementById('best-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

const touchUp = document.getElementById('touch-up');
const touchDown = document.getElementById('touch-down');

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
  
  if (type === 'hit') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (type === 'score') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.2);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'gameover') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(100, now + 0.4);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

const WIDTH = 800;
const HEIGHT = 500;

const paddleWidth = 14;
const paddleHeight = 90;

const player = {
  x: 30,
  y: HEIGHT / 2 - paddleHeight / 2,
  vy: 0,
  score: 0
};

const ai = {
  x: WIDTH - 30 - paddleWidth,
  y: HEIGHT / 2 - paddleHeight / 2,
  score: 0
};

const ball = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  vx: 0,
  vy: 0,
  radius: 8,
  speed: 6
};

let gameState = 'START'; // START, PLAYING, GAMEOVER
let bestScore = parseInt(localStorage.getItem('cyber_tt_best') || '0', 10);
bestSpan.textContent = bestScore;

let keys = {};
let upPressed = false;
let downPressed = false;

window.addEventListener('keydown', (e) => {
  initAudio();
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

canvas.addEventListener('mousemove', (e) => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const scaleY = canvas.height / rect.height;
  const rootY = (e.clientY - rect.top) * scaleY;
  player.y = rootY - paddleHeight / 2;
});

canvas.addEventListener('touchmove', (e) => {
  initAudio();
  if (e.touches.length > 0) {
    const rect = canvas.getBoundingClientRect();
    const scaleY = canvas.height / rect.height;
    const rootY = (e.touches[0].clientY - rect.top) * scaleY;
    player.y = rootY - paddleHeight / 2;
  }
  e.preventDefault();
}, { passive: false });

function setupTouchBtn(btn, isUp) {
  const press = (e) => {
    initAudio();
    if (isUp) upPressed = true;
    else downPressed = true;
    e.preventDefault();
  };
  const release = (e) => {
    if (isUp) upPressed = false;
    else downPressed = false;
    e.preventDefault();
  };
  btn.addEventListener('touchstart', press);
  btn.addEventListener('touchend', release);
  btn.addEventListener('mousedown', press);
  btn.addEventListener('mouseup', release);
}

setupTouchBtn(touchUp, true);
setupTouchBtn(touchDown, false);

function resetBall(servingPlayer) {
  ball.x = WIDTH / 2;
  ball.y = HEIGHT / 2;
  const angle = (Math.random() * 0.6 - 0.3) * Math.PI;
  const dir = servingPlayer === 'player' ? 1 : -1;
  ball.vx = dir * ball.speed * Math.cos(angle);
  ball.vy = ball.speed * Math.sin(angle);
}

function startGame() {
  initAudio();
  player.score = 0;
  ai.score = 0;
  playerSpan.textContent = '0';
  aiSpan.textContent = '0';
  overlay.classList.add('hidden');
  gameState = 'PLAYING';
  resetBall('player');
}

startBtn.addEventListener('click', startGame);

function update() {
  if (gameState !== 'PLAYING') return;

  // Keyboard & Touch movement
  const speed = 7;
  if (keys['ArrowUp'] || keys['KeyW'] || upPressed) {
    player.y -= speed;
  }
  if (keys['ArrowDown'] || keys['KeyS'] || downPressed) {
    player.y += speed;
  }

  // Boundaries player
  if (player.y < 0) player.y = 0;
  if (player.y > HEIGHT - paddleHeight) player.y = HEIGHT - paddleHeight;

  // AI movement
  const aiSpeed = 4.5;
  const targetY = ball.y - paddleHeight / 2;
  if (ai.y < targetY - 5) {
    ai.y += aiSpeed;
  } else if (ai.y > targetY + 5) {
    ai.y -= aiSpeed;
  }
  if (ai.y < 0) ai.y = 0;
  if (ai.y > HEIGHT - paddleHeight) ai.y = HEIGHT - paddleHeight;

  // Ball movement
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Top / Bottom wall collision
  if (ball.y - ball.radius < 0) {
    ball.y = ball.radius;
    ball.vy *= -1;
    playSound('hit');
  } else if (ball.y + ball.radius > HEIGHT) {
    ball.y = HEIGHT - ball.radius;
    ball.vy *= -1;
    playSound('hit');
  }

  // Paddle collision - Player
  if (
    ball.x - ball.radius < player.x + paddleWidth &&
    ball.x + ball.radius > player.x &&
    ball.y >= player.y &&
    ball.y <= player.y + paddleHeight
  ) {
    ball.x = player.x + paddleWidth + ball.radius;
    const hitOffset = (ball.y - (player.y + paddleHeight / 2)) / (paddleHeight / 2);
    const angle = hitOffset * (Math.PI / 3);
    const currentSpeed = Math.hypot(ball.vx, ball.vy) * 1.05;
    ball.speed = Math.min(currentSpeed, 14);
    ball.vx = ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
    playSound('hit');
  }

  // Paddle collision - AI
  if (
    ball.x + ball.radius > ai.x &&
    ball.x - ball.radius < ai.x + paddleWidth &&
    ball.y >= ai.y &&
    ball.y <= ai.y + paddleHeight
  ) {
    ball.x = ai.x - ball.radius;
    const hitOffset = (ball.y - (ai.y + paddleHeight / 2)) / (paddleHeight / 2);
    const angle = hitOffset * (Math.PI / 3);
    const currentSpeed = Math.hypot(ball.vx, ball.vy) * 1.05;
    ball.speed = Math.min(currentSpeed, 14);
    ball.vx = -ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
    playSound('hit');
  }

  // Scoring
  if (ball.x < 0) {
    ai.score++;
    aiSpan.textContent = ai.score;
    playSound('score');
    if (ai.score >= 5) {
      endGame('AI WINS');
    } else {
      ball.speed = 6;
      resetBall('ai');
    }
  } else if (ball.x > WIDTH) {
    player.score++;
    playerSpan.textContent = player.score;
    playSound('score');
    if (player.score > bestScore) {
      bestScore = player.score;
      bestSpan.textContent = bestScore;
      localStorage.setItem('cyber_tt_best', bestScore);
    }
    if (player.score >= 5) {
      endGame('YOU WIN!');
    } else {
      ball.speed = 6;
      resetBall('player');
    }
  }
}

function endGame(titleText) {
  gameState = 'GAMEOVER';
  playSound('gameover');
  overlayTitle.textContent = titleText;
  overlayDesc.textContent = `Final Score - Player: ${player.score} | AI: ${ai.score}`;
  startBtn.textContent = 'PLAY AGAIN';
  overlay.classList.remove('hidden');
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // Table background grid / net
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x < WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y < HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  // Center Net
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(WIDTH / 2, 0);
  ctx.lineTo(WIDTH / 2, HEIGHT);
  ctx.stroke();
  ctx.setLineDash([]);

  // Player Paddle
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 15;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(player.x, player.y, paddleWidth, paddleHeight);

  // AI Paddle
  ctx.shadowColor = '#ec4899';
  ctx.shadowBlur = 15;
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(ai.x, ai.y, paddleWidth, paddleHeight);

  // Ball
  ctx.shadowColor = '#22c55e';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();

  // Reset shadow for performance
  ctx.shadowBlur = 0;
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
