const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const hpEl = document.getElementById('hp-val');
const overlay = document.getElementById('overlay');
const overlayContent = document.getElementById('overlay-content');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');
const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');

let width, height;
let audioCtx = null;
let isMuted = false;

// Game state variables
let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let highScore = localStorage.getItem('meteor_shield_highscore') || 0;
let planetHP = 100;
let shieldAngle = 0;
let shieldArc = Math.PI / 3; // 60 degrees
let shieldRadius = 60;
let planetRadius = 35;

let meteors = [];
let particles = [];
let stars = [];

let spawnTimer = 0;
let spawnInterval = 90; // frames
let gameSpeed = 1;

let keys = { left: false, right: false };
let touch = { left: false, right: false };

bestEl.textContent = highScore;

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
        
        if (type === 'block') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'hit') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        } else if (type === 'score') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.linearRampToValueAtTime(50, now + 0.6);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
            osc.start(now);
            osc.stop(now + 0.6);
        }
    } catch (e) {
        console.error(e);
    }
}

function resize() {
    width = canvas.parentElement.clientWidth;
    height = canvas.parentElement.clientHeight;
    canvas.width = width;
    canvas.height = height;
}

window.addEventListener('resize', resize);
resize();

// Generate background stars
for (let i = 0; i < 60; i++) {
    stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2,
        alpha: Math.random()
    });
}

function resetGame() {
    score = 0;
    planetHP = 100;
    shieldAngle = 0;
    meteors = [];
    particles = [];
    spawnTimer = 0;
    spawnInterval = 90;
    gameSpeed = 1;
    scoreEl.textContent = score;
    hpEl.textContent = planetHP;
}

function startGame() {
    initAudio();
    resetGame();
    gameState = 'PLAYING';
    overlay.style.opacity = '0';
    setTimeout(() => {
        overlay.style.display = 'none';
    }, 300);
}

function triggerGameOver() {
    gameState = 'GAMEOVER';
    playSound('gameover');
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('meteor_shield_highscore', highScore);
        bestEl.textContent = highScore;
    }
    
    overlayContent.innerHTML = `
        <h2>GAME OVER</h2>
        <p>Your planet was overwhelmed!</p>
        <p>Final Score: <strong>${score}</strong></p>
        <button id="start-btn" class="btn">PLAY AGAIN</button>
    `;
    overlay.style.display = 'flex';
    setTimeout(() => overlay.style.opacity = '1', 10);
    document.getElementById('start-btn').addEventListener('click', startGame);
}

startBtn.addEventListener('click', startGame);

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

// Input listeners
window.addEventListener('keydown', (e) => {
    initAudio();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});

function addTouchHandlers(btn, prop) {
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        initAudio();
        touch[prop] = true;
        btn.classList.add('active');
    });
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        touch[prop] = false;
        btn.classList.remove('active');
    });
    btn.addEventListener('mousedown', (e) => {
        initAudio();
        touch[prop] = true;
        btn.classList.add('active');
    });
    btn.addEventListener('mouseup', (e) => {
        touch[prop] = false;
        btn.classList.remove('active');
    });
    btn.addEventListener('mouseleave', () => {
        touch[prop] = false;
        btn.classList.remove('active');
    });
}

addTouchHandlers(leftBtn, 'left');
addTouchHandlers(rightBtn, 'right');

function spawnMeteor() {
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = Math.max(width, height) * 0.7;
    const cx = width / 2;
    const cy = height / 2;
    
    const x = cx + Math.cos(angle) * spawnDist;
    const y = cy + Math.sin(angle) * spawnDist;
    
    // Aim generally towards the center with slight offset
    const targetOffsetAngle = angle + Math.PI + (Math.random() - 0.5) * 0.5;
    const speed = (1.5 + Math.random() * 1.5) * gameSpeed;
    
    const radius = 10 + Math.random() * 12;
    
    meteors.push({
        x: x,
        y: y,
        vx: Math.cos(targetOffsetAngle) * speed,
        vy: Math.sin(targetOffsetAngle) * speed,
        radius: radius,
        hp: Math.ceil(radius / 8)
    });
}

function createParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: 0.02 + Math.random() * 0.03,
            color: color,
            size: 2 + Math.random() * 2
        });
    }
}

function update() {
    if (gameState !== 'PLAYING') return;

    // Shield rotation
    const rotSpeed = 0.08;
    if (keys.left || touch.left) shieldAngle -= rotSpeed;
    if (keys.right || touch.right) shieldAngle += rotSpeed;

    // Spawning
    spawnTimer++;
    if (spawnTimer >= spawnInterval) {
        spawnTimer = 0;
        spawnMeteor();
        // Gradually increase difficulty
        if (spawnInterval > 35) spawnInterval -= 1;
        gameSpeed += 0.002;
    }

    const cx = width / 2;
    const cy = height / 2;

    // Update meteors
    for (let i = meteors.length - 1; i >= 0; i--) {
        let m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;

        const dx = m.x - cx;
        const dy = m.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Check collision with shield
        if (dist <= shieldRadius + m.radius && dist >= planetRadius) {
            let meteorAngle = Math.atan2(dy, dx);
            
            // Normalize angle diff
            let angleDiff = (meteorAngle - shieldAngle + Math.PI * 3) % (Math.PI * 2) - Math.PI;
            
            if (Math.abs(angleDiff) <= shieldArc / 2) {
                // Blocked!
                playSound('block');
                createParticles(m.x, m.y, '#38bdf8', 10);
                
                // Bounce back
                m.vx *= -1.2;
                m.vy *= -1.2;
                m.x += m.vx * 2;
                m.y += m.vy * 2;
                
                score += 10;
                scoreEl.textContent = score;
                playSound('score');
                continue;
            }
        }

        // Check collision with planet core
        if (dist <= planetRadius + m.radius) {
            playSound('hit');
            createParticles(m.x, m.y, '#ef4444', 15);
            planetHP -= 20;
            if (planetHP < 0) planetHP = 0;
            hpEl.textContent = planetHP;

            meteors.splice(i, 1);

            if (planetHP <= 0) {
                triggerGameOver();
                return;
            }
            continue;
        }

        // Remove out-of-bounds escaped meteors (going away after bounce)
        if (dist > Math.max(width, height)) {
            meteors.splice(i, 1);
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

function draw() {
    ctx.clearRect(0, 0, width, height);

    // Draw stars
    ctx.fillStyle = '#ffffff';
    for (let s of stars) {
        ctx.globalAlpha = s.alpha;
        ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    const cx = width / 2;
    const cy = height / 2;

    // Draw planet
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, planetRadius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(cx - 10, cy - 10, 5, cx, cy, planetRadius);
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.restore();

    // Draw Shield
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, shieldRadius, shieldAngle - shieldArc / 2, shieldAngle + shieldArc / 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 20;
    ctx.stroke();
    
    // Inner glow aura for shield
    ctx.beginPath();
    ctx.arc(cx, cy, shieldRadius - 2, shieldAngle - shieldArc / 2, shieldAngle + shieldArc / 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();

    // Draw meteors
    for (let m of meteors) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        const mGrad = ctx.createRadialGradient(m.x - 3, m.y - 3, 2, m.x, m.y, m.radius);
        mGrad.addColorStop(0, '#f97316');
        mGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = mGrad;
        ctx.shadowColor = '#ea580c';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
    }

    // Draw particles
    for (let p of particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);