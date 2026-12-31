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
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'score') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'hit') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.2);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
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
let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let highScore = localStorage.getItem('neon_parking_highscore') || 0;
document.getElementById('best-display').innerText = `BEST: ${highScore}`;

// Car Object
const car = {
    x: canvas.width / 2,
    y: canvas.height - 100,
    width: 32,
    height: 56,
    angle: 0,
    speed: 0,
    maxSpeed: 4.5,
    acceleration: 0.15,
    friction: 0.08,
    rotationSpeed: 0.04
};

// Parking Slot Target
const slot = {
    x: 0,
    y: 0,
    width: 48,
    height: 76,
    active: false,
    timer: 0,
    maxTime: 450 // frames (~7.5 seconds at 60fps)
};

// Obstacles
let obstacles = [];

// Input State
const keys = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false, KeyW: false, KeyS: false, KeyA: false, KeyD: false };

window.addEventListener('keydown', (e) => {
    initAudio();
    if (keys.hasOwnProperty(e.code)) keys[e.code] = true;
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.code)) keys[e.code] = false;
});

// Touch Controls Binding
function bindTouchButton(id, code) {
    const btn = document.getElementById(id);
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

function resetGame() {
    score = 0;
    document.getElementById('score-display').innerText = `SCORE: ${score}`;
    car.x = canvas.width / 2;
    car.y = canvas.height - 120;
    car.angle = 0;
    car.speed = 0;
    spawnSlot();
    spawnObstacles();
}

function spawnSlot() {
    slot.width = 52;
    slot.height = 80;
    slot.x = Math.random() * (canvas.width - slot.width - 60) + 30;
    slot.y = Math.random() * (canvas.height / 2 - 50) + 40;
    slot.active = true;
    slot.timer = slot.maxTime - (score * 15 > 250 ? 250 : score * 15); // gets harder
}

function spawnObstacles() {
    obstacles = [];
    const count = Math.min(2 + Math.floor(score / 2), 6);
    for (let i = 0; i < count; i++) {
        obstacles.push({
            x: Math.random() * (canvas.width - 80) + 40,
            y: Math.random() * (canvas.height * 0.5) + (canvas.height * 0.3),
            width: 36,
            height: 36
        });
    }
}

function checkCollision(rect1, rect2) {
    return (rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y);
}

// Get transformed corners of rotated car for precise collision
function getCarCorners() {
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);
    const cx = car.x + car.width / 2;
    const cy = car.y + car.height / 2;
    
    const dx = car.width / 2;
    const dy = car.height / 2;
    
    return [
        { x: cx + (-dx * cos - -dy * sin), y: cy + (-dx * sin + -dy * cos) },
        { x: cx + ( dx * cos - -dy * sin), y: cy + ( dx * sin + -dy * cos) },
        { x: cx + ( dx * cos -  dy * sin), y: cy + ( dx * sin +  dy * cos) },
        { x: cx + (-dx * cos -  dy * sin), y: cy + (-dx * sin +  dy * cos) }
    ];
}

function update() {
    if (gameState !== 'PLAYING') return;

    // Handle Car Physics
    const movingUp = keys.ArrowUp || keys.KeyW;
    const movingDown = keys.ArrowDown || keys.KeyS;
    const turningLeft = keys.ArrowLeft || keys.KeyA;
    const turningRight = keys.ArrowRight || keys.KeyD;

    if (movingUp) {
        car.speed += car.acceleration;
        if (car.speed > car.maxSpeed) car.speed = car.maxSpeed;
        playSound('engine');
    } else if (movingDown) {
        car.speed -= car.acceleration;
        if (car.speed < -car.maxSpeed / 2) car.speed = -car.maxSpeed / 2;
    } else {
        if (car.speed > 0) {
            car.speed -= car.friction;
            if (car.speed < 0) car.speed = 0;
        } else if (car.speed < 0) {
            car.speed += car.friction;
            if (car.speed > 0) car.speed = 0;
        }
    }

    if (Math.abs(car.speed) > 0.2) {
        if (turningLeft) car.angle -= car.rotationSpeed * (car.speed / car.maxSpeed);
        if (turningRight) car.angle += car.rotationSpeed * (car.speed / car.maxSpeed);
    }

    car.x += Math.sin(car.angle) * car.speed;
    car.y -= Math.cos(car.angle) * car.speed;

    // Screen bounds
    if (car.x < 0 || car.x + car.width > canvas.width || car.y < 0 || car.y + car.height > canvas.height) {
        triggerGameOver('CRASHED INTO WALL!');
        return;
    }

    // Obstacle Collisions
    for (let obs of obstacles) {
        if (checkCollision({
            x: car.x, y: car.y, width: car.width, height: car.height
        }, obs)) {
            triggerGameOver('HIT BARRIER!');
            return;
        }
    }

    // Slot Timer
    slot.timer--;
    if (slot.timer <= 0) {
        triggerGameOver('TIME RAN OUT!');
        return;
    }

    // Check Parking Precision (Car must be fully inside slot and nearly stopped)
    const carCenterX = car.x + car.width / 2;
    const carCenterY = car.y + car.height / 2;
    
    if (carCenterX > slot.x && carCenterX < slot.x + slot.width &&
        carCenterY > slot.y && carCenterY < slot.y + slot.height &&
        Math.abs(car.speed) < 1.0) {
        
        score++;
        document.getElementById('score-display').innerText = `SCORE: ${score}`;
        playSound('score');
        
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('neon_parking_highscore', highScore);
            document.getElementById('best-display').innerText = `BEST: ${highScore}`;
        }
        
        spawnSlot();
        spawnObstacles();
    }
}

function triggerGameOver(reason) {
    gameState = 'GAMEOVER';
    playSound('gameover');
    overlayTitle.innerText = reason;
    overlayDesc.innerText = `Final Score: ${score}\nBest Score: ${highScore}`;
    startBtn.innerText = 'PLAY AGAIN';
    overlay.classList.remove('hidden');
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Grid Lines Background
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

    // Draw Target Parking Slot
    if (slot.active) {
        ctx.save();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 15;
        ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);
        
        // Draw Progress Bar inside slot
        const progressHeight = (slot.timer / slot.maxTime) * slot.height;
        ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
        ctx.fillRect(slot.x, slot.y + (slot.height - progressHeight), slot.width, progressHeight);
        ctx.restore();
    }

    // Draw Obstacles
    for (let obs of obstacles) {
        ctx.save();
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.restore();
    }

    // Draw Car
    ctx.save();
    ctx.translate(car.x + car.width / 2, car.y + car.height / 2);
    ctx.rotate(car.angle);
    
    // Car Body
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.fillRect(-car.width / 2, -car.height / 2, car.width, car.height);
    
    // Windshield
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-car.width / 2 + 4, -car.height / 2 + 10, car.width - 8, 14);
    
    ctx.restore();
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
