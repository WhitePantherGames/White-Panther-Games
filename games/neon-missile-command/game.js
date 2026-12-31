const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score-display');
const bestDisplay = document.getElementById('best-display');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

let width = 800;
let height = 600;

function resizeCanvas() {
    const container = canvas.parentElement;
    width = container.clientWidth;
    height = container.clientHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let audioCtx = null;
let isMuted = false;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } else if (audioCtx.state === 'suspended') {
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

        if (type === 'shoot') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'explosion') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.linearRampToValueAtTime(30, now + 0.4);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        } else if (type === 'hit') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(80, now);
            osc.frequency.linearRampToValueAtTime(20, now + 0.5);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(50, now + 0.8);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.8);
            osc.start(now);
            osc.stop(now + 0.8);
        }
    } catch (e) {
        console.error(e);
    }
}

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

let gameState = 'START';
let score = 0;
let highScore = parseInt(localStorage.getItem('neon_missile_best') || '0', 10);
bestDisplay.textContent = `BEST: ${highScore}`;

let batteries = [];
let cities = [];
let missiles = [];
let interceptors = [];
let explosions = [];
let wave = 1;
let spawnTimer = 0;
let spawnInterval = 120;
let missilesInWave = 10;
let missilesSpawned = 0;

function initGame() {
    score = 0;
    wave = 1;
    scoreDisplay.textContent = `SCORE: ${score}`;
    missiles = [];
    interceptors = [];
    explosions = [];
    initBasesAndCities();
    startNewWave();
}

function initBasesAndCities() {
    batteries = [
        { x: width * 0.15, y: height - 30, active: true },
        { x: width * 0.50, y: height - 30, active: true },
        { x: width * 0.85, y: height - 30, active: true }
    ];

    const cityWidth = 40;
    const gap = (width - (cityWidth * 6)) / 7;
    cities = [];
    let currentX = gap;
    for (let i = 0; i < 6; i++) {
        // Skip slots where batteries are close
        if (Math.abs(currentX + cityWidth/2 - batteries[0].x) > 55 &&
            Math.abs(currentX + cityWidth/2 - batteries[1].x) > 55 &&
            Math.abs(currentX + cityWidth/2 - batteries[2].x) > 55) {
            cities.push({ x: currentX, y: height - 20, width: cityWidth, height: 15, active: true });
        }
        currentX += cityWidth + gap;
    }
}

function startNewWave() {
    missilesSpawned = 0;
    missilesInWave = 8 + wave * 4;
    spawnInterval = Math.max(30, 120 - wave * 10);
    spawnTimer = 0;
}

function spawnMissile() {
    if (missilesSpawned >= missilesInWave) return;
    missilesSpawned++;

    const startX = Math.random() * width;
    const startY = 0;

    // Pick a target: active city or active battery
    let targets = cities.filter(c => c.active).concat(batteries.filter(b => b.active));
    if (targets.length === 0) return;
    let target = targets[Math.floor(Math.random() * targets.length)];
    
    const targetX = target.x + (target.width ? target.width / 2 : 0);
    const targetY = target.y;

    const speed = 1.2 + wave * 0.3;
    const angle = Math.atan2(targetY - startY, targetX - startX);

    missiles.push({
        x: startX,
        y: startY,
        targetX: targetX,
        targetY: targetY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        trail: []
    });
}

function fireInterceptor(tx, ty) {
    if (gameState !== 'PLAYING') return;

    // Find closest active battery
    let bestBattery = null;
    let minDist = Infinity;

    for (let b of batteries) {
        if (b.active) {
            let dist = Math.hypot(b.x - tx, b.y - ty);
            if (dist < minDist) {
                minDist = dist;
                bestBattery = b;
            }
        }
    }

    if (!bestBattery) return;

    playSound('shoot');
    const speed = 7;
    const angle = Math.atan2(ty - bestBattery.y, tx - bestBattery.x);

    interceptors.push({
        x: bestBattery.x,
        y: bestBattery.y,
        targetX: tx,
        targetY: ty,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed
    });
}

// Input handling
function handlePointer(e) {
    initAudio();
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    fireInterceptor(x, y);
}

canvas.addEventListener('click', handlePointer);
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handlePointer(e);
}, { passive: false });

startBtn.addEventListener('click', () => {
    initAudio();
    overlay.style.opacity = '0';
    setTimeout(() => {
        overlay.style.display = 'none';
    }, 300);
    gameState = 'PLAYING';
    initGame();
});

function gameOver() {
    gameState = 'GAMEOVER';
    playSound('gameover');
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('neon_missile_best', highScore);
        bestDisplay.textContent = `BEST: ${highScore}`;
    }
    overlayTitle.textContent = 'GAME OVER';
    overlayDesc.textContent = `You defended through Wave ${wave} and scored ${score} points.`;
    startBtn.textContent = 'PLAY AGAIN';
    overlay.style.display = 'flex';
    setTimeout(() => { overlay.style.opacity = '1'; }, 10);
}

// Main Loop
function update() {
    if (gameState !== 'PLAYING') return;

    // Spawn logic
    spawnTimer++;
    if (spawnTimer >= spawnInterval) {
        spawnTimer = 0;
        spawnMissile();
    }

    // Update missiles
    for (let i = missiles.length - 1; i >= 0; i--) {
        let m = missiles[i];
        m.trail.push({ x: m.x, y: m.y });
        if (m.trail.length > 15) m.trail.shift();

        m.x += m.vx;
        m.y += m.vy;

        // Check collision with ground or target
        if (m.y >= m.targetY || m.y >= height - 25) {
            explosions.push({ x: m.targetX, y: m.targetY, radius: 2, maxRadius: 35, life: 40, type: 'enemy' });
            playSound('explosion');
            
            // Check damage to cities/batteries
            checkDamage(m.targetX, m.targetY);
            missiles.splice(i, 1);
        }
    }

    // Update interceptors
    for (let i = interceptors.length - 1; i >= 0; i--) {
        let intc = interceptors[i];
        intc.x += intc.vx;
        intc.y += intc.vy;

        let dist = Math.hypot(intc.targetX - intc.x, intc.targetY - intc.y);
        if (dist < 8) {
            explosions.push({ x: intc.targetX, y: intc.targetY, radius: 2, maxRadius: 45, life: 50, type: 'player' });
            playSound('explosion');
            interceptors.splice(i, 1);
        }
    }

    // Update explosions and check hits against incoming missiles
    for (let i = explosions.length - 1; i >= 0; i--) {
        let exp = explosions[i];
        if (exp.life > exp.maxRadius / 2) {
            exp.radius += 1.5;
            if (exp.radius > exp.maxRadius) exp.radius = exp.maxRadius;
        } else {
            exp.radius -= 1;
            if (exp.radius < 0) exp.radius = 0;
        }
        exp.life--;

        // If player explosion, destroy incoming missiles
        if (exp.type === 'player') {
            for (let j = missiles.length - 1; j >= 0; j--) {
                let m = missiles[j];
                let d = Math.hypot(m.x - exp.x, m.y - exp.y);
                if (d < exp.radius) {
                    explosions.push({ x: m.x, y: m.y, radius: 2, maxRadius: 20, life: 25, type: 'mini' });
                    missiles.splice(j, 1);
                    score += 25;
                    scoreDisplay.textContent = `SCORE: ${score}`;
                }
            }
        }

        if (exp.life <= 0) {
            explosions.splice(i, 1);
        }
    }

    // Check end of wave
    if (missilesSpawned >= missilesInWave && missiles.length === 0 && explosions.length === 0) {
        wave++;
        // Bonus score for remaining cities and batteries
        let activeCount = cities.filter(c => c.active).length + batteries.filter(b => b.active).length;
        score += activeCount * 50;
        scoreDisplay.textContent = `SCORE: ${score}`;
        startNewWave();
    }

    // Check Game Over condition (all cities destroyed)
    if (cities.every(c => !c.active)) {
        gameOver();
    }
}

function checkDamage(x, y) {
    // Check cities
    for (let c of cities) {
        if (c.active && x >= c.x - 10 && x <= c.x + c.width + 10 && y >= c.y - 15) {
            c.active = false;
            playSound('hit');
        }
    }
    // Check batteries
    for (let b of batteries) {
        if (b.active && Math.hypot(b.x - x, b.y - y) < 25) {
            b.active = false;
            playSound('hit');
        }
    }
}

function draw() {
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, 0, width, height);

    // Draw ground line
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, height - 20);
    ctx.lineTo(width, height - 20);
    ctx.stroke();

    // Draw cities
    for (let c of cities) {
        if (c.active) {
            ctx.fillStyle = '#38bdf8';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 8;
            ctx.fillRect(c.x, c.y - c.height, c.width, c.height);
        } else {
            ctx.fillStyle = '#334155';
            ctx.shadowBlur = 0;
            ctx.fillRect(c.x, c.y - 5, c.width, 5);
        }
    }

    // Draw batteries
    for (let b of batteries) {
        if (b.active) {
            ctx.fillStyle = '#22c55e';
            ctx.shadowColor = '#22c55e';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(b.x, b.y, 16, Math.PI, 0, false);
            ctx.fill();
        } else {
            ctx.fillStyle = '#334155';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(b.x, b.y, 12, Math.PI, 0, false);
            ctx.fill();
        }
    }
    ctx.shadowBlur = 0;

    // Draw incoming missiles & trails
    ctx.lineWidth = 2;
    for (let m of missiles) {
        ctx.strokeStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        if (m.trail.length > 0) {
            ctx.moveTo(m.trail[0].x, m.trail[0].y);
            for (let pt of m.trail) {
                ctx.lineTo(pt.x, pt.y);
            }
            ctx.lineTo(m.x, m.y);
        }
        ctx.stroke();

        // Missile head
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw interceptors
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 6;
    for (let intc of interceptors) {
        ctx.beginPath();
        let startBat = batteries.reduce((prev, curr) => {
            return Math.hypot(curr.x - intc.targetX, curr.y - intc.targetY) < Math.hypot(prev.x - intc.targetX, prev.y - intc.targetY) ? curr : prev;
        }, batteries[0]);

        if (startBat) {
            ctx.moveTo(startBat.x, startBat.y);
            ctx.lineTo(intc.x, intc.y);
        }
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(intc.x, intc.y, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw explosions
    for (let exp of explosions) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, Math.max(0, exp.radius), 0, Math.PI * 2);
        if (exp.type === 'player') {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
            ctx.strokeStyle = '#38bdf8';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 12;
        } else {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
            ctx.strokeStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 10;
        }
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    // Draw HUD text on canvas during game
    if (gameState === 'PLAYING') {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px system-ui, sans-serif';
        ctx.fillText(`WAVE: ${wave}`, 20, 30);
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);