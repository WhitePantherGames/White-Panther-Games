const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

const GRID_SIZE = 10;
const COLS = canvas.width / GRID_SIZE;
const ROWS = canvas.height / GRID_SIZE;

let audioCtx = null;
let isMuted = false;
let gameRunning = false;
let score = 0;
let highScore = localStorage.getItem('tron_highscore') || 0;
bestEl.textContent = highScore;

let player = {};
let ai = {};
let trails = [];
let particles = [];
let gameTimer = 0;

// Sound Synthesizer via Web Audio API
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
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'start') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.3);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'turn') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.08);
            osc.start(now);
            osc.stop(now + 0.08);
        } else if (type === 'score') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(880, now + 0.08);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'hit') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.linearRampToValueAtTime(30, now + 0.4);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        }
    } catch (e) {
        console.error(e);
    }
}

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

function resetGame() {
    initAudio();
    score = 0;
    scoreEl.textContent = score;
    gameTimer = 0;
    trails = [];
    particles = [];

    player = {
        x: 20,
        y: 30,
        dx: 1,
        dy: 0,
        nextDx: 1,
        nextDy: 0,
        color: '#38bdf8',
        trail: [],
        alive: true
    };

    ai = {
        x: 60,
        y: 30,
        dx: -1,
        dy: 0,
        color: '#ec4899',
        trail: [],
        alive: true,
        timer: 0
    };

    gameRunning = true;
    overlay.classList.add('hidden');
    playSound('start');
}

startBtn.addEventListener('click', resetGame);

// Controls
window.addEventListener('keydown', e => {
    if (!gameRunning) return;
    let handled = false;
    if ((e.key === 'ArrowUp' || e.key === 'w') && player.dy === 0) {
        player.nextDx = 0; player.nextDy = -1; handled = true;
    } else if ((e.key === 'ArrowDown' || e.key === 's') && player.dy === 0) {
        player.nextDx = 0; player.nextDy = 1; handled = true;
    } else if ((e.key === 'ArrowLeft' || e.key === 'a') && player.dx === 0) {
        player.nextDx = -1; player.nextDy = 0; handled = true;
    } else if ((e.key === 'ArrowRight' || e.key === 'd') && player.dx === 0) {
        player.nextDx = 1; player.nextDy = 0; handled = true;
    }
    if (handled) {
        playSound('turn');
        e.preventDefault();
    }
});

// Touch setup
document.getElementById('btn-up').addEventListener('click', () => {
    if (gameRunning && player.dy === 0) { player.nextDx = 0; player.nextDy = -1; playSound('turn'); }
});
document.getElementById('btn-down').addEventListener('click', () => {
    if (gameRunning && player.dy === 0) { player.nextDx = 0; player.nextDy = 1; playSound('turn'); }
});
document.getElementById('btn-left').addEventListener('click', () => {
    if (gameRunning && player.dx === 0) { player.nextDx = -1; player.nextDy = 0; playSound('turn'); }
});
document.getElementById('btn-right').addEventListener('click', () => {
    if (gameRunning && player.dx === 0) { player.nextDx = 1; player.nextDy = 0; playSound('turn'); }
});

function createExplosion(x, y, color) {
    for (let i = 0; i < 40; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        particles.push({
            x: x * GRID_SIZE + GRID_SIZE / 2,
            y: y * GRID_SIZE + GRID_SIZE / 2,
            dx: Math.cos(angle) * speed,
            dy: Math.sin(angle) * speed,
            color: color,
            life: 1,
            decay: Math.random() * 0.03 + 0.02
        });
    }
}

function updateAI() {
    ai.timer++;
    // Simple smart AI: look ahead, if about to crash, turn randomly
    const nextX = ai.x + ai.dx;
    const nextY = ai.y + ai.dy;

    const isColliding = (nx, ny) => {
        if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return true;
        if (trails[nx] && trails[nx][ny]) return true;
        return false;
    };

    if (isColliding(nextX, nextY) || ai.timer > 30) {
        ai.timer = 0;
        const dirs = [
            {dx: 0, dy: -1},
            {dx: 0, dy: 1},
            {dx: -1, dy: 0},
            {dx: 1, dy: 0}
        ];
        // Filter out immediate death moves
        const validDirs = dirs.filter(d => !(d.dx === -ai.dx && d.dy === -ai.dy) && !isColliding(ai.x + d.dx, ai.y + d.dy));
        if (validDirs.length > 0) {
            const chosen = validDirs[Math.floor(Math.random() * validDirs.length)];
            ai.dx = chosen.dx;
            ai.dy = chosen.dy;
        } else {
            // Fallback
            const safeDirs = dirs.filter(d => !(d.dx === -ai.dx && d.dy === -ai.dy));
            if (safeDirs.length > 0) {
                const chosen = safeDirs[Math.floor(Math.random() * safeDirs.length)];
                ai.dx = chosen.dx;
                ai.dy = chosen.dy;
            }
        }
    }
}

let frameCount = 0;
function gameLoop() {
    frameCount++;
    // Game tick runs every 6 frames (~10fps grid movement for retro arcade feel, while canvas renders at 60fps)
    if (gameRunning && frameCount % 6 === 0) {
        gameTimer++;
        score = gameTimer;
        scoreEl.textContent = score;
        if (score % 10 === 0) playSound('score');

        // Update player direction
        player.dx = player.nextDx;
        player.dy = player.nextDy;

        // Move player
        if (!trails[player.x]) trails[player.x] = [];
        trails[player.x][player.y] = player.color;
        player.trail.push({x: player.x, y: player.y});
        player.x += player.dx;
        player.y += player.dy;

        // Move AI
        updateAI();
        if (!trails[ai.x]) trails[ai.x] = [];
        trails[ai.x][ai.y] = ai.color;
        ai.trail.push({x: ai.x, y: ai.y});
        ai.x += ai.dx;
        ai.y += ai.dy;

        // Collision Checks
        let playerDead = false;
        let aiDead = false;

        if (player.x < 0 || player.x >= COLS || player.y < 0 || player.y >= ROWS) playerDead = true;
        if (ai.x < 0 || ai.x >= COLS || ai.y < 0 || ai.y >= ROWS) aiDead = true;

        if (trails[player.x] && trails[player.x][player.y]) playerDead = true;
        if (trails[ai.x] && trails[ai.x][ai.y]) aiDead = true;

        if (player.x === ai.x && player.y === ai.y) {
            playerDead = true;
            aiDead = true;
        }

        if (playerDead || aiDead) {
            gameRunning = false;
            playSound('hit');
            if (playerDead) createExplosion(player.x - player.dx, player.y - player.dy, player.color);
            if (aiDead) createExplosion(ai.x - ai.dx, ai.y - ai.dy, ai.color);

            if (score > highScore) {
                highScore = score;
                localStorage.setItem('tron_highscore', highScore);
                bestEl.textContent = highScore;
            }

            setTimeout(() => {
                overlayTitle.textContent = playerDead ? 'CRASHED!' : 'VICTORY!';
                overlayDesc.textContent = `Final Score: ${score}`;
                startBtn.textContent = 'PLAY AGAIN';
                overlay.classList.remove('hidden');
            }, 800);
        }
    }

    // Render Phase (Smooth 60fps)
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid background lines
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += GRID_SIZE) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += GRID_SIZE) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Draw Trails
    for (let x = 0; x < COLS; x++) {
        if (!trails[x]) continue;
        for (let y = 0; y < ROWS; y++) {
            if (trails[x][y]) {
                ctx.fillStyle = trails[x][y];
                ctx.shadowColor = trails[x][y];
                ctx.shadowBlur = 8;
                ctx.fillRect(x * GRID_SIZE + 1, y * GRID_SIZE + 1, GRID_SIZE - 2, GRID_SIZE - 2);
            }
        }
    }
    ctx.shadowBlur = 0;

    // Draw Player Head
    if (player.x !== undefined) {
        ctx.fillStyle = player.color;
        ctx.shadowColor = player.color;
        ctx.shadowBlur = 12;
        ctx.fillRect(player.x * GRID_SIZE, player.y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
    }

    // Draw AI Head
    if (ai.x !== undefined) {
        ctx.fillStyle = ai.color;
        ctx.shadowColor = ai.color;
        ctx.shadowBlur = 12;
        ctx.fillRect(ai.x * GRID_SIZE, ai.y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
    }
    ctx.shadowBlur = 0;

    // Draw Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.dx;
        p.y += p.dy;
        p.life -= p.decay;
        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.fillRect(p.x, p.y, 4, 4);
        ctx.globalAlpha = 1.0;
    }

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
