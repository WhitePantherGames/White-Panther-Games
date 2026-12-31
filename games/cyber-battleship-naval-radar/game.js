const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score-val');
const ammoEl = document.getElementById('ammo-val');
const bestEl = document.getElementById('best-val');
const muteBtn = document.getElementById('mute-btn');
const overlay = document.getElementById('overlay');
const overlayContent = document.getElementById('overlay-content');
const startBtn = document.getElementById('start-btn');
const touchFireBtn = document.getElementById('touch-fire-btn');
const touchReloadBtn = document.getElementById('touch-reload-btn');

let score = 0;
let bestScore = localStorage.getItem('cyber_battleship_best') || 0;
bestEl.textContent = bestScore;

let ammo = 5;
const maxAmmo = 5;
let isPlaying = false;
let isMuted = false;
let audioCtx = null;

let radarAngle = 0;
const gridCells = 8;
const cellSize = canvas.width / gridCells;

let enemies = [];
let explosions = [];
let floatingTexts = [];

let crosshair = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    active: true
};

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
    
    if (type === 'sonar') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.3);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'shoot') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.2);
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'hit') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.setValueAtTime(400, now + 0.05);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'miss') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(80, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.6);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
    } else if (type === 'reload') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.15);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
    }
}

class Enemy {
    constructor() {
        this.gridX = Math.floor(Math.random() * (gridCells - 2)) + 1;
        this.gridY = Math.floor(Math.random() * (gridCells - 2)) + 1;
        this.size = Math.floor(Math.random() * 2) + 2; // 2 or 3 cells long
        this.orientation = Math.random() < 0.5 ? 'H' : 'V';
        this.health = this.size;
        this.revealedTimer = 0;
    }
    
    getCoords() {
        let coords = [];
        for (let i = 0; i < this.size; i++) {
            let cx = this.orientation === 'H' ? this.gridX + i : this.gridX;
            let cy = this.orientation === 'V' ? this.gridY + i : this.gridY;
            coords.push({x: cx, y: cy});
        }
        return coords;
    }
}

function spawnEnemy() {
    if (enemies.length >= 3) return;
    let newEn;
    let safe = false;
    let attempts = 0;
    while (!safe && attempts < 50) {
        newEn = new Enemy();
        safe = true;
        let coords = newEn.getCoords();
        for (let en of enemies) {
            let existingCoords = en.getCoords();
            for (let c1 of coords) {
                for (let c2 of existingCoords) {
                    if (c1.x === c2.x && c1.y === c2.y) safe = false;
                }
            }
        }
        attempts++;
    }
    if (safe) enemies.push(newEn);
}

function startGame() {
    initAudio();
    playSound('sonar');
    score = 0;
    ammo = maxAmmo;
    scoreEl.textContent = score;
    ammoEl.textContent = ammo;
    enemies = [];
    explosions = [];
    floatingTexts = [];
    isPlaying = true;
    overlay.style.opacity = '0';
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
    
    spawnEnemy();
    spawnEnemy();
}

function gameOver() {
    isPlaying = false;
    playSound('gameover');
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('cyber_battleship_best', bestScore);
        bestEl.textContent = bestScore;
    }
    overlayContent.innerHTML = `
        <h1>CORE BREACHED</h1>
        <p>Your tactical radar grid was overwhelmed.<br>Final Score: <strong>${score}</strong></p>
        <button id="start-btn" onclick="startGame()">RE-INITIALIZE</button>
    `;
    overlay.style.display = 'flex';
    setTimeout(() => { overlay.style.opacity = '1'; }, 10);
}

function fireStrike() {
    if (!isPlaying || ammo <= 0) {
        if (ammo <= 0) playSound('miss');
        return;
    }
    
    ammo--;
    ammoEl.textContent = ammo;
    playSound('shoot');
    
    let targetGridX = Math.floor(crosshair.x / cellSize);
    let targetGridY = Math.floor(crosshair.y / cellSize);
    
    let hitAny = false;
    for (let i = enemies.length - 1; i >= 0; i--) {
        let en = enemies[i];
        let coords = en.getCoords();
        for (let c of coords) {
            if (c.x === targetGridX && c.y === targetGridY) {
                hitAny = true;
                en.health--;
                en.revealedTimer = 180;
                explosions.push({x: crosshair.x, y: crosshair.y, radius: 10, maxRadius: 40, alpha: 1, color: '#22c55e'});
                floatingTexts.push({text: 'HIT!', x: crosshair.x, y: crosshair.y, alpha: 1, color: '#22c55e'});
                playSound('hit');
                
                if (en.health <= 0) {
                    score += en.size * 150;
                    scoreEl.textContent = score;
                    floatingTexts.push({text: '+' + (en.size * 150), x: crosshair.x, y: crosshair.y - 20, alpha: 1, color: '#38bdf8'});
                    enemies.splice(i, 1);
                    spawnEnemy();
                }
                break;
            }
        }
    }
    
    if (!hitAny) {
        explosions.push({x: crosshair.x, y: crosshair.y, radius: 5, maxRadius: 30, alpha: 1, color: '#ef4444'});
        floatingTexts.push({text: 'MISS', x: crosshair.x, y: crosshair.y, alpha: 1, color: '#ef4444'});
        playSound('miss');
    }
    
    if (ammo <= 0 && enemies.length > 0) {
        // auto reload check penalty or warning
    }
}

function reloadAmmo() {
    if (!isPlaying) return;
    ammo = maxAmmo;
    ammoEl.textContent = ammo;
    playSound('reload');
    floatingTexts.push({text: 'RELOADED', x: canvas.width / 2, y: canvas.height / 2, alpha: 1, color: '#38bdf8'});
}

// Mouse & Touch Interaction
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    crosshair.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    crosshair.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});

canvas.addEventListener('click', () => {
    if (isPlaying) fireStrike();
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    if (e.touches.length > 0) {
        crosshair.x = (e.touches[0].clientX - rect.left) * (canvas.width / rect.width);
        crosshair.y = (e.touches[0].clientY - rect.top) * (canvas.height / rect.height);
    }
}, {passive: false});

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    if (e.touches.length > 0) {
        crosshair.x = (e.touches[0].clientX - rect.left) * (canvas.width / rect.width);
        crosshair.y = (e.touches[0].clientY - rect.top) * (canvas.height / rect.height);
    }
    if (isPlaying) fireStrike();
}, {passive: false});

window.addEventListener('keydown', (e) => {
    if (!isPlaying) return;
    if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        fireStrike();
    } else if (e.code === 'KeyR') {
        reloadAmmo();
    } else if (e.code === 'ArrowLeft') {
        crosshair.x = Math.max(0, crosshair.x - cellSize);
    } else if (e.code === 'ArrowRight') {
        crosshair.x = Math.min(canvas.width, crosshair.x + cellSize);
    } else if (e.code === 'ArrowUp') {
        crosshair.y = Math.max(0, crosshair.y - cellSize);
    } else if (e.code === 'ArrowDown') {
        crosshair.y = Math.min(canvas.height, crosshair.y + cellSize);
    }
});

touchFireBtn.addEventListener('click', () => fireStrike());
touchReloadBtn.addEventListener('click', () => reloadAmmo());
startBtn.addEventListener('click', () => startGame());

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Game Loop
function update() {
    if (!isPlaying) return;
    
    radarAngle += 0.02;
    
    // Update enemies / spawn logic
    if (Math.random() < 0.005 && enemies.length < 4) {
        spawnEnemy();
    }
    
    for (let en of enemies) {
        if (en.revealedTimer > 0) en.revealedTimer--;
    }
    
    // Explosions update
    for (let i = explosions.length - 1; i >= 0; i--) {
        let ex = explosions[i];
        ex.radius += 1.5;
        ex.alpha -= 0.03;
        if (ex.alpha <= 0) explosions.splice(i, 1);
    }
    
    // Floating text update
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ft.y -= 0.8;
        ft.alpha -= 0.02;
        if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw Grid Background
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= gridCells; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, canvas.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
    }
    
    // Draw Radar Sweep Line
    let centerX = canvas.width / 2;
    let centerY = canvas.height / 2;
    let sweepX = centerX + Math.cos(radarAngle) * canvas.width;
    let sweepY = centerY + Math.sin(radarAngle) * canvas.height;
    
    let gradient = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, canvas.width / 2);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, canvas.width / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(sweepX, sweepY);
    ctx.stroke();

    // Draw Revealed Enemy Ships
    for (let en of enemies) {
        if (en.revealedTimer > 0) {
            let coords = en.getCoords();
            ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 2;
            for (let c of coords) {
                ctx.fillRect(c.x * cellSize + 2, c.y * cellSize + 2, cellSize - 4, cellSize - 4);
                ctx.strokeRect(c.x * cellSize + 2, c.y * cellSize + 2, cellSize - 4, cellSize - 4);
            }
        }
    }

    // Draw Explosions
    for (let ex of explosions) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ex.alpha);
        ctx.strokeStyle = ex.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // Draw Crosshair
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(crosshair.x, crosshair.y, 16, 0, Math.PI * 2);
    ctx.moveTo(crosshair.x - 22, crosshair.y);
    ctx.lineTo(crosshair.x - 8, crosshair.y);
    ctx.moveTo(crosshair.x + 8, crosshair.y);
    ctx.lineTo(crosshair.x + 22, crosshair.y);
    ctx.moveTo(crosshair.x, crosshair.y - 22);
    ctx.lineTo(crosshair.x, crosshair.y - 8);
    ctx.moveTo(crosshair.x, crosshair.y + 8);
    ctx.lineTo(crosshair.x, crosshair.y + 22);
    ctx.stroke();

    // Draw Floating Texts
    for (let ft of floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
