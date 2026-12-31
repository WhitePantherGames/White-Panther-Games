const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score-val');
const ballsEl = document.getElementById('balls-val');
const bestEl = document.getElementById('best-val');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnDrop = document.getElementById('btn-drop');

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
        osc.frequency.setValueAtTime(400 + Math.random() * 200, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
    } else if (type === 'shoot') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
    } else if (type === 'score') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.5);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    }
}

// Logical resolution
const LOGICAL_WIDTH = 400;
const LOGICAL_HEIGHT = 650;
canvas.width = LOGICAL_WIDTH;
canvas.height = LOGICAL_HEIGHT;

let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let ballsRemaining = 10;
let highScore = localStorage.getItem('cp_highscore') || 0;
bestEl.textContent = highScore;

let dropperX = LOGICAL_WIDTH / 2;
const dropperSpeed = 5;

const keys = {};
let touchDir = 0;

// Plinko Board Setup
const pegs = [];
const rows = 8;
const startY = 120;
const spacingX = 40;
const spacingY = 45;

for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 8 : 7;
    const rowWidth = (cols - 1) * spacingX;
    const startX = (LOGICAL_WIDTH - rowWidth) / 2;
    for (let c = 0; c < cols; c++) {
        pegs.push({
            x: startX + c * spacingX,
            y: startY + r * spacingY,
            radius: 6,
            glow: 0
        });
    }
}

// Bins at the bottom
const bins = [
    { x: 20, width: 50, mult: 5, color: '#ec4899' },
    { x: 75, width: 50, mult: 2, color: '#38bdf8' },
    { x: 130, width: 60, mult: 1, color: '#22c55e' },
    { x: 195, width: 50, mult: 10, color: '#eab308' },
    { x: 250, width: 60, mult: 1, color: '#22c55e' },
    { x: 315, width: 50, mult: 2, color: '#38bdf8' },
    { x: 370, width: 50, mult: 5, color: '#ec4899' }
];
// Fix bin positioning to span LOGICAL_WIDTH
let currentX = 15;
const binWidths = [48, 48, 48, 52, 48, 48, 48];
const activeBins = binWidths.map((w, i) => {
    const b = {
        x: currentX,
        width: w,
        mult: [5, 2, 1, 10, 1, 2, 5][i],
        color: ['#ec4899', '#38bdf8', '#22c55e', '#eab308', '#22c55e', '#38bdf8', '#ec4899'][i]
    };
    currentX += w;
    return b;
});

let balls = [];

function resetGame() {
    score = 0;
    ballsRemaining = 10;
    balls = [];
    scoreEl.textContent = score;
    ballsEl.textContent = ballsRemaining;
    gameState = 'PLAYING';
    overlay.style.display = 'none';
}

function dropBall() {
    if (ballsRemaining <= 0 || gameState !== 'PLAYING') return;
    ballsRemaining--;
    ballsEl.textContent = ballsRemaining;
    balls.push({
        x: dropperX,
        y: 60,
        vx: (Math.random() - 0.5) * 2,
        vy: 2,
        radius: 8,
        color: '#38bdf8'
    });
    playSound('shoot');
}

// Input listeners
window.addEventListener('keydown', e => {
    initAudio();
    keys[e.code] = true;
    if ((e.code === 'Space' || e.code === 'ArrowDown') && gameState === 'PLAYING') {
        dropBall();
        e.preventDefault();
    }
});
window.addEventListener('keyup', e => {
    keys[e.code] = false;
});

canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    dropperX = (e.clientX - rect.left) * scaleX;
    dropperX = Math.max(30, Math.min(LOGICAL_WIDTH - 30, dropperX));
});

canvas.addEventListener('click', () => {
    initAudio();
    if (gameState === 'PLAYING') {
        dropBall();
    }
});

// Touch Controls
btnLeft.addEventListener('touchstart', e => { initAudio(); touchDir = -1; e.preventDefault(); });
btnLeft.addEventListener('touchend', e => { touchDir = 0; e.preventDefault(); });
btnRight.addEventListener('touchstart', e => { initAudio(); touchDir = 1; e.preventDefault(); });
btnRight.addEventListener('touchend', e => { touchDir = 0; e.preventDefault(); });
btnDrop.addEventListener('touchstart', e => {
    initAudio();
    if (gameState === 'PLAYING') dropBall();
    e.preventDefault();
});

startBtn.addEventListener('click', () => {
    initAudio();
    resetGame();
});

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

function update() {
    if (gameState !== 'PLAYING') return;

    // Move dropper
    if (keys['ArrowLeft'] || keys['KeyA']) dropperX -= dropperSpeed;
    if (keys['ArrowRight'] || keys['KeyD']) dropperX += dropperSpeed;
    if (touchDir !== 0) dropperX += touchDir * dropperSpeed;
    dropperX = Math.max(30, Math.min(LOGICAL_WIDTH - 30, dropperX));

    // Update pegs glow
    pegs.forEach(p => {
        if (p.glow > 0) p.glow -= 0.05;
    });

    // Update balls
    for (let i = balls.length - 1; i >= 0; i--) {
        let b = balls[i];
        b.vy += 0.2; // Gravity
        b.x += b.vx;
        b.y += b.vy;

        // Wall collisions
        if (b.x - b.radius < 0) {
            b.x = b.radius;
            b.vx *= -0.7;
            playSound('hit');
        } else if (b.x + b.radius > LOGICAL_WIDTH) {
            b.x = LOGICAL_WIDTH - b.radius;
            b.vx *= -0.7;
            playSound('hit');
        }

        // Peg collisions
        pegs.forEach(p => {
            let dx = b.x - p.x;
            let dy = b.y - p.y;
            let dist = Math.hypot(dx, dy);
            if (dist < b.radius + p.radius) {
                // Collision normal
                let nx = dx / dist;
                let ny = dy / dist;
                
                // Separate
                let overlap = (b.radius + p.radius) - dist;
                b.x += nx * overlap;
                b.y += ny * overlap;

                // Bounce velocity
                let dot = b.vx * nx + b.vy * ny;
                b.vx = (b.vx - 2 * dot * nx) * 0.75;
                b.vy = (b.vy - 2 * dot * ny) * 0.75;

                // Add slight randomness
                b.vx += (Math.random() - 0.5) * 1.5;

                p.glow = 1.0;
                playSound('hit');
            }
        });

        // Check bin collisions
        if (b.y >= LOGICAL_HEIGHT - 60) {
            activeBins.forEach(bin => {
                if (b.x >= bin.x && b.x <= bin.x + bin.width) {
                    let points = 100 * bin.mult;
                    score += points;
                    scoreEl.textContent = score;
                    playSound('score');
                }
            });
            balls.splice(i, 1);

            if (ballsRemaining === 0 && balls.length === 0) {
                gameState = 'GAMEOVER';
                if (score > highScore) {
                    highScore = score;
                    localStorage.setItem('cp_highscore', highScore);
                    bestEl.textContent = highScore;
                }
                overlayTitle.textContent = 'GAME OVER';
                overlayDesc.textContent = `Final Score: ${score}\nHigh Score: ${highScore}`;
                startBtn.textContent = 'PLAY AGAIN';
                overlay.style.display = 'flex';
                playSound('gameover');
            }
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Background grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < LOGICAL_WIDTH; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_HEIGHT);
        ctx.stroke();
    }
    for (let y = 0; y < LOGICAL_HEIGHT; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_WIDTH, y);
        ctx.stroke();
    }

    // Draw dropper
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(dropperX - 20, 40, 40, 10);
    ctx.fillStyle = '#fff';
    ctx.fillRect(dropperX - 3, 50, 6, 6);

    // Draw Pegs
    pegs.forEach(p => {
        ctx.save();
        if (p.glow > 0) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 12 * p.glow;
        }
        ctx.fillStyle = p.glow > 0 ? '#38bdf8' : '#64748b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // Draw Bins
    activeBins.forEach(bin => {
        ctx.fillStyle = bin.color;
        ctx.fillRect(bin.x, LOGICAL_HEIGHT - 50, bin.width, 50);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${bin.mult}x`, bin.x + bin.width / 2, LOGICAL_HEIGHT - 25);
    });

    // Draw Balls
    balls.forEach(b => {
        ctx.save();
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);