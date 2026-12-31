const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const scoreDisplay = document.getElementById('score-display');
const bestDisplay = document.getElementById('best-display');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');

let audioCtx = null;
let isMuted = false;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } else if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playTone(freq, type, duration, vol = 0.1) {
    if (isMuted || !audioCtx) return;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
}

const soundFX = {
    start: () => {
        initAudio();
        playTone(300, 'square', 0.15);
        setTimeout(() => playTone(600, 'square', 0.2), 150);
    },
    collect: () => {
        initAudio();
        playTone(587.33, 'sine', 0.1);
        setTimeout(() => playTone(880, 'sine', 0.15), 80);
    },
    hit: () => {
        initAudio();
        playTone(150, 'sawtooth', 0.3);
        setTimeout(() => playTone(80, 'sawtooth', 0.4), 100);
    },
    gameOver: () => {
        initAudio();
        playTone(200, 'sawtooth', 0.2);
        setTimeout(() => playTone(120, 'sawtooth', 0.3), 150);
        setTimeout(() => playTone(60, 'sawtooth', 0.5), 300);
    }
};

let width = 400;
let height = 600;

function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let gameState = 'START';
let score = 0;
let bestScore = parseInt(localStorage.getItem('warp_best') || '0', 10);
bestDisplay.innerText = 'BEST: ' + bestScore;

let ship = {
    x: width / 2,
    y: height - 100,
    radius: 16,
    speed: 7,
    angle: 0
};

let tunnelAngle = 0;
let obstacles = [];
let particles = [];
let spawnTimer = 0;
let speedMultiplier = 1;

let keys = {
    left: false,
    right: false
};

window.addEventListener('keydown', (e) => {
    initAudio();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

function bindTouch(btn, keyName) {
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        initAudio();
        keys[keyName] = true;
    });
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        keys[keyName] = false;
    });
    btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        initAudio();
        keys[keyName] = true;
    });
    btn.addEventListener('mouseup', (e) => {
        e.preventDefault();
        keys[keyName] = false;
    });
}
bindTouch(btnLeft, 'left');
bindTouch(btnRight, 'right');

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.innerText = isMuted ? '🔇' : '🔊';
});

function startGame() {
    soundFX.start();
    score = 0;
    scoreDisplay.innerText = 'SCORE: 0';
    obstacles = [];
    particles = [];
    spawnTimer = 0;
    speedMultiplier = 1;
    ship.x = width / 2;
    tunnelAngle = 0;
    gameState = 'PLAYING';
    overlay.style.display = 'none';
}

startBtn.addEventListener('click', startGame);

function spawnObstacle() {
    const typeRand = Math.random();
    let type = 'barrier';
    if (typeRand < 0.35) {
        type = 'core';
    } else if (typeRand < 0.5) {
        type = 'moving';
    }

    const size = type === 'core' ? 14 : 35;
    const x = Math.random() * (width - 100) + 50;
    
    obstacles.push({
        x: x,
        y: -50,
        size: size,
        type: type,
        vx: type === 'moving' ? (Math.random() > 0.5 ? 2 : -2) : 0,
        pulse: Math.random() * Math.PI
    });
}

function addExplosion(x, y, color) {
    for (let i = 0; i < 25; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6 + 2;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: Math.random() * 0.03 + 0.015,
            color: color
        });
    }
}

function update() {
    if (gameState !== 'PLAYING') return;

    speedMultiplier = 1 + Math.floor(score / 10) * 0.1;
    if (speedMultiplier > 2.5) speedMultiplier = 2.5;

    tunnelAngle += 0.02 * speedMultiplier;

    if (keys.left) {
        ship.x -= ship.speed;
        ship.angle = -0.3;
    } else if (keys.right) {
        ship.x += ship.speed;
        ship.angle = 0.3;
    } else {
        ship.angle = 0;
    }

    const margin = 30;
    if (ship.x < margin) ship.x = margin;
    if (ship.x > width - margin) ship.x = width - margin;

    spawnTimer += speedMultiplier;
    if (spawnTimer > 40) {
        spawnObstacle();
        spawnTimer = 0;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        obs.y += (4 + speedMultiplier * 1.5);
        obs.pulse += 0.1;
        
        if (obs.type === 'moving') {
            obs.x += obs.vx;
            if (obs.x < 40 || obs.x > width - 40) obs.vx *= -1;
        }

        const dx = ship.x - obs.x;
        const dy = ship.y - obs.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < ship.radius + obs.size * 0.7) {
            if (obs.type === 'core') {
                soundFX.collect();
                score += 5;
                scoreDisplay.innerText = 'SCORE: ' + score;
                addExplosion(obs.x, obs.y, '#22c55e');
                obstacles.splice(i, 1);
                continue;
            } else {
                soundFX.hit();
                addExplosion(ship.x, ship.y, '#ef4444');
                gameOver();
                return;
            }
        }

        if (obs.y > height + 50) {
            if (obs.type !== 'core') {
                score += 1;
                scoreDisplay.innerText = 'SCORE: ' + score;
            }
            obstacles.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
}

function gameOver() {
    soundFX.gameOver();
    gameState = 'GAMEOVER';
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('warp_best', bestScore);
        bestDisplay.innerText = 'BEST: ' + bestScore;
    }
    overlayTitle.innerText = 'MISSION FAILED';
    overlaySubtitle.innerText = 'FINAL SCORE: ' + score;
    overlayDesc.innerText = 'Your ship collided with a barrier in the warp tunnel.';
    startBtn.innerText = 'PLAY AGAIN';
    overlay.style.display = 'flex';
}

function drawTunnel() {
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.max(width, height);
    
    for (let r = 50; r < maxRadius; r += 60) {
        let radiusOffset = (r + (Date.now() * 0.1 * speedMultiplier) % 60);
        ctx.beginPath();
        ctx.arc(centerX, centerY, radiusOffset, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#38bdf8';
    
    for (let i = 0; i < 6; i++) {
        const angle = tunnelAngle + (i * Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + Math.cos(angle) * maxRadius, centerY + Math.sin(angle) * maxRadius);
        ctx.stroke();
    }
    ctx.restore();
}

function draw() {
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, 0, width, height);

    drawTunnel();

    for (let p of particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    for (let obs of obstacles) {
        ctx.save();
        if (obs.type === 'core') {
            ctx.fillStyle = '#22c55e';
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#22c55e';
            ctx.beginPath();
            ctx.arc(obs.x, obs.y, obs.size + Math.sin(obs.pulse) * 3, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = obs.type === 'moving' ? '#ec4899' : '#ef4444';
            ctx.shadowBlur = 12;
            ctx.shadowColor = ctx.fillStyle;
            ctx.fillRect(obs.x - obs.size, obs.y - obs.size / 2, obs.size * 2, obs.size);
        }
        ctx.restore();
    }

    if (gameState === 'PLAYING') {
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);

        ctx.shadowBlur = 15;
        ctx.shadowColor = '#38bdf8';

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -ship.radius * 1.2);
        ctx.lineTo(ship.radius, ship.radius);
        ctx.lineTo(0, ship.radius * 0.7);
        ctx.lineTo(-ship.radius, ship.radius);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(0, -ship.radius * 0.6);
        ctx.lineTo(ship.radius * 0.4, ship.radius * 0.4);
        ctx.lineTo(-ship.radius * 0.4, ship.radius * 0.4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ec4899';
        ctx.fillRect(-6, ship.radius, 12, 10 + Math.random() * 8);

        ctx.restore();
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
