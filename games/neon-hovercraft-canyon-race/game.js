const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    const wrapper = document.getElementById('canvas-wrapper');
    canvas.width = wrapper.clientWidth;
    canvas.height = wrapper.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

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

    if (type === 'start') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'collect') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.setValueAtTime(800, now + 0.08);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'hit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(30, now + 0.4);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    }
}

const muteBtn = document.getElementById('mute-btn');
muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const scoreDisplay = document.getElementById('score-display');
const bestDisplay = document.getElementById('best-display');

let highScore = localStorage.getItem('nhcr_highscore') || 0;
bestDisplay.textContent = highScore;

let gameState = 'START';
let score = 0;
let speed = 5;
let baseSpeed = 5;

const hovercraft = {
    x: canvas.width / 2,
    y: canvas.height - 120,
    width: 40,
    height: 60,
    dx: 0,
    speed: 7
};

let canyonOffset = 0;
let canyonWidth = 240;
let obstacles = [];
let particles = [];

const keys = { left: false, right: false };

window.addEventListener('keydown', e => {
    initAudio();
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
});

window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
});

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');

['touchstart', 'mousedown'].forEach(evt => {
    btnLeft.addEventListener(evt, e => { initAudio(); keys.left = true; e.preventDefault(); });
    btnRight.addEventListener(evt, e => { initAudio(); keys.right = true; e.preventDefault(); });
});

['touchend', 'mouseup', 'mouseleave'].forEach(evt => {
    btnLeft.addEventListener(evt, e => { keys.left = false; e.preventDefault(); });
    btnRight.addEventListener(evt, e => { keys.right = false; e.preventDefault(); });
});

function startGame() {
    initAudio();
    playSound('start');
    gameState = 'PLAYING';
    score = 0;
    speed = baseSpeed;
    canyonWidth = Math.min(canvas.width * 0.7, 300);
    canyonOffset = canvas.width / 2 - canyonWidth / 2;
    hovercraft.x = canvas.width / 2;
    hovercraft.y = canvas.height - 120;
    obstacles = [];
    particles = [];
    overlay.style.display = 'none';
}

startBtn.addEventListener('click', startGame);

function spawnObstacle() {
    const typeRand = Math.random();
    let type = 'obstacle';
    if (typeRand < 0.3) type = 'coin';

    const currentCenter = canyonOffset + canyonWidth / 2;
    const spawnWidth = canyonWidth - 60;
    const x = canyonOffset + 30 + Math.random() * (spawnWidth - 40);

    obstacles.push({
        x: x,
        y: -50,
        width: type === 'coin' ? 25 : 45,
        height: type === 'coin' ? 25 : 35,
        type: type
    });
}

let spawnTimer = 0;

function update() {
    if (gameState !== 'PLAYING') return;

    score += 1;
    scoreDisplay.textContent = Math.floor(score / 10);

    speed = baseSpeed + Math.floor(score / 500);

    if (keys.left) hovercraft.x -= hovercraft.speed;
    if (keys.right) hovercraft.x += hovercraft.speed;

    canyonOffset += (Math.sin(score * 0.02) * 2.5);
    const minOffset = 20;
    const maxOffset = canvas.width - canyonWidth - 20;
    if (canyonOffset < minOffset) canyonOffset = minOffset;
    if (canyonOffset > maxOffset) canyonOffset = maxOffset;

    if (hovercraft.x < canyonOffset) {
        hovercraft.x = canyonOffset;
        triggerGameOver();
    }
    if (hovercraft.x + hovercraft.width > canyonOffset + canyonWidth) {
        hovercraft.x = canyonOffset + canyonWidth - hovercraft.width;
        triggerGameOver();
    }

    spawnTimer++;
    if (spawnTimer > Math.max(30, 70 - Math.floor(score / 200))) {
        spawnObstacle();
        spawnTimer = 0;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        obs.y += speed;

        if (
            hovercraft.x < obs.x + obs.width &&
            hovercraft.x + hovercraft.width > obs.x &&
            hovercraft.y < obs.y + obs.height &&
            hovercraft.y + hovercraft.height > obs.y
        ) {
            if (obs.type === 'coin') {
                playSound('collect');
                score += 150;
                for(let p=0; p<8; p++) {
                    particles.push({
                        x: obs.x + obs.width/2,
                        y: obs.y + obs.height/2,
                        dx: (Math.random() - 0.5) * 6,
                        dy: (Math.random() - 0.5) * 6,
                        color: '#38bdf8',
                        life: 20
                    });
                }
                obstacles.splice(i, 1);
            } else {
                playSound('hit');
                triggerGameOver();
            }
        } else if (obs.y > canvas.height) {
            obstacles.splice(i, 1);
        }
    }

    if (Math.random() < 0.4) {
        particles.push({
            x: hovercraft.x + hovercraft.width / 2 + (Math.random() - 0.5) * 20,
            y: hovercraft.y + hovercraft.height,
            dx: (Math.random() - 0.5) * 1,
            dy: 2 + Math.random() * 2,
            color: '#22c55e',
            life: 15
        });
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        let pt = particles[i];
        pt.x += pt.dx;
        pt.y += pt.dy;
        pt.life--;
        if (pt.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function triggerGameOver() {
    gameState = 'GAMEOVER';
    const finalScore = Math.floor(score / 10);
    if (finalScore > highScore) {
        highScore = finalScore;
        localStorage.setItem('nhcr_highscore', highScore);
        bestDisplay.textContent = highScore;
    }
    overlayTitle.textContent = 'CRASH!';
    overlayDesc.textContent = `Score: ${finalScore} | Best: ${highScore}`;
    startBtn.textContent = 'PLAY AGAIN';
    overlay.style.display = 'flex';
}

function draw() {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let y = (score * speed) % 40; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(canyonOffset, y);
        ctx.lineTo(canyonOffset + canyonWidth, y);
        ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canyonOffset, canvas.height);
    ctx.fillRect(canyonOffset + canyonWidth, 0, canvas.width - (canyonOffset + canyonWidth), canvas.height);

    ctx.shadowBlur = 15;
    ctx.shadowColor = '#38bdf8';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(canyonOffset, 0);
    ctx.lineTo(canyonOffset, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(canyonOffset + canyonWidth, 0);
    ctx.lineTo(canyonOffset + canyonWidth, canvas.height);
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (let obs of obstacles) {
        if (obs.type === 'coin') {
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#38bdf8';
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(obs.x + obs.width/2, obs.y + obs.height/2, obs.width/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        } else {
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ef4444';
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.shadowBlur = 0;
        }
    }

    for (let pt of particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 4, 4);
    }

    ctx.shadowBlur = 15;
    ctx.shadowColor = '#22c55e';
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(hovercraft.x + hovercraft.width / 2, hovercraft.y);
    ctx.lineTo(hovercraft.x + hovercraft.width, hovercraft.y + hovercraft.height);
    ctx.lineTo(hovercraft.x, hovercraft.y + hovercraft.height);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);