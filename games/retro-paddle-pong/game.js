const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');
const pScoreEl = document.getElementById('p-score');
const cScoreEl = document.getElementById('c-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySub = document.getElementById('overlay-sub');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

const btnUp = document.getElementById('btn-up');
const btnDown = document.getElementById('btn-down');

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
    osc.type = 'square';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.08);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (type === 'score') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.setValueAtTime(250, now + 0.1);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'gameover') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(100, now + 0.4);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

muteBtn.addEventListener('click', () => {
  initAudio();
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

const paddleWidth = 14;
const paddleHeight = 90;
const ballRadius = 8;

const player = {
  x: 20,
  y: canvas.height / 2 - paddleHeight / 2,
  width: paddleWidth,
  height: paddleHeight,
  dy: 0,
  speed: 7,
  score: 0
};

const cpu = {
  x: canvas.width - 34,
  y: canvas.height / 2 - paddleHeight / 2,
  width: paddleWidth,
  height: paddleHeight,
  speed: 4.5,
  score: 0
};

const ball = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  radius: ballRadius,
  speed: 6,
  dx: 6,
  dy: 3
};

let gameRunning = false;
let upPressed = false;
let downPressed = false;

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === ' ') e.preventDefault();
  initAudio();
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') upPressed = true;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') downPressed = true;
});


window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') upPressed = false;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') downPressed = false;
});

function handleTouch(isDown, isUpDirection) {
  initAudio();
  if (isUpDirection) {
    upPressed = isDown;
  } else {
    downPressed = isDown;
  }
}

btnUp.addEventListener('touchstart', (e) => { e.preventDefault(); handleTouch(true, true); });
btnUp.addEventListener('touchend', (e) => { e.preventDefault(); handleTouch(false, true); });
btnDown.addEventListener('touchstart', (e) => { e.preventDefault(); handleTouch(false, false); });
btnDown.addEventListener('touchend', (e) => { e.preventDefault(); handleTouch(false, false); });

btnUp.addEventListener('mousedown', () => handleTouch(true, true));
btnUp.addEventListener('mouseup', () => handleTouch(false, true));
btnDown.addEventListener('mousedown', () => handleTouch(false, false));
btnDown.addEventListener('mouseup', () => handleTouch(false, false));

function resetBall(winner) {
  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  ball.speed = 6;
  ball.dx = (winner === 'player' ? 1 : -1) * ball.speed;
  ball.dy = (Math.random() * 4 - 2);
}

function update() {
  if (!gameRunning) return;

  if (upPressed) {
    player.y -= player.speed;
  } else if (downPressed) {
    player.y += player.speed;
  }

  if (player.y < 0) player.y = 0;
  if (player.y + player.height > canvas.height) player.y = canvas.height - player.height;

  const cpuTarget = ball.y - cpu.height / 2;
  cpu.y += (cpuTarget - cpu.y) * 0.1;
  if (cpu.y < 0) cpu.y = 0;
  if (cpu.y + cpu.height > canvas.height) cpu.y = canvas.height - cpu.height;

  ball.x += ball.dx;
  ball.y += ball.dy;

  if (ball.y - ball.radius < 0 || ball.y + ball.radius > canvas.height) {
    ball.dy *= -1;
    playSound('hit');
  }

  let activePaddle = ball.x < canvas.width / 2 ? player : cpu;

  if (
    ball.x - ball.radius < activePaddle.x + activePaddle.width &&
    ball.x + ball.radius > activePaddle.x &&
    ball.y > activePaddle.y &&
    ball.y < activePaddle.y + activePaddle.height
  ) {
    playSound('hit');
    let collidePoint = ball.y - (activePaddle.y + activePaddle.height / 2);
    collidePoint = collidePoint / (activePaddle.height / 2);

    let angleRad = (Math.PI / 4) * collidePoint;
    let direction = ball.x < canvas.width / 2 ? 1 : -1;

    ball.speed += 0.3;
    ball.dx = direction * ball.speed * Math.cos(angleRad);
    ball.dy = ball.speed * Math.sin(angleRad);
  }

  if (ball.x - ball.radius < 0) {
    cpu.score++;
    cScoreEl.textContent = cpu.score;
    playSound('score');
    checkGameOver();
  } else if (ball.x + ball.radius > canvas.width) {
    player.score++;
    pScoreEl.textContent = player.score;
    playSound('score');
    checkGameOver();
  }
}

function checkGameOver() {
  if (player.score >= 5 || cpu.score >= 5) {
    gameRunning = false;
    playSound('gameover');
    overlayTitle.textContent = player.score >= 5 ? 'YOU WIN!' : 'CPU WINS!';
    overlaySub.textContent = `Final Score: ${player.score} - ${cpu.score}`;
    startBtn.textContent = 'PLAY AGAIN';
    overlay.style.display = 'flex';
  } else {
    resetBall(player.score > cpu.score ? 'player' : 'cpu');
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 15]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#22c55e';
  ctx.shadowColor = '#22c55e';
  ctx.shadowBlur = 10;
  ctx.fillRect(player.x, player.y, player.width, player.height);

  ctx.fillStyle = '#ef4444';
  ctx.shadowColor = '#ef4444';
  ctx.fillRect(cpu.x, cpu.y, cpu.width, cpu.height);

  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

startBtn.addEventListener('click', () => {
  initAudio();
  player.score = 0;
  cpu.score = 0;
  pScoreEl.textContent = '0';
  cScoreEl.textContent = '0';
  overlay.style.display = 'none';
  resetBall('player');
  gameRunning = true;
});

requestAnimationFrame(gameLoop);
