const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');
const p1WinsEl = document.getElementById('p1-wins');
const p2WinsEl = document.getElementById('p2-wins');

// Audio context setup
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
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'dash') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(400, now + 0.15);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'hit') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'score') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.setValueAtTime(450, now + 0.1);
            osc.frequency.setValueAtTime(600, now + 0.2);
            gain.gain.setValueAtTime(0.25, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(250, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.6);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
            osc.start(now);
            osc.stop(now + 0.6);
        }
    } catch (e) {
        // Ignore audio errors if context blocked
    }
}

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Game configuration & state
const arena = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 220
};

let gameState = 'START'; // START, PLAYING, ROUND_OVER, GAMEOVER
let p1Wins = 0;
let p2Wins = 0;
let roundTimer = 0;

const p1 = {
    x: arena.x - 100,
    y: arena.y,
    vx: 0,
    vy: 0,
    radius: 25,
    mass: 2,
    speed: 0.5,
    maxSpeed: 6,
    friction: 0.88,
    dashCooldown: 0,
    dashTimer: 0,
    color: '#38bdf8',
    scoreKey: 'p1'
};

const p2 = {
    x: arena.x + 100,
    y: arena.y,
    vx: 0,
    vy: 0,
    radius: 25,
    mass: 2,
    speed: 0.5,
    maxSpeed: 6,
    friction: 0.88,
    dashCooldown: 0,
    dashTimer: 0,
    color: '#ec4899',
    scoreKey: 'p2'
};

// Input tracking
const keys = {};
const touchInput = {
    1: { up: false, down: false, left: false, right: false, dash: false },
    2: { up: false, down: false, left: false, right: false, dash: false }
};

window.addEventListener('keydown', (e) => {
    initAudio();
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// Touch listeners for dpad buttons
document.querySelectorAll('.t-btn').forEach(btn => {
    const p = btn.getAttribute('data-p');
    const action = btn.getAttribute('data-action');

    const pressOn = (e) => {
        e.preventDefault();
        initAudio();
        touchInput[p][action] = true;
        btn.classList.add('active');
    };

    const pressOff = (e) => {
        e.preventDefault();
        touchInput[p][action] = false;
        btn.classList.remove('active');
    };

    btn.addEventListener('touchstart', pressOn, { passive: false });
    btn.addEventListener('touchend', pressOff, { passive: false });
    btn.addEventListener('mousedown', pressOn);
    btn.addEventListener('mouseup', pressOff);
    btn.addEventListener('mouseleave', pressOff);
});

function resetPositions() {
    p1.x = arena.x - 110;
    p1.y = arena.y;
    p1.vx = 0;
    p1.vy = 0;
    p1.dashCooldown = 0;
    p1.dashTimer = 0;

    p2.x = arena.x + 110;
    p2.y = arena.y;
    p2.vx = 0;
    p2.vy = 0;
    p2.dashCooldown = 0;
    p2.dashTimer = 0;
}

function startMatch() {
    initAudio();
    p1Wins = 0;
    p2Wins = 0;
    p1WinsEl.textContent = p1Wins;
    p2WinsEl.textContent = p2Wins;
    startRound();
}

function startRound() {
    resetPositions();
    gameState = 'PLAYING';
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
}

startBtn.addEventListener('click', startMatch);

function handleInput() {
    if (gameState !== 'PLAYING') return;

    // P1 Controls: WASD + Space
    let p1ax = 0, p1ay = 0;
    if (keys['KeyW'] || touchInput[1].up) p1ay -= p1.speed;
    if (keys['KeyS'] || touchInput[1].down) p1ay += p1.speed;
    if (keys['KeyA'] || touchInput[1].left) p1ax -= p1.speed;
    if (keys['KeyD'] || touchInput[1].right) p1ax += p1.speed;

    if ((keys['Space'] || touchInput[1].dash) && p1.dashCooldown === 0) {
        let len = Math.hypot(p1ax, p1ay);
        if (len === 0) p1ax = 1; // Default dash right if standing still
        else { p1ax /= len; p1ay /= len; }
        p1.vx += p1ax * 12;
        p1.vy += p1ay * 12;
        p1.dashCooldown = 60;
        p1.dashTimer = 15;
        playSound('dash');
        touchInput[1].dash = false;
    }

    p1.vx += p1ax;
    p1.vy += p1ay;

    // P2 Controls: Arrow Keys + Enter / Dash button
    let p2ax = 0, p2ay = 0;
    if (keys['ArrowUp'] || touchInput[2].up) p2ay -= p2.speed;
    if (keys['ArrowDown'] || touchInput[2].down) p2ay += p2.speed;
    if (keys['ArrowLeft'] || touchInput[2].left) p2ax -= p2.speed;
    if (keys['ArrowRight'] || touchInput[2].right) p2ax += p2.speed;

    if ((keys['Enter'] || touchInput[2].dash) && p2.dashCooldown === 0) {
        let len = Math.hypot(p2ax, p2ay);
        if (len === 0) p2ax = -1; // Default dash left if standing still
        else { p2ax /= len; p2ay /= len; }
        p2.vx += p2ax * 12;
        p2.vy += p2ay * 12;
        p2.dashCooldown = 60;
        p2.dashTimer = 15;
        playSound('dash');
        touchInput[2].dash = false;
    }

    p2.vx += p2ax;
    p2.vy += p2ay;
}

function updatePhysics() {
    if (gameState !== 'PLAYING') return;

    // Cooldowns
    if (p1.dashCooldown > 0) p1.dashCooldown--;
    if (p1.dashTimer > 0) p1.dashTimer--;
    if (p2.dashCooldown > 0) p2.dashCooldown--;
    if (p2.dashTimer > 0) p2.dashTimer--;

    // Friction and velocity clamp
    p1.vx *= p1.friction;
    p1.vy *= p1.friction;
    p2.vx *= p2.friction;
    p2.vy *= p2.friction;

    p1.x += p1.vx;
    p1.y += p1.vy;
    p2.x += p2.vx;
    p2.y += p2.vy;

    // Player-to-Player collision (Elastic circle collision)
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy);
    const minDist = p1.radius + p2.radius;

    if (dist < minDist) {
        playSound('hit');
        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;

        // Separate positions
        const totalMass = p1.mass + p2.mass;
        p1.x -= nx * overlap * (p2.mass / totalMass);
        p1.y -= ny * overlap * (p2.mass / totalMass);
        p2.x += nx * overlap * (p1.mass / totalMass);
        p2.y += ny * overlap * (p1.mass / totalMass);

        // Relative velocity
        const rvx = p2.vx - p1.vx;
        const rvy = p2.vy - p1.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
            const restitution = 0.8;
            const impulseScalar = -(1 + restitution) * velAlongNormal / (1/p1.mass + 1/p2.mass);
            
            p1.vx -= (impulseScalar / p1.mass) * nx;
            p1.vy -= (impulseScalar / p1.mass) * ny;
            p2.vx += (impulseScalar / p2.mass) * nx;
            p2.vy += (impulseScalar / p2.mass) * ny;
        }
    }

    // Check ring boundaries
    const p1DistFromCenter = Math.hypot(p1.x - arena.x, p1.y - arena.y);
    const p2DistFromCenter = Math.hypot(p2.x - arena.x, p2.y - arena.y);

    let p1Out = p1DistFromCenter > arena.radius;
    let p2Out = p2DistFromCenter > arena.radius;

    if (p1Out || p2Out) {
        gameState = 'ROUND_OVER';
        playSound('score');
        
        if (p1Out && p2Out) {
            // Double out, tie round
        } else if (p1Out) {
            p2Wins++;
            p2WinsEl.textContent = p2Wins;
        } else if (p2Out) {
            p1Wins++;
            p1WinsEl.textContent = p1Wins;
        }

        setTimeout(() => {
            if (p1Wins >= 3 || p2Wins >= 3) {
                gameState = 'GAMEOVER';
                playSound('gameover');
                overlayTitle.textContent = p1Wins >= 3 ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!";
                overlayDesc.textContent = `Final Score: P1 [${p1Wins}] - P2 [${p2Wins}]`;
                startBtn.textContent = "PLAY AGAIN";
                overlay.style.opacity = '1';
                overlay.style.pointerEvents = 'auto';
            } else {
                startRound();
            }
        }, 1200);
    }
}

function drawScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background grid effect
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Draw Arena Ring
    ctx.save();
    ctx.shadowBlur = 25;
    ctx.shadowColor = '#38bdf8';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(arena.x, arena.y, arena.radius, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ec4899';
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(arena.x, arena.y, arena.radius - 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Draw Player 1
    drawPlayer(p1);

    // Draw Player 2
    drawPlayer(p2);
}

function drawPlayer(p) {
    ctx.save();
    ctx.shadowBlur = p.dashTimer > 0 ? 30 : 15;
    ctx.shadowColor = p.color;
    
    // Outer body
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner core
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Dash indicator ring
    if (p.dashCooldown === 0) {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
}

function gameLoop() {
    handleInput();
    updatePhysics();
    drawScene();
    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
