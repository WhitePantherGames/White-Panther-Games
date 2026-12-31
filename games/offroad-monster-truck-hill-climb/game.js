const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const scoreDisplay = document.getElementById('score-display');
const fuelDisplay = document.getElementById('fuel-display');
const bestDisplay = document.getElementById('best-display');
const muteBtn = document.getElementById('mute-btn');

// Touch Buttons
const btnTiltLeft = document.getElementById('btn-tilt-left');
const btnTiltRight = document.getElementById('btn-tilt-right');
const btnBrake = document.getElementById('btn-brake');
const btnGas = document.getElementById('btn-gas');

// Audio System (Web Audio API)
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
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === 'engine') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(60, now);
            osc.frequency.linearRampToValueAtTime(100, now + 0.1);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'fuel') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'crash') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.linearRampToValueAtTime(30, now + 0.4);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        } else if (type === 'start') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.setValueAtTime(400, now + 0.1);
            osc.frequency.setValueAtTime(600, now + 0.2);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    } catch (e) {
        console.error(e);
    }
}

// Game States
const STATE_START = 0;
const STATE_PLAYING = 1;
const STATE_GAMEOVER = 2;
let gameState = STATE_START;

// High Score
let highScore = localStorage.getItem('op_monster_highscore') || 0;
bestDisplay.innerText = `BEST: ${Math.floor(highScore)}m`;

// Game Variables
let score = 0;
let fuel = 100;
let cameraX = 0;
let terrainPoints = [];
let fuelCans = [];
let particles = [];

// Truck Physics & State
let truck = {
    x: 150,
    y: 200,
    vx: 0,
    vy: 0,
    angle: 0,
    vAngle: 0,
    width: 90,
    height: 45,
    wheelDist: 55,
    wheelRadius: 18,
    suspensionRest: 25,
    mass: 1
};

// Input Tracking
const keys = {
    left: false,
    right: false,
    up: false,
    down: false
};

// Generate Smooth Terrain using Sine superposition
function generateTerrain() {
    terrainPoints = [];
    fuelCans = [];
    for (let x = -200; x < 20000; x += 30) {
        let y = 320 + 
                Math.sin(x * 0.003) * 120 + 
                Math.sin(x * 0.01) * 40 + 
                Math.cos(x * 0.0008) * 180;
        terrainPoints.push({ x: x, y: y });

        // Spawn fuel cans randomly on hills
        if (x > 500 && x % 900 === 0 && Math.random() > 0.2) {
            fuelCans.push({ x: x, y: y - 50, collected: false });
        }
    }
}

function getTerrainHeight(x) {
    if (terrainPoints.length === 0) return 350;
    // Binary or simple linear search since terrainPoints are evenly spaced
    let index = Math.floor((x + 200) / 30);
    if (index < 0) index = 0;
    if (index >= terrainPoints.length - 1) index = terrainPoints.length - 2;
    
    let p1 = terrainPoints[index];
    let p2 = terrainPoints[index + 1];
    if (!p1 || !p2) return 350;
    
    let t = (x - p1.x) / (p2.x - p1.x);
    return p1.y + t * (p2.y - p1.y);
}

function resetGame() {
    generateTerrain();
    truck.x = 150;
    truck.y = getTerrainHeight(truck.x) - 100;
    truck.vx = 0;
    truck.vy = 0;
    truck.angle = 0;
    truck.vAngle = 0;
    score = 0;
    fuel = 100;
    cameraX = 0;
    particles = [];
    playSound('start');
}

// Input Listeners
window.addEventListener('keydown', (e) => {
    initAudio();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; e.preventDefault(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; e.preventDefault(); }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.up = true; e.preventDefault(); }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.down = true; e.preventDefault(); }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
});

// Touch Helper Bindings
function bindTouch(btn, keyName) {
    btn.addEventListener('touchstart', (e) => { initAudio(); keys[keyName] = true; btn.classList.add('active'); e.preventDefault(); });
    btn.addEventListener('touchend', (e) => { keys[keyName] = false; btn.classList.remove('active'); e.preventDefault(); });
    btn.addEventListener('mousedown', (e) => { initAudio(); keys[keyName] = true; btn.classList.add('active'); });
    btn.addEventListener('mouseup', (e) => { keys[keyName] = false; btn.classList.remove('active'); });
    btn.addEventListener('mouseleave', (e) => { keys[keyName] = false; btn.classList.remove('active'); });
}

bindTouch(btnTiltLeft, 'left');
bindTouch(btnTiltRight, 'right');
bindTouch(btnBrake, 'down');
bindTouch(btnGas, 'up');

muteBtn.addEventListener('click', () => {
    initAudio();
    isMuted = !isMuted;
    muteBtn.innerText = isMuted ? '🔇' : '🔊';
});

startBtn.addEventListener('click', () => {
    initAudio();
    resetGame();
    gameState = STATE_PLAYING;
    overlay.classList.add('hidden');
});

// Update Physics Loop
function update() {
    if (gameState !== STATE_PLAYING) return;

    // Fuel Consumption
    fuel -= 0.035;
    if (keys.up) fuel -= 0.02;
    if (fuel <= 0) {
        fuel = 0;
        gameOver('OUT OF FUEL!');
        return;
    }

    // Gravity & Air Resistance
    truck.vy += 0.35;
    truck.vx *= 0.99;
    truck.vAngle *= 0.95;

    // Driving & Tilting forces
    if (keys.up) {
        truck.vx += Math.cos(truck.angle) * 0.3;
        truck.vy += Math.sin(truck.angle) * 0.3;
        if (Math.random() < 0.3) playSound('engine');
    }
    if (keys.down) {
        truck.vx *= 0.92;
    }
    if (keys.left) {
        truck.vAngle -= 0.007;
    }
    if (keys.right) {
        truck.vAngle += 0.007;
    }

    truck.x += truck.vx;
    truck.y += truck.vy;
    truck.angle += truck.vAngle;

    // Terrain Collision & Wheel Suspension simulation
    let groundHeight = getTerrainHeight(truck.x);
    let wheelBaseY = groundHeight - truck.wheelRadius;

    if (truck.y > wheelBaseY) {
        truck.y = wheelBaseY;
        truck.vy = -truck.vy * 0.2; // Bounce damping
        truck.vx *= 0.95; // Ground friction
        
        // Align angle with terrain slope smoothly
        let hAhead = getTerrainHeight(truck.x + 20);
        let hBehind = getTerrainHeight(truck.x - 20);
        let targetAngle = Math.atan2(hAhead - hBehind, 40);
        
        truck.angle += (targetAngle - truck.angle) * 0.2;
        truck.vAngle *= 0.5;
    } else {
        // Air rotation torque helper
        if (keys.left) truck.vAngle -= 0.002;
        if (keys.right) truck.vAngle += 0.002;
    }

    // Check Flip Over / Crash condition
    if (Math.abs(truck.angle) > Math.PI * 0.95 && truck.y >= wheelBaseY - 5) {
        playSound('crash');
        gameOver('TRUCK FLIPPED!');
        return;
    }

    // Score calculation (Distance in meters)
    score = Math.max(score, Math.floor((truck.x - 150) / 10));
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('op_monster_highscore', highScore);
        bestDisplay.innerText = `BEST: ${highScore}m`;
    }
    scoreDisplay.innerText = `DIST: ${score}m`;
    fuelDisplay.innerText = `FUEL: ${Math.ceil(fuel)}%`;

    // Camera Follow
    cameraX = truck.x - 250;

    // Collect Fuel Cans
    for (let can of fuelCans) {
        if (!can.collected) {
            let dist = Math.hypot(truck.x - can.x, truck.y - can.y);
            if (dist < 45) {
                can.collected = true;
                fuel = Math.min(100, fuel + 35);
                playSound('fuel');
            }
        }
    }
}

function gameOver(reason) {
    gameState = STATE_GAMEOVER;
    overlayTitle.innerText = reason;
    overlayDesc.innerText = `You traveled ${score} meters. Try again to conquer the hills!`;
    startBtn.innerText = 'PLAY AGAIN';
    overlay.classList.remove('hidden');
}

// Render Graphics Loop
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-cameraX, 0);

    // Background Sky Gradient / Scenery Elements
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(cameraX, 0, canvas.width, canvas.height);

    // Parallax Mountain Background
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.moveTo(cameraX, 300);
    for (let x = cameraX - 100; x < cameraX + canvas.width + 100; x += 100) {
        let my = 200 + Math.sin(x * 0.001) * 80;
        ctx.lineTo(x, my);
    }
    ctx.lineTo(cameraX + canvas.width + 100, 450);
    ctx.lineTo(cameraX - 100, 450);
    ctx.fill();

    // Draw Terrain Ground
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    if (terrainPoints.length > 0) {
        ctx.moveTo(terrainPoints[0].x, terrainPoints[0].y);
        for (let pt of terrainPoints) {
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.lineTo(terrainPoints[terrainPoints.length - 1].x, 800);
        ctx.lineTo(terrainPoints[0].x, 800);
        ctx.fill();
    }

    // Draw Fuel Cans
    for (let can of fuelCans) {
        if (!can.collected) {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(can.x - 12, can.y - 18, 24, 30);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(can.x - 6, can.y - 10, 12, 14);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(can.x - 4, can.y - 24, 8, 6);
        }
    }

    // Draw Monster Truck
    ctx.save();
    ctx.translate(truck.x, truck.y);
    ctx.rotate(truck.angle);

    // Truck Chassis / Body
    ctx.fillStyle = '#dc2626'; // White Panther Red/Orange accent vibe
    ctx.fillRect(-truck.width / 2, -truck.height - 10, truck.width, truck.height);
    
    // Cabin / Windows
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-truck.width / 4, -truck.height - 25, truck.width / 2, 18);

    // Roll Cage / Details
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(-truck.width / 2, -truck.height - 10, truck.width, truck.height);

    // Giant Wheels
    drawWheel(-truck.wheelDist / 2, truck.height / 2 - 5);
    drawWheel(truck.wheelDist / 2, truck.height / 2 - 5);

    ctx.restore();
    ctx.restore();
}

function drawWheel(wx, wy) {
    ctx.save();
    ctx.translate(wx, wy);
    // Rotate wheel based on distance traveled
    ctx.rotate(truck.x * 0.05);

    // Outer Tire
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, truck.wheelRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    // Rim
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, truck.wheelRadius * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// Main Game Loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Initial setup
generateTerrain();
draw();
requestAnimationFrame(gameLoop);