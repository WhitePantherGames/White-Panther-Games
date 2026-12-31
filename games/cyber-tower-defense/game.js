const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Audio System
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

        if (type === 'shoot') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'hit') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(40, now + 0.15);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'score') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.setValueAtTime(600, now + 0.08);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.linearRampToValueAtTime(50, now + 0.6);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
            osc.start(now);
            osc.stop(now + 0.6);
        } else if (type === 'build') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(500, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        }
    } catch (e) {}
}

// Game State
let gameState = 'START';
let score = 0;
let bestScore = parseInt(localStorage.getItem('cyber_td_best') || '0', 10);
let bytes = 150;
let wave = 1;
let waveTimer = 0;
let enemiesSpawned = 0;
let enemiesPerWave = 10;

const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const bytesEl = document.getElementById('bytes-val');
const waveEl = document.getElementById('wave-val');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

bestEl.textContent = bestScore;

// Core Base
const core = {
    x: 0,
    y: 0,
    radius: 30,
    maxHp: 100,
    hp: 100
};

// Player Character
const player = {
    x: 0,
    y: 0,
    radius: 14,
    speed: 4,
    angle: 0,
    lastShot: 0,
    cooldown: 150
};

let entities = {
    enemies: [],
    turrets: [],
    bullets: [],
    particles: []
};

const keys = {};
const touch = { up: false, down: false, left: false, right: false, shoot: false };

window.addEventListener('keydown', e => {
    initAudio();
    keys[e.code] = true;
    if (e.code === 'Digit1') placeTurret(1);
    if (e.code === 'Digit2') placeTurret(2);
    if (e.code === 'Digit3') placeTurret(3);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

// Touch bindings
function bindTouch(id, prop) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('touchstart', e => { initAudio(); touch[prop] = true; e.preventDefault(); });
    el.addEventListener('touchend', e => { touch[prop] = false; e.preventDefault(); });
}
bindTouch('btn-up', 'up');
bindTouch('btn-down', 'down');
bindTouch('btn-left', 'left');
bindTouch('btn-right', 'right');
bindTouch('btn-shoot', 'shoot');

document.getElementById('btn-t1').addEventListener('click', () => { initAudio(); placeTurret(1); });
document.getElementById('btn-t2').addEventListener('click', () => { initAudio(); placeTurret(2); });
document.getElementById('btn-t3').addEventListener('click', () => { initAudio(); placeTurret(3); });

muteBtn.addEventListener('click', () => {
    initAudio();
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

canvas.addEventListener('click', e => {
    initAudio();
    if (gameState === 'PLAYING') {
        const rect = canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        shootBullet(player.x, player.y, Math.atan2(cy - player.y, cx - player.x), true);
    }
});

function resetGame() {
    score = 0;
    bytes = 150;
    wave = 1;
    enemiesSpawned = 0;
    enemiesPerWave = 10;
    waveTimer = 0;
    core.hp = core.maxHp;
    entities.enemies = [];
    entities.turrets = [];
    entities.bullets = [];
    entities.particles = [];

    core.x = canvas.width / 2;
    core.y = canvas.height / 2;
    player.x = core.x + 60;
    player.y = core.y;
}

function placeTurret(type) {
    if (gameState !== 'PLAYING') return;
    let cost = type === 1 ? 50 : type === 2 ? 80 : 120;
    if (bytes >= cost) {
        bytes -= cost;
        entities.turrets.push({
            x: player.x + (Math.random() - 0.5) * 30,
            y: player.y + (Math.random() - 0.5) * 30,
            type: type,
            range: type === 1 ? 120 : type === 2 ? 180 : 100,
            cooldown: type === 1 ? 40 : type === 2 ? 25 : 15,
            timer: 0,
            hp: 50
        });
        playSound('build');
    }
}

function shootBullet(x, y, angle, isPlayer) {
    entities.bullets.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * 8,
        vy: Math.sin(angle) * 8,
        isPlayer: isPlayer,
        damage: isPlayer ? 25 : 15
    });
    if (isPlayer) playSound('shoot');
}

function spawnEnemy() {
    if (enemiesSpawned >= enemiesPerWave) return;
    enemiesSpawned++;
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(canvas.width, canvas.height);
    const typeRand = Math.random();
    let type = 'normal';
    let hp = 30 + wave * 5;
    let speed = 1.5 + wave * 0.1;
    let color = '#ef4444';

    if (typeRand > 0.7 && wave > 1) {
        type = 'fast';
        speed *= 1.6;
        hp *= 0.6;
        color = '#f59e0b';
    } else if (typeRand > 0.9 && wave > 2) {
        type = 'tank';
        speed *= 0.6;
        hp *= 2.5;
        color = '#a855f7';
    }

    entities.enemies.push({
        x: core.x + Math.cos(angle) * dist,
        y: core.y + Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        hp: hp,
        maxHp: hp,
        speed: speed,
        type: type,
        color: color,
        radius: type === 'tank' ? 16 : 10
    });
}

function addParticles(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        entities.particles.push({
            x: x, y: y,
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

    // Player Movement
    let dx = 0, dy = 0;
    if (keys['ArrowUp'] || keys['KeyW'] || touch.up) dy -= 1;
    if (keys['ArrowDown'] || keys['KeyS'] || touch.down) dy += 1;
    if (keys['ArrowLeft'] || keys['KeyA'] || touch.left) dx -= 1;
    if (keys['ArrowRight'] || keys['KeyD'] || touch.right) dx += 1;

    if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
    }
    player.x += dx * player.speed;
    player.y += dy * player.speed;

    // Bound to canvas
    player.x = Math.max(20, Math.min(canvas.width - 20, player.x));
    player.y = Math.max(20, Math.min(canvas.height - 20, player.y));

    if ((keys['Space'] || touch.shoot) && Date.now() - player.lastShot > player.cooldown) {
        // Shoot towards nearest enemy or forward
        let targetAngle = 0;
        if (entities.enemies.length > 0) {
            let nearest = entities.enemies[0];
            let minDist = Math.hypot(nearest.x - player.x, nearest.y - player.y);
            for (let en of entities.enemies) {
                let d = Math.hypot(en.x - player.x, en.y - player.y);
                if (d < minDist) { minDist = d; nearest = en; }
            }
            targetAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
        }
        shootBullet(player.x, player.y, targetAngle, true);
        player.lastShot = Date.now();
    }

    // Spawning waves
    waveTimer++;
    if (waveTimer > 90 && enemiesSpawned < enemiesPerWave) {
        spawnEnemy();
        waveTimer = 0;
    }
    if (enemiesSpawned >= enemiesPerWave && entities.enemies.length === 0) {
        wave++;
        enemiesSpawned = 0;
        enemiesPerWave += 5;
        bytes += 50;
        playSound('score');
    }

    // Turret Logic
    for (let t of entities.turrets) {
        t.timer++;
        if (t.timer >= t.cooldown) {
            let target = null;
            let minD = t.range;
            for (let en of entities.enemies) {
                let d = Math.hypot(en.x - t.x, en.y - t.y);
                if (d < minD) {
                    minD = d;
                    target = en;
                }
            }
            if (target) {
                shootBullet(t.x, t.y, Math.atan2(target.y - t.y, target.x - t.x), true);
                t.timer = 0;
            }
        }
    }

    // Bullet logic
    for (let i = entities.bullets.length - 1; i >= 0; i--) {
        let b = entities.bullets[i];
        b.x += b.vx;
        b.y += b.vy;

        if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
            entities.bullets.splice(i, 1);
            continue;
        }

        if (b.isPlayer) {
            let hit = false;
            for (let j = entities.enemies.length - 1; j >= 0; j--) {
                let en = entities.enemies[j];
                if (Math.hypot(en.x - b.x, en.y - b.y) < en.radius + 4) {
                    en.hp -= b.damage;
                    addParticles(b.x, b.y, en.color, 4);
                    hit = true;
                    if (en.hp <= 0) {
                        entities.enemies.splice(j, 1);
                        score += en.type === 'tank' ? 30 : 10;
                        bytes += en.type === 'tank' ? 25 : 10;
                        playSound('hit');
                        addParticles(en.x, en.y, en.color, 12);
                    }
                    break;
                }
            }
            if (hit) {
                entities.bullets.splice(i, 1);
            }
        } else {
            if (Math.hypot(core.x - b.x, core.y - b.y) < core.radius) {
                core.hp -= b.damage;
                addParticles(b.x, b.y, '#ef4444', 6);
                playSound('hit');
                entities.bullets.splice(i, 1);
                if (core.hp <= 0) {
                    gameOver();
                }
            }
        }
    }

    // Enemy Logic
    for (let i = entities.enemies.length - 1; i >= 0; i--) {
        let en = entities.enemies[i];
        let angleToCore = Math.atan2(core.y - en.y, core.x - en.x);
        en.x += Math.cos(angleToCore) * en.speed;
        en.y += Math.sin(angleToCore) * en.speed;

        // Damage core on contact
        if (Math.hypot(core.x - en.x, core.y - en.y) < core.radius + en.radius) {
            core.hp -= 0.5;
            if (core.hp <= 0) gameOver();
        }
    }

    // Particles
    for (let i = entities.particles.length - 1; i >= 0; i--) {
        let p = entities.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) entities.particles.splice(i, 1);
    }

    // UI Updates
    scoreEl.textContent = score;
    bytesEl.textContent = bytes;
    waveEl.textContent = wave;
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Grid lines background
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Draw Core
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(core.x, core.y, core.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(core.x, core.y, core.radius - 8, 0, Math.PI * 2);
    ctx.fill();

    // Core HP bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(core.x - 30, core.y + core.radius + 10, 60, 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(core.x - 30, core.y + core.radius + 10, (core.hp / core.maxHp) * 60, 6);

    // Draw Turrets
    for (let t of entities.turrets) {
        ctx.fillStyle = t.type === 1 ? '#22c55e' : t.type === 2 ? '#38bdf8' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Draw Player
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Draw Bullets
    for (let b of entities.bullets) {
        ctx.fillStyle = b.isPlayer ? '#38bdf8' : '#ef4444';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw Enemies
    for (let en of entities.enemies) {
        ctx.fillStyle = en.color;
        ctx.shadowColor = en.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // Draw Particles
    for (let p of entities.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

function gameOver() {
    gameState = 'GAMEOVER';
    playSound('gameover');
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('cyber_td_best', bestScore);
        bestEl.textContent = bestScore;
    }

    overlay.style.display = 'flex';
    overlay.querySelector('h1').textContent = 'SYSTEM COMPROMISED';
    overlay.querySelector('p').textContent = `Final Score: ${score} | Waves Survived: ${wave}`;
    startBtn.textContent = 'REBOOT SYSTEM';
}

startBtn.addEventListener('click', () => {
    initAudio();
    overlay.style.display = 'none';
    resetGame();
    gameState = 'PLAYING';
});

function loop() {
    update();
    render();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
