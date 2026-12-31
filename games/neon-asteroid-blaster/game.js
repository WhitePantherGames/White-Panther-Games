const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnShoot = document.getElementById('btn-shoot');

let audioCtx = null;
let isMuted = false;

let score = 0;
let bestScore = localStorage.getItem('neon_asteroids_best') || 0;
bestEl.textContent = bestScore;

let gameRunning = false;
let lastTime = 0;

let canvasWidth = 600;
let canvasHeight = 520;

let player = {
    x: canvasWidth / 2,
    y: canvasHeight - 48,
    width: 32,
    height: 32,
    speed: 6,
    dx: 0
};

function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        canvasWidth = Math.round(rect.width);
        canvasHeight = Math.round(rect.height);
    }
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    player.y = canvasHeight - 48;
    player.x = Math.min(Math.max(player.x, player.width / 2), canvasWidth - player.width / 2);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let bullets = [];
let asteroids = [];
let particles = [];
let stars = [];

let spawnTimer = 0;
let spawnInterval = 60;
let input = { left: false, right: false, shoot: false };
let lastShot = 0;

// Init Starfield
for (let i = 0; i < 60; i++) {
    stars.push({
        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,
        size: Math.random() * 2,
        speed: Math.random() * 1.5 + 0.5
    });
}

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
    
    if (type === 'shoot') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'hit') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'destroy') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.25);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.6);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
    }
}

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Input Listeners
window.addEventListener('keydown', e => {
    initAudio();
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
    if (e.key === ' ' || e.key === 'ArrowUp') input.shoot = true;
});

window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
    if (e.key === ' ' || e.key === 'ArrowUp') input.shoot = false;
});

// Touch Listeners
const addTouch = (el, prop) => {
    el.addEventListener('touchstart', e => { initAudio(); input[prop] = true; e.preventDefault(); });
    el.addEventListener('touchend', e => { input[prop] = false; e.preventDefault(); });
    el.addEventListener('mousedown', e => { initAudio(); input[prop] = true; });
    el.addEventListener('mouseup', e => { input[prop] = false; });
};

addTouch(btnLeft, 'left');
addTouch(btnRight, 'right');
addTouch(btnShoot, 'shoot');

function startGame() {
    initAudio();
    score = 0;
    scoreEl.textContent = score;
    bullets = [];
    asteroids = [];
    particles = [];
    spawnTimer = 0;
    spawnInterval = 60;
    resizeCanvas();
    player.x = canvasWidth / 2;
    gameRunning = true;
    overlay.style.display = 'none';
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

startBtn.addEventListener('click', startGame);

function spawnAsteroid() {
    const radius = Math.random() * 20 + 15;
    const x = Math.random() * (canvasWidth - radius * 2) + radius;
    const y = -radius;
    const speed = Math.random() * 2 + 1.5 + (score / 500);
    const dx = (Math.random() - 0.5) * 2;
    asteroids.push({ x, y, radius, speed, dx, color: Math.random() > 0.5 ? '#38bdf8' : '#ec4899' });
}

function createParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        particles.push({
            x, y,
            dx: Math.cos(angle) * speed,
            dy: Math.sin(angle) * speed,
            life: 30,
            color
        });
    }
}

function update() {
    // Player movement
    if (input.left) player.x -= player.speed;
    if (input.right) player.x += player.speed;

    if (player.x < player.width / 2) player.x = player.width / 2;
    if (player.x > canvasWidth - player.width / 2) player.x = canvasWidth - player.width / 2;

    // Shooting
    if (input.shoot) {
        const now = performance.now();
        if (now - lastShot > 180) {
            bullets.push({ x: player.x, y: player.y - 15, width: 4, height: 14, speed: 10 });
            playSound('shoot');
            lastShot = now;
        }
    }

    // Update Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= bullets[i].speed;
        if (bullets[i].y < 0) {
            bullets.splice(i, 1);
        }
    }

    // Spawn Asteroids
    spawnTimer++;
    if (spawnTimer >= spawnInterval) {
        spawnAsteroid();
        spawnTimer = 0;
        if (spawnInterval > 20) spawnInterval -= 0.5;
    }

    // Update Asteroids
    for (let i = asteroids.length - 1; i >= 0; i--) {
        let ast = asteroids[i];
        ast.y += ast.speed;
        ast.x += ast.dx;

        // Collision with player
        const dist = Math.hypot(player.x - ast.x, player.y - ast.y);
        if (dist < player.width / 2 + ast.radius) {
            playSound('gameover');
            endGame();
            return;
        }

        // Collision with bullets
        for (let j = bullets.length - 1; j >= 0; j--) {
            let b = bullets[j];
            const bDist = Math.hypot(b.x - ast.x, b.y - ast.y);
            if (bDist < ast.radius + 5) {
                createParticles(ast.x, ast.y, ast.color);
                playSound('destroy');
                asteroids.splice(i, 1);
                bullets.splice(j, 1);
                score += 10;
                scoreEl.textContent = score;
                break;
            }
        }

        // Remove out of bounds
        if (ast.y > canvasHeight + ast.radius) {
            asteroids.splice(i, 1);
        }
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.dx;
        p.y += p.dy;
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }

    // Update Stars
    for (let star of stars) {
        star.y += star.speed;
        if (star.y > canvasHeight) star.y = 0;
    }
}

function draw() {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw Stars
    ctx.fillStyle = '#ffffff';
    for (let star of stars) {
        ctx.globalAlpha = star.speed / 2;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    // Draw Particles
    for (let p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 30;
        ctx.fillRect(p.x, p.y, 3, 3);
    }
    ctx.globalAlpha = 1;

    // Draw Bullets
    ctx.fillStyle = '#22c55e';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#22c55e';
    for (let b of bullets) {
        ctx.fillRect(b.x - b.width / 2, b.y, b.width, b.height);
    }

    // Draw Asteroids
    for (let ast of asteroids) {
        ctx.strokeStyle = ast.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = ast.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.radius, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Draw Player Ship
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - player.height / 2);
    ctx.lineTo(player.x - player.width / 2, player.y + player.height / 2);
    ctx.lineTo(player.x, player.y + player.height / 4);
    ctx.lineTo(player.x + player.width / 2, player.y + player.height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
}

function gameLoop(timestamp) {
    if (!gameRunning) return;
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

function endGame() {
    gameRunning = false;
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('neon_asteroids_best', bestScore);
        bestEl.textContent = bestScore;
    }
    overlayTitle.textContent = "MISSION FAILED";
    overlayDesc.textContent = `You scored ${score}. Better luck next time, pilot!`;
    startBtn.textContent = "PLAY AGAIN";
    overlay.style.display = 'flex';
}

draw();
