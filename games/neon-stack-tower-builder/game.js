const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const currentScoreEl = document.getElementById('current-score');
const bestScoreEl = document.getElementById('best-score');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const gameTitle = document.getElementById('game-title');
const instructions = document.getElementById('instructions');
const muteBtn = document.getElementById('mute-btn');

let audioCtx = null;
let isMuted = false;
let score = 0;
let bestScore = localStorage.getItem('neon_stack_best') || 0;
bestScoreEl.textContent = bestScore;

let gameState = 'IDLE'; // IDLE, PLAYING, GAMEOVER
let cameraY = 0;
let targetCameraY = 0;

const blockWidth = 120;
const blockHeight = 24;
let stack = [];
let currentBlock = null;
let particles = [];
let floatingTexts = [];

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    if (isMuted || !audioCtx) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'drop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'score') {
        osc.type = 'triangle';
        const note = 440 * Math.pow(2, (stack.length % 12) / 12);
        osc.frequency.setValueAtTime(note, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'perfect') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.4);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    }
}

function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Block {
    constructor(x, y, width, height, color, isMoving = false) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.isMoving = isMoving;
        this.dir = 1;
        this.speed = 3.5;
        this.vx = 0;
        this.vy = 0;
        this.falling = false;
    }

    update() {
        if (this.isMoving) {
            this.x += this.speed * this.dir;
            const minX = canvas.width / 2 - 180;
            const maxX = canvas.width / 2 + 180 - this.width;
            if (this.x < minX || this.x > maxX) {
                this.dir *= -1;
                this.x = Math.max(minX, Math.min(maxX, this.x));
            }
        } else if (this.falling) {
            this.vy += 0.6;
            this.y += this.vy;
            this.x += this.vx;
        }
    }

    draw() {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y - cameraY, this.width, this.height);
        
        // Inner glossy highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(this.x, this.y - cameraY, this.width, 4);
        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.alpha = 1;
        this.decay = Math.random() * 0.03 + 0.02;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.1;
        this.alpha -= this.decay;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y - cameraY, 4, 4);
        ctx.restore();
    }
}

class FloatingText {
    constructor(text, x, y, color) {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.alpha = 1;
    }
    update() {
        this.y -= 1;
        this.alpha -= 0.02;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.textAlign = 'center';
        ctx.fillText(this.text, this.x, this.y - cameraY);
        ctx.restore();
    }
}

function getColor(index) {
    const colors = ['#38bdf8', '#22c55e', '#eab308', '#ec4899', '#a855f7', '#06b6d4'];
    return colors[index % colors.length];
}

function startGame() {
    initAudio();
    score = 0;
    currentScoreEl.textContent = score;
    stack = [];
    particles = [];
    floatingTexts = [];
    cameraY = 0;
    targetCameraY = 0;

    // Base block
    const baseWidth = 140;
    const baseX = canvas.width / 2 - baseWidth / 2;
    const baseY = canvas.height - 100;
    stack.push(new Block(baseX, baseY, baseWidth, blockHeight, '#38bdf8', false));

    spawnNextBlock();
    gameState = 'PLAYING';
    overlay.classList.add('hidden');
}

function spawnNextBlock() {
    const lastBlock = stack[stack.length - 1];
    const newY = lastBlock.y - blockHeight;
    const newWidth = lastBlock.width;
    const startX = canvas.width / 2 - 180;
    const color = getColor(stack.length);
    currentBlock = new Block(startX, newY, newWidth, blockHeight, color, true);
    
    // Speed increases slightly with score
    currentBlock.speed = 3.5 + Math.min(4, score * 0.15);
}

function dropBlock() {
    if (gameState !== 'PLAYING' || !currentBlock || !currentBlock.isMoving) return;

    currentBlock.isMoving = false;
    playSound('drop');

    const lastBlock = stack[stack.length - 1];
    const diff = currentBlock.x - lastBlock.x;
    const absDiff = Math.abs(diff);

    if (absDiff >= currentBlock.width) {
        // Complete miss
        currentBlock.falling = true;
        currentBlock.vx = currentBlock.dir * 2;
        playSound('gameover');
        gameOver();
        return;
    }

    // Check for perfect placement
    if (absDiff < 4) {
        currentBlock.x = lastBlock.x;
        currentBlock.width = lastBlock.width;
        playSound('perfect');
        createParticles(currentBlock.x + currentBlock.width / 2, currentBlock.y, currentBlock.color);
        floatingTexts.push(new FloatingText('PERFECT!', currentBlock.x + currentBlock.width / 2, currentBlock.y - 10, '#22c55e'));
        score += 2;
    } else {
        // Trim block
        playSound('score');
        if (diff > 0) {
            // Cut right overhang
            const cutWidth = diff;
            const debris = new Block(currentBlock.x + currentBlock.width - cutWidth, currentBlock.y, cutWidth, blockHeight, currentBlock.color);
            debris.falling = true;
            debris.vx = 2;
            stack.push(debris);
            currentBlock.width -= cutWidth;
        } else {
            // Cut left overhang
            const cutWidth = -diff;
            const debris = new Block(currentBlock.x, currentBlock.y, cutWidth, blockHeight, currentBlock.color);
            debris.falling = true;
            debris.vx = -2;
            stack.push(debris);
            currentBlock.x = lastBlock.x;
            currentBlock.width -= cutWidth;
        }
        createParticles(currentBlock.x + currentBlock.width / 2, currentBlock.y, currentBlock.color);
        score += 1;
    }

    currentScoreEl.textContent = score;
    if (score > bestScore) {
        bestScore = score;
        bestScoreEl.textContent = bestScore;
        localStorage.setItem('neon_stack_best', bestScore);
    }

    stack.push(currentBlock);
    
    // Adjust camera target
    if (stack.length > 5) {
        targetCameraY += blockHeight;
    }

    spawnNextBlock();
}

function createParticles(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function gameOver() {
    gameState = 'GAMEOVER';
    gameTitle.textContent = 'GAME OVER';
    instructions.textContent = `Final Score: ${score}`;
    startBtn.textContent = 'PLAY AGAIN';
    overlay.classList.remove('hidden');
}

function handleInput(e) {
    if (e.target.id === 'mute-btn' || e.target.id === 'back-link' || e.target.closest('header')) return;
    if (e.type === 'keydown' && e.code !== 'Space') return;
    
    if (e.cancelable) e.preventDefault();

    if (gameState === 'PLAYING') {
        dropBlock();
    } else if (gameState === 'IDLE' || gameState === 'GAMEOVER') {
        if (e.type === 'touchstart' || e.code === 'Space' || e.target === startBtn) {
            startGame();
        }
    }
}

window.addEventListener('keydown', handleInput);
window.addEventListener('touchstart', handleInput, { passive: false });
window.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
    handleInput(e);
});

startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
});

muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

function update() {
    // Smooth camera interpolation
    cameraY += (targetCameraY - cameraY) * 0.1;

    if (currentBlock) {
        currentBlock.update();
    }

    for (let i = stack.length - 1; i >= 0; i--) {
        stack[i].update();
        if (stack[i].falling && stack[i].y - cameraY > canvas.height + 100) {
            stack.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].alpha <= 0) {
            particles.splice(i, 1);
        }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        floatingTexts[i].update();
        if (floatingTexts[i].alpha <= 0) {
            floatingTexts.splice(i, 1);
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background grid lines for neon cyber feel
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    const offsetY = -(cameraY % gridSize);
    for (let y = offsetY; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Draw stack
    for (let block of stack) {
        block.draw();
    }

    // Draw current active moving block
    if (currentBlock && gameState === 'PLAYING') {
        currentBlock.draw();
    }

    // Draw particles
    for (let p of particles) {
        p.draw();
    }

    // Draw floating texts
    for (let ft of floatingTexts) {
        ft.draw();
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
