const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const instructions = document.getElementById('instructions');
const startBtn = document.getElementById('start-btn');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');

// Audio Context
let audioCtx = null;
let isMuted = false;

function initAudio() {
     if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}
let engineOsc = null;
let engineGain = null;

function startEngineSound() {
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (engineOsc) return;

    engineOsc = audioCtx.createOscillator();
    engineGain = audioCtx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(55, audioCtx.currentTime);
    engineGain.gain.setValueAtTime(isMuted ? 0 : 0.03, audioCtx.currentTime);

    engineOsc.connect(engineGain);
    engineGain.connect(audioCtx.destination);
    engineOsc.start();
}

function updateEngineSound() {
    if (!engineOsc || !engineGain || !audioCtx) return;
    engineGain.gain.setTargetAtTime(isMuted ? 0 : 0.03, audioCtx.currentTime, 0.05);
    const targetFreq = 50 + (gameSpeed - 6) * 14;
    engineOsc.frequency.setTargetAtTime(Math.min(165, targetFreq), audioCtx.currentTime, 0.1);
}

function stopEngineSound() {
    try {
        if (engineOsc) {
            engineOsc.stop();
            engineOsc.disconnect();
            engineOsc = null;
            engineGain = null;
        }
    } catch {}
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopEngineSound();
    else if (gameState === 'PLAYING') startEngineSound();
});

    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    if (isMuted || !audioCtx) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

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
    } else if (type === 'collect') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
    } else if (type === 'hit') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.4);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.8);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.8);
        osc.start(now);
        osc.stop(now + 0.8);
    }
}

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
    updateEngineSound();
});

// Game configuration & State
const VIEW_WIDTH = 400;
const VIEW_HEIGHT = 650;

canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let highScore = localStorage.getItem('neon_highway_best') || 0;
bestEl.textContent = highScore;

let roadLinesOffset = 0;
let gameSpeed = 5;

const player = {
    x: VIEW_WIDTH / 2 - 20,
    y: VIEW_HEIGHT - 110,
    width: 40,
    height: 70,
    speed: 6,
    color: '#38bdf8'
};

let obstacles = [];
let particles = [];
let spawnTimer = 0;

const keys = {
    left: false,
    right: false
};

// Input listeners
window.addEventListener('keydown', (e) => {
    initAudio();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

function setupTouchButton(btn, direction) {
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        initAudio();
        keys[direction] = true;
        btn.classList.add('active');
    });
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        keys[direction] = false;
        btn.classList.remove('active');
    });
    btn.addEventListener('mousedown', () => {
        initAudio();
        keys[direction] = true;
        btn.classList.add('active');
    });
    btn.addEventListener('mouseup', () => {
        keys[direction] = false;
        btn.classList.remove('active');
    });
}
setupTouchButton(btnLeft, 'left');
setupTouchButton(btnRight, 'right');

startBtn.addEventListener('click', () => {
    initAudio();
    startGame();
});

function startGame() {
    gameState = 'PLAYING';
    score = 0;
    scoreEl.textContent = score;
    gameSpeed = 6;
    obstacles = [];
    particles = [];
    spawnTimer = 0;
    player.x = VIEW_WIDTH / 2 - player.width / 2;
    overlay.style.display = 'none';
    playSound('start');
    startEngineSound()
}

function gameOver() {
    gameState = 'GAMEOVER';
    stopEngineSound();
    playSound('gameover');
    if (score > highScore) {
        highScore = Math.floor(score);
        localStorage.setItem('neon_highway_best', highScore);
        bestEl.textContent = highScore;
    }
    overlayTitle.textContent = 'CRASHED!';
    overlayDesc.textContent = `Final Score: ${Math.floor(score)}`;
    instructions.textContent = 'The police caught up or you hit an obstacle!';
    startBtn.textContent = 'PLAY AGAIN';
    overlay.style.display = 'flex';
}

// Spawning Obstacles / Police / Energy
function spawnObstacle() {
    const lanes = [60, 150, 240, 310];
    const laneX = lanes[Math.floor(Math.random() * lanes.length)];
    
    const rand = Math.random();
    let type = 'car';
    let color = '#ef4444'; // Red obstacle car
    let width = 40;
    let height = 70;

    if (rand < 0.25) {
        type = 'police';
        color = '#3b82f6'; // Police Cruiser with sirens
    } else if (rand < 0.45) {
        type = 'energy';
        color = '#22c55e'; // Energy cell reward
        width = 30;
        height = 30;
    }

    obstacles.push({
        x: laneX,
        y: -100,
        width: width,
        height: height,
        speed: type === 'energy' ? gameSpeed : gameSpeed * 0.6 + Math.random() * 1.5,
        type: type,
        color: color,
        sirenTimer: 0
    });
}

// Particle Engine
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
            decay: Math.random() * 0.03 + 0.02,
            color: color
        });
    }
}

function update() {
    if (gameState !== 'PLAYING') return;

    score += 0.1;
    scoreEl.textContent = Math.floor(score);

    // Increase speed progressively
    gameSpeed = 6 + Math.floor(score / 150) * 0.5;
    updateEngineSound();

    // Player movement
    if (keys.left) {
        player.x -= player.speed;
    }
    if (keys.right) {
        player.x += player.speed;
    }

    // Road borders limit
    const roadLeft = 40;
    const roadRight = VIEW_WIDTH - 40 - player.width;
    if (player.x < roadLeft) player.x = roadLeft;
    if (player.x > roadRight) player.x = roadRight;

    // Road lines scroll
    roadLinesOffset += gameSpeed;
    if (roadLinesOffset >= 40) roadLinesOffset = 0;

    // Spawning
    spawnTimer++;
    if (spawnTimer > Math.max(30, 90 - Math.floor(score / 50) * 5)) {
        spawnObstacle();
        spawnTimer = 0;
    }

    // Update obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        obs.y += obs.speed;
        obs.sirenTimer += 0.2;

        // Remove offscreen
        if (obs.y > VIEW_HEIGHT + 100) {
            obstacles.splice(i, 1);
            continue;
        }

        // AABB Collision Detection
        if (
            player.x < obs.x + obs.width &&
            player.x + player.width > obs.x &&
            player.y < obs.y + obs.height &&
            player.y + player.height > obs.y
        ) {
            if (obs.type === 'energy') {
                score += 50;
                playSound('collect');
                addExplosion(obs.x + obs.width/2, obs.y + obs.height/2, '#22c55e');
                obstacles.splice(i, 1);
            } else {
                playSound('hit');
                addExplosion(player.x + player.width/2, player.y + player.height/2, '#38bdf8');
                gameOver();
                break;
            }
        }
    }

    // Update particles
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

function drawCar(x, y, w, h, color, type, sirenTimer) {
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = color;
    ctx.fillStyle = color;

    // Main body
    ctx.fillRect(x + 4, y + 10, w - 8, h - 20);
    ctx.fillStyle = '#0f172a';

    // Windshield
    ctx.fillRect(x + 8, y + 20, w - 16, 15);
    // Rear window
    ctx.fillRect(x + 8, y + h - 25, w - 16, 10);

    // Headlights / Taillights
    if (type === 'player' || type === 'car') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 4, y, 8, 4);
        ctx.fillRect(x + w - 12, y, 8, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 4, y + h - 4, 8, 4);
        ctx.fillRect(x + w - 12, y + h - 4, 8, 4);
    }

    if (type === 'police') {
        // Flashing siren colors (Red & Blue)
        const isRed = Math.floor(sirenTimer) % 2 === 0;
        ctx.fillStyle = isRed ? '#ef4444' : '#3b82f6';
        ctx.shadowColor = isRed ? '#ef4444' : '#3b82f6';
        ctx.fillRect(x + w / 2 - 6, y + h / 2 - 6, 12, 12);
    }

    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Draw Cyber Road
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Road shoulders
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 40, VIEW_HEIGHT);
    ctx.fillRect(VIEW_WIDTH - 40, 0, 40, VIEW_HEIGHT);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 0, 4, VIEW_HEIGHT);
    ctx.fillRect(VIEW_WIDTH - 40, 0, 4, VIEW_HEIGHT);

    // Center dashed road lines
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = -roadLinesOffset;

    ctx.beginPath();
    ctx.moveTo(VIEW_WIDTH / 2, 0);
    ctx.lineTo(VIEW_WIDTH / 2, VIEW_HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]); // reset

    // Draw Energy Cells
    for (let obs of obstacles) {
        if (obs.type === 'energy') {
            ctx.save();
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#22c55e';
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡', obs.x + obs.width / 2, obs.y + obs.height / 2);
            ctx.restore();
        } else {
            drawCar(obs.x, obs.y, obs.width, obs.height, obs.color, obs.type, obs.sirenTimer);
        }
    }

    // Draw Player
    if (gameState === 'PLAYING' || gameState === 'START') {
        drawCar(player.x, player.y, player.width, player.height, player.color, 'player', 0);
    }

    // Draw Particles
    for (let p of particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fillRect(p.x, p.y, 4, 4);
        ctx.restore();
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

// Initial frame render
draw();
requestAnimationFrame(loop);
