const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Audio Setup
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

    if (type === 'engine') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
    } else if (type === 'score') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(660, now + 0.1);
        osc.frequency.setValueAtTime(880, now + 0.2);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
    } else if (type === 'hit') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.15);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.5);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    }
}

// Game State
let gameState = 'START';
let level = 1;
let score = 0;
let levelBanner = '';
let highScore = parseInt(localStorage.getItem('neon_parking_highscore') || '0', 10);
document.getElementById('best-display').innerText = `BEST: ${highScore}`;

// Car Object (smoother speed & responsive turning)
const car = {
    x: canvas.width / 2,
    y: canvas.height - 100,
    width: 30,
    height: 52,
    angle: 0,
    speed: 0,
    maxSpeed: 3.8,
    acceleration: 0.14,
    friction: 0.1,
    rotationSpeed: 0.052
};

// Parking Slot Target
const slot = {
    x: 0,
    y: 0,
    width: 64,
    height: 92,
    active: false,
    timer: 0,
    maxTime: 1080 // 18 seconds at 60fps
};

let obstacles = [];

// Input State
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    KeyW: false,
    KeyS: false,
    KeyA: false,
    KeyD: false
};

window.addEventListener('keydown', (e) => {
    initAudio();
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = true;
        e.preventDefault();
    }
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.code)) keys[e.code] = false;
});

function bindTouchButton(id, code) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); initAudio(); keys[code] = true; });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[code] = false; });
    btn.addEventListener('mousedown', (e) => { e.preventDefault(); initAudio(); keys[code] = true; });
    btn.addEventListener('mouseup', (e) => { e.preventDefault(); keys[code] = false; });
}
bindTouchButton('btn-left', 'ArrowLeft');
bindTouchButton('btn-right', 'ArrowRight');
bindTouchButton('btn-up', 'ArrowUp');
bindTouchButton('btn-down', 'ArrowDown');

document.getElementById('mute-btn').addEventListener('click', () => {
    isMuted = !isMuted;
    document.getElementById('mute-btn').innerText = isMuted ? '🔇' : '🔊';
});

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

startBtn.addEventListener('click', () => {
    initAudio();
    resetGame();
    overlay.classList.add('hidden');
    gameState = 'PLAYING';
});

function updateHud() {
    document.getElementById('score-display').innerText = `LVL ${level} • SCORE: ${score}`;
}

function setupLevel(lvl) {
    level = lvl;
    car.x = canvas.width / 2 - car.width / 2;
    car.y = canvas.height - 95;
    car.angle = 0;
    car.speed = 0;

    // Generous slot size on early levels, gradually tightening
    slot.width = Math.max(52, 68 - lvl * 2);
    slot.height = Math.max(78, 96 - lvl * 2);
    slot.maxTime = Math.max(660, 1140 - (lvl - 1) * 45); // 19s on Level 1 down to 11s min
    slot.timer = slot.maxTime;
    slot.active = true;

    if (lvl === 1) {
        // Level 1: Easy straight-ahead / gentle turn with zero obstacles
        slot.x = canvas.width / 2 - slot.width / 2 + 55;
        slot.y = 55;
        obstacles = [];
    } else {
        slot.x = Math.random() * (canvas.width - slot.width - 80) + 40;
        slot.y = Math.random() * (canvas.height * 0.35) + 40;
        spawnObstacles(lvl);
    }
    updateHud();
}

function resetGame() {
    score = 0;
    levelBanner = '';
    setupLevel(1);
}

function spawnObstacles(lvl) {
    obstacles = [];
    const count = Math.min(lvl - 1, 5); // Level 1: 0, Level 2: 1, Level 3: 2 ... max 5
    for (let i = 0; i < count; i++) {
        for (let tries = 0; tries < 25; tries++) {
            const ox = Math.random() * (canvas.width - 90) + 45;
            const oy = Math.random() * (canvas.height * 0.45) + canvas.height * 0.28;
            const candidate = { x: ox, y: oy, width: 34, height: 34 };

            // Keep obstacles well clear of the parking slot and starting car
            const slotBuffer = { x: slot.x - 45, y: slot.y - 45, width: slot.width + 90, height: slot.height + 90 };
            const carBuffer = { x: car.x - 50, y: car.y - 70, width: car.width + 100, height: car.height + 100 };
            const overlapsExisting = obstacles.some(o => checkCollision(candidate, { x: o.x - 20, y: o.y - 20, width: o.width + 40, height: o.height + 40 }));

            if (!checkCollision(candidate, slotBuffer) && !checkCollision(candidate, carBuffer) && !overlapsExisting) {
                obstacles.push(candidate);
                break;
            }
        }
    }
}

function checkCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y
    );
}

function update() {
    if (gameState !== 'PLAYING' || levelBanner) return;

    const movingUp = keys.ArrowUp || keys.KeyW;
    const movingDown = keys.ArrowDown || keys.KeyS;
    const turningLeft = keys.ArrowLeft || keys.KeyA;
    const turningRight = keys.ArrowRight || keys.KeyD;

    if (movingUp) {
        car.speed += car.acceleration;
        if (car.speed > car.maxSpeed) car.speed = car.maxSpeed;
        if (Math.random() < 0.25) playSound('engine');
    } else if (movingDown) {
        car.speed -= car.acceleration;
        if (car.speed < -car.maxSpeed * 0.6) car.speed = -car.maxSpeed * 0.6;
    } else {
        if (car.speed > 0) {
            car.speed = Math.max(0, car.speed - car.friction);
        } else if (car.speed < 0) {
            car.speed = Math.min(0, car.speed + car.friction);
        }
    }

    // Smooth responsive steering even at slow parking speeds
    if (Math.abs(car.speed) > 0.15) {
        const steerDir = car.speed >= 0 ? 1 : -1;
        if (turningLeft) car.angle -= car.rotationSpeed * steerDir;
        if (turningRight) car.angle += car.rotationSpeed * steerDir;
    }

    const prevX = car.x;
    const prevY = car.y;
    car.x += Math.sin(car.angle) * car.speed;
    car.y -= Math.cos(car.angle) * car.speed;

    // Gentle wall bounce instead of instant crash
    if (car.x < 4 || car.x + car.width > canvas.width - 4 || car.y < 4 || car.y + car.height > canvas.height - 4) {
        car.x = Math.max(4, Math.min(canvas.width - car.width - 4, prevX));
        car.y = Math.max(4, Math.min(canvas.height - car.height - 4, prevY));
        car.speed = -car.speed * 0.35;
        playSound('hit');
    }

    // Gentle barrier bump instead of instant game over
    for (let obs of obstacles) {
        if (checkCollision({ x: car.x + 3, y: car.y + 3, width: car.width - 6, height: car.height - 6 }, obs)) {
            car.x = prevX;
            car.y = prevY;
            car.speed = -car.speed * 0.4;
            playSound('hit');
        }
    }

    // Slot Timer
    slot.timer--;
    if (slot.timer <= 0) {
        triggerGameOver('TIME RAN OUT!');
        return;
    }

    // Forgiving Parking Check (car center inside slot & slowed down)
    const carCenterX = car.x + car.width / 2;
    const carCenterY = car.y + car.height / 2;

    if (
        carCenterX > slot.x + 6 &&
        carCenterX < slot.x + slot.width - 6 &&
        carCenterY > slot.y + 6 &&
        carCenterY < slot.y + slot.height - 6 &&
        Math.abs(car.speed) < 1.35
    ) {
        const timeBonus = Math.ceil((slot.timer / slot.maxTime) * 50);
        score += 100 + timeBonus;
        playSound('score');

        if (score > highScore) {
            highScore = score;
            localStorage.setItem('neon_parking_highscore', highScore);
            document.getElementById('best-display').innerText = `BEST: ${highScore}`;
        }

        const clearedLvl = level;
levelBanner = LEVEL ${clearedLvl} PARKED!;
updateHud();
setTimeout(() => {
levelBanner = '';
setupLevel(clearedLvl + 1);
}, 900);
}
}
function triggerGameOver(reason) {
gameState = 'GAMEOVER';
playSound('gameover');
overlayTitle.innerText = reason;
overlayDesc.innerText = Reached Level ${level} • Final Score: ${score};
startBtn.innerText = 'PLAY AGAIN';
overlay.classList.remove('hidden');
}
function draw() {
ctx.clearRect(0, 0, canvas.width, canvas.height);
// Grid Background
ctx.strokeStyle = '#1e293b';
ctx.lineWidth = 1;
const gridSize = 40;
for (let x = 0; x < canvas.width; x += gridSize) {
ctx.beginPath();
ctx.moveTo(x, 0);
ctx.lineTo(x, canvas.height);
ctx.stroke();
}
for (let y = 0; y < canvas.height; y += gridSize) {
ctx.beginPath();
ctx.moveTo(0, y);
ctx.lineTo(canvas.width, y);
ctx.stroke();
}
// Target Parking Slot
if (slot.active) {
ctx.save();
ctx.strokeStyle = '#22c55e';
ctx.lineWidth = 3;
ctx.shadowColor = '#22c55e';
ctx.shadowBlur = 15;
ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);
const progressHeight = (slot.timer / slot.maxTime) * slot.height;
ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
ctx.fillRect(slot.x, slot.y + (slot.height - progressHeight), slot.width, progressHeight);
// "P" Bay Marker
ctx.fillStyle = 'rgba(34, 197, 94, 0.65)';
ctx.font = 'bold 20px system-ui, sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('P', slot.x + slot.width / 2, slot.y + slot.height / 2);
ctx.restore();
}
// Obstacles
for (let obs of obstacles) {
ctx.save();
ctx.fillStyle = '#ef4444';
ctx.shadowColor = '#ef4444';
ctx.shadowBlur = 10;
ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
ctx.restore();
}
// Car
ctx.save();
ctx.translate(car.x + car.width / 2, car.y + car.height / 2);
ctx.rotate(car.angle);
ctx.fillStyle = '#38bdf8';
ctx.shadowColor = '#38bdf8';
ctx.shadowBlur = 12;
ctx.fillRect(-car.width / 2, -car.height / 2, car.width, car.height);
// Windshield (front indicator)
ctx.fillStyle = '#0f172a';
ctx.fillRect(-car.width / 2 + 4, -car.height / 2 + 8, car.width - 8, 13);
// Headlights
ctx.fillStyle = '#facc15';
ctx.fillRect(-car.width / 2 + 4, -car.height / 2, 6, 3);
ctx.fillRect(car.width / 2 - 10, -car.height / 2, 6, 3);
ctx.restore();
// Level Cleared Banner
if (levelBanner) {
ctx.save();
ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
ctx.fillRect(0, canvas.height / 2 - 34, canvas.width, 68);
ctx.strokeStyle = '#22c55e';
ctx.lineWidth = 2;
ctx.strokeRect(0, canvas.height / 2 - 34, canvas.width, 68);
ctx.fillStyle = '#22c55e';
ctx.font = 'bold 24px system-ui, sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(levelBanner, canvas.width / 2, canvas.height / 2);
ctx.restore();
}
}
function gameLoop() {
update();
draw();
requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
