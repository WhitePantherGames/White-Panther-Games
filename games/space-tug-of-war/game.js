const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startBtn = document.getElementById('start-btn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const muteBtn = document.getElementById('mute-btn');
const scoreP1El = document.getElementById('score-p1');
const scoreP2El = document.getElementById('score-p2');
const touchP1 = document.getElementById('touch-p1');
const touchP2 = document.getElementById('touch-p2');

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
    
    if (type === 'pull1') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
    } else if (type === 'pull2') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
    } else if (type === 'score') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.setValueAtTime(450, now + 0.1);
        osc.frequency.setValueAtTime(600, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.6);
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

let gameRunning = false;
let scoreP1 = 0;
let scoreP2 = 0;
let cargoPos = 0; // -1 to 1 (0 is center)
let cargoVel = 0;

const PULL_STRENGTH = 0.08;
const DRAG = 0.92;
const WIN_THRESHOLD = 0.85;

let stars = [];
for (let i = 0; i < 50; i++) {
    stars.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 2,
        speed: Math.random() * 0.002 + 0.0005
    });
}

function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function startGame() {
    initAudio();
    scoreP1 = 0;
    scoreP2 = 0;
    scoreP1El.textContent = scoreP1;
    scoreP2El.textContent = scoreP2;
    overlay.classList.add('hidden');
    resetRound();
    gameRunning = true;
}

function resetRound() {
    cargoPos = 0;
    cargoVel = 0;
}

function triggerPull(player) {
    if (!gameRunning) return;
    initAudio();
    if (player === 1) {
        cargoVel -= PULL_STRENGTH;
        playSound('pull1');
    } else {
        cargoVel += PULL_STRENGTH;
        playSound('pull2');
    }
}

window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'a' || key === 's') {
        triggerPull(1);
    } else if (key === 'l' || key === 'k' || key === ';') {
        triggerPull(2);
    }
});

touchP1.addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerPull(1);
});

touchP2.addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerPull(2);
});

startBtn.addEventListener('click', startGame);

function update() {
    if (!gameRunning) return;

    cargoVel *= DRAG;
    cargoPos += cargoVel;

    if (cargoPos <= -WIN_THRESHOLD) {
        scoreP1++;
        scoreP1El.textContent = scoreP1;
        playSound('score');
        checkWinCondition();
    } else if (cargoPos >= WIN_THRESHOLD) {
        scoreP2++;
        scoreP2El.textContent = scoreP2;
        playSound('score');
        checkWinCondition();
    }
}

function checkWinCondition() {
    if (scoreP1 >= 5 || scoreP2 >= 5) {
        gameRunning = false;
        playSound('gameover');
        overlayTitle.textContent = scoreP1 >= 5 ? 'PLAYER 1 WINS!' : 'PLAYER 2 WINS!';
        overlayDesc.textContent = `Final Score: P1 [${scoreP1}] - P2 [${scoreP2}]`;
        startBtn.textContent = 'PLAY AGAIN';
        overlay.classList.remove('hidden');
    } else {
        resetRound();
    }
}

function draw() {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw stars
    ctx.fillStyle = '#ffffff';
    stars.forEach(star => {
        star.x -= star.speed;
        if (star.x < 0) star.x = 1;
        ctx.globalAlpha = star.size / 2;
        ctx.fillRect(star.x * canvas.width, star.y * canvas.height, star.size, star.size);
    });
    ctx.globalAlpha = 1.0;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const trackWidth = canvas.width * 0.75;

    // Draw anchor stations
    // P1 Base (Left)
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - trackWidth/2 - 20, cy - 40, 20, 80);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - trackWidth/2 - 15, cy - 30, 10, 60);

    // P2 Base (Right)
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx + trackWidth/2, cy - 40, 20, 80);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + trackWidth/2 + 5, cy - 30, 10, 60);

    // Draw rope
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(cx - trackWidth/2, cy);
    ctx.lineTo(cx + trackWidth/2, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center marker
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 2, cy - 20, 4, 40);

    // Draw Cargo Ship
    const shipX = cx + (cargoPos * (trackWidth / 2));
    
    ctx.save();
    ctx.translate(shipX, cy);
    
    // Ship Body
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.lineTo(20, 0);
    ctx.lineTo(-20, 12);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();

    // Glowing core
    ctx.fillStyle = cargoVel < 0 ? '#38bdf8' : (cargoVel > 0 ? '#ef4444' : '#22c55e');
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();