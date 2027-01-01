const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const bow = {
    x: 100,
    y: 300,
    pullX: 0,
    pullY: 0,
    isDrawing: false,
    power: 0
};

let target = {
    x: 650,
    y: 300,
    radius: 50,
    speed: 1.5,
    dir: 1
};

function resizeCanvas() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
    bow.x = Math.min(110, canvas.width * 0.16);
    bow.y = canvas.height * 0.55;
    target.x = Math.max(canvas.width - 130, canvas.width * 0.82);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let score = 0;
let bestScore = localStorage.getItem('neon_archery_best') || 0;
let wind = (Math.random() - 0.5) * 2;
let gameState = 'START';
let isMuted = false;

const scoreDisplay = document.getElementById('score-display');
const bestDisplay = document.getElementById('best-display');
const windDisplay = document.getElementById('wind-display');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

bestDisplay.innerText = `Best: ${bestScore}`;

let audioCtx = null;
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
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

        if (type === 'draw') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(400, now + 0.5);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
        } else if (type === 'shoot') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'hit') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.setValueAtTime(800, now + 0.08);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        } else if (type === 'miss') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(80, now + 0.3);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    } catch (e) {
        console.error(e);
    }
}

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.innerText = isMuted ? '🔇' : '🔊';
});

let arrow = null;
let particles = [];

function spawnParticles(x, y, color) {
    for (let i = 0; i < 20; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            alpha: 1,
            color: color
        });
    }
}

function resetRound() {
    arrow = null;
    bow.isDrawing = false;
    bow.pullX = 0;
    bow.pullY = 0;
    bow.power = 0;
    wind = (Math.random() - 0.5) * 3;
    windDisplay.innerText = `Wind: ${wind.toFixed(1)}`;
    target.y = 120 + Math.random() * Math.max(80, canvas.height - 240);
}

startBtn.addEventListener('click', () => {
    initAudio();
    score = 0;
    scoreDisplay.innerText = `Score: ${score}`;
    overlay.style.display = 'none';
    gameState = 'PLAYING';
    resetRound();
});

let pointer = { startX: 0, startY: 0, x: 0, y: 0, active: false };

canvas.addEventListener('pointerdown', (e) => {
    if (gameState !== 'PLAYING' || arrow) return;
    initAudio();
    const rect = canvas.getBoundingClientRect();
    pointer.startX = e.clientX - rect.left;
    pointer.startY = e.clientY - rect.top;
    pointer.x = pointer.startX;
    pointer.y = pointer.startY;
    pointer.active = true;
    bow.isDrawing = true;
    playSound('draw');
});

canvas.addEventListener('pointermove', (e) => {
    if (!pointer.active || !bow.isDrawing) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
});

canvas.addEventListener('pointerup', () => {
    if (!pointer.active || !bow.isDrawing || arrow) return;
    pointer.active = false;
    bow.isDrawing = false;

    if (bow.power > 5) {
        // Launch opposite the pull vector (slingshot feel)
        const aimAngle = Math.atan2(-bow.pullY, -bow.pullX);
        arrow = {
            x: bow.x,
            y: bow.y,
            vx: Math.cos(aimAngle) * bow.power * 0.25,
            vy: Math.sin(aimAngle) * bow.power * 0.25,
            active: true
        };
        playSound('shoot');
    } else {
        bow.power = 0;
    }
});

function update() {
    if (gameState !== 'PLAYING') return;

    if (bow.isDrawing) {
        let dx = pointer.x - pointer.startX;
        let dy = pointer.y - pointer.startY;
        let dist = Math.sqrt(dx * dx + dy * dy);
        let maxPull = 80;
        if (dist > maxPull) {
            dx = (dx / dist) * maxPull;
            dy = (dy / dist) * maxPull;
        }
        bow.pullX = dx;
        bow.pullY = dy;
        bow.power = Math.sqrt(dx * dx + dy * dy);
    }

    target.y += target.speed * target.dir;
    if (target.y < 80 || target.y > canvas.height - 80) {
        target.dir *= -1;
    }

    if (arrow && arrow.active) {
        arrow.vx += wind * 0.02;
        arrow.vy += 0.15; // gravity
        arrow.x += arrow.vx;
        arrow.y += arrow.vy;

        if (arrow.x > canvas.width || arrow.x < 0 || arrow.y > canvas.height || arrow.y < 0) {
            arrow.active = false;
            playSound('miss');
            endGame();
        }

        let distToTarget = Math.sqrt((arrow.x - target.x) ** 2 + (arrow.y - target.y) ** 2);
        if (distToTarget <= target.radius) {
            arrow.active = false;
            let points = 10;
            let color = '#38bdf8';
            if (distToTarget < 10) {
                points = 50;
                color = '#f43f5e';
            } else if (distToTarget < 25) {
                points = 25;
                color = '#22c55e';
            }
            score += points;
            scoreDisplay.innerText = `Score: ${score}`;
            if (score > bestScore) {
                bestScore = score;
                bestDisplay.innerText = `Best: ${bestScore}`;
                localStorage.setItem('neon_archery_best', bestScore);
            }
            spawnParticles(target.x, target.y, color);
            playSound('hit');

            setTimeout(() => {
                resetRound();
            }, 600);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.03;
        if (p.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
}

function endGame() {
    gameState = 'GAMEOVER';
    overlayTitle.innerText = "GAME OVER";
    overlayDesc.innerText = `Final Score: ${score}`;
    startBtn.innerText = "PLAY AGAIN";
    overlay.style.display = 'flex';
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Draw Target
    const rings = [
        { r: target.radius, color: '#38bdf8' },
        { r: target.radius * 0.66, color: '#22c55e' },
        { r: target.radius * 0.33, color: '#f43f5e' }
    ];

    rings.forEach(ring => {
        ctx.beginPath();
        ctx.arc(target.x, target.y, ring.r, 0, Math.PI * 2);
        ctx.fillStyle = ring.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
    });

    // Aim direction: points forward opposite the pullback
    const aimAngle = (bow.isDrawing && bow.power > 2)
        ? Math.atan2(-bow.pullY, -bow.pullX)
        : 0;
    const drawDist = bow.isDrawing ? Math.min(bow.power * 0.45, 36) : 0;

    // Dotted forward trajectory preview while aiming
    if (bow.isDrawing && bow.power > 5) {
        const vx0 = Math.cos(aimAngle) * bow.power * 0.25;
        const vy0 = Math.sin(aimAngle) * bow.power * 0.25;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        for (let t = 4; t <= 28; t += 4) {
            const px = bow.x + vx0 * t + 0.5 * (wind * 0.02) * t * t;
            const py = bow.y + vy0 * t + 0.5 * 0.15 * t * t;
            ctx.beginPath();
            ctx.arc(px, py, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Draw Bow rotated smoothly along aimAngle
    ctx.save();
    ctx.translate(bow.x, bow.y);
    ctx.rotate(aimAngle);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, 40, -Math.PI / 2.2, Math.PI / 2.2);
    ctx.stroke();
    ctx.shadowBlur = 0;

// Bowstring pulled backward (-drawDist along local X)
ctx.strokeStyle = '#94a3b8';
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(0, -39);
ctx.lineTo(-drawDist, 0);
ctx.lineTo(0, 39);
ctx.stroke();
// Nocked Arrow pointing forward (+X)
if (bow.isDrawing) {
ctx.strokeStyle = '#f43f5e';
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(-drawDist, 0);
ctx.lineTo(44 - drawDist, 0);
ctx.stroke();
// Arrowhead
ctx.fillStyle = '#f43f5e';
ctx.beginPath();
ctx.moveTo(48 - drawDist, 0);
ctx.lineTo(38 - drawDist, -5);
ctx.lineTo(38 - drawDist, 5);
ctx.closePath();
ctx.fill();
}
ctx.restore();
// Flying Arrow
if (arrow && arrow.active) {
ctx.save();
ctx.translate(arrow.x, arrow.y);
const angle = Math.atan2(arrow.vy, arrow.vx);
ctx.rotate(angle);
ctx.strokeStyle = '#f43f5e';
ctx.lineWidth = 3;
ctx.shadowBlur = 10;
ctx.shadowColor = '#f43f5e';
ctx.beginPath();
ctx.moveTo(-20, 0);
ctx.lineTo(20, 0);
ctx.stroke();
ctx.restore();
}
// Particles
particles.forEach(p => {
ctx.save();
ctx.globalAlpha = p.alpha;
ctx.fillStyle = p.color;
ctx.shadowBlur = 8;
ctx.shadowColor = p.color;
ctx.beginPath();
ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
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
