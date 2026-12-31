class SoundManager {
    constructor() {
        this.ctx = null;
        this.muted = false;
    }
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        } else if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }
    playTone(freq, type, duration, vol = 0.1) {
        if (this.muted || !this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(vol, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch(e) {}
    }
    playPlace() { this.playTone(320, 'sine', 0.15, 0.15); }
    playClear() {
        if (this.muted || !this.ctx) return;
        [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
            setTimeout(() => this.playTone(f, 'triangle', 0.1, 0.1), i * 60);
        });
    }
    playGameOver() {
        if (this.muted || !this.ctx) return;
        [220, 196, 174.61, 146.83].forEach((f, i) => {
            setTimeout(() => this.playTone(f, 'sawtooth', 0.2, 0.15), i * 120);
        });
    }
}

const sounds = new SoundManager();

const SHAPES = [
    [[1]], // 1x1
    [[1, 1]], // 2x1
    [[1], [1]], // 1x2
    [[1, 1], [1, 1]], // 2x2
    [[1, 1, 1]], // 3x1
    [[1], [1], [1]], // 1x3
    [[1, 1, 1], [0, 1, 0]], // T
    [[1, 1], [1, 0]], // L small
    [[1, 1], [0, 1]], // L flipped
    [[1, 1, 1], [1, 1, 1], [1, 1, 1]] // 3x3
];

const COLORS = ['#38bdf8', '#22c55e', '#ec4899', '#eab308', '#a855f7', '#06b6d4'];

const GRID_SIZE = 10;
let grid = [];
let score = 0;
let bestScore = parseInt(localStorage.getItem('neon_fit_best') || '0', 10);
let tray = [null, null, null];
let gameActive = false;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');
const trayContainer = document.getElementById('tray-container');

bestEl.textContent = bestScore;

function initGrid() {
    grid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(null));
}

function getRandomPiece() {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    return { shape, color };
}

function fillTray() {
    for (let i = 0; i < 3; i++) {
        if (!tray[i]) {
            tray[i] = getRandomPiece();
        }
    }
    renderTray();
    checkGameOver();
}

function renderTray() {
    trayContainer.innerHTML = '';
    tray.forEach((piece, index) => {
        const slot = document.createElement('div');
        slot.className = 'tray-slot';
        if (piece) {
            const pc = document.createElement('canvas');
            pc.width = 80;
            pc.height = 80;
            const pctx = pc.getContext('2d');
            drawPiecePreview(pctx, piece);
            slot.appendChild(pc);
            
            // Drag & Touch interactions
            slot.addEventListener('pointerdown', (e) => startDrag(e, index, pc));
        }
        trayContainer.appendChild(slot);
    });
}

function drawPiecePreview(pctx, piece) {
    pctx.clearRect(0, 0, 80, 80);
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    const cellSize = Math.min(60 / rows, 60 / cols);
    const offsetX = (80 - cols * cellSize) / 2;
    const offsetY = (80 - rows * cellSize) / 2;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (piece.shape[r][c]) {
                pctx.fillStyle = piece.color;
                pctx.shadowColor = piece.color;
                pctx.shadowBlur = 10;
                pctx.fillRect(offsetX + c * cellSize + 2, offsetY + r * cellSize + 2, cellSize - 4, cellSize - 4);
            }
        }
    }
}

let activeDrag = null;

function startDrag(e, index, previewCanvas) {
    if (!gameActive || !tray[index]) return;
    sounds.init();
    
    const rect = canvas.getBoundingClientRect();
    activeDrag = {
        pieceIndex: index,
        piece: tray[index],
        offsetX: e.clientX - previewCanvas.getBoundingClientRect().left,
        offsetY: e.clientY - previewCanvas.getBoundingClientRect().top,
        currentX: e.clientX,
        currentY: e.clientY
    };

    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', onDragEnd);
}

function onDragMove(e) {
    if (!activeDrag) return;
    activeDrag.currentX = e.clientX;
    activeDrag.currentY = e.clientY;
    drawGame();
    drawDraggingPiece();
}

function onDragEnd(e) {
    if (!activeDrag) return;
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragEnd);

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const dropX = (e.clientX - rect.left) * scaleX;
    const dropY = (e.clientY - rect.top) * scaleY;
    
    const cellSize = canvas.width / GRID_SIZE;
    const gridX = Math.floor(dropX / cellSize);
    const gridY = Math.floor(dropY / cellSize);

    if (canPlace(activeDrag.piece, gridX, gridY)) {
        placePiece(activeDrag.piece, gridX, gridY);
        tray[activeDrag.pieceIndex] = null;
        sounds.playPlace();
        checkClears();
        fillTray();
    }

    activeDrag = null;
    drawGame();
}

function canPlace(piece, startX, startY) {
    const shape = piece.shape;
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[0].length; c++) {
            if (shape[r][c]) {
                const targetX = startX + c;
                const targetY = startY + r;
                if (targetX < 0 || targetX >= GRID_SIZE || targetY < 0 || targetY >= GRID_SIZE) {
                    return false;
                }
                if (grid[targetY][targetX] !== null) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placePiece(piece, startX, startY) {
    const shape = piece.shape;
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[0].length; c++) {
            if (shape[r][c]) {
                grid[startY + r][startX + c] = piece.color;
            }
        }
    }
    score += shape.flat().reduce((a, b) => a + b, 10);
    updateScore();
}

function checkClears() {
    let rowsToClear = [];
    let colsToClear = [];

    for (let r = 0; r < GRID_SIZE; r++) {
        if (grid[r].every(cell => cell !== null)) {
            rowsToClear.push(r);
        }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
        let full = true;
        for (let r = 0; r < GRID_SIZE; r++) {
            if (grid[r][c] === null) {
                full = false;
                break;
            }
        }
        if (full) colsToClear.push(c);
    }

    if (rowsToClear.length > 0 || colsToClear.length > 0) {
        rowsToClear.forEach(r => {
            for (let c = 0; c < GRID_SIZE; c++) grid[r][c] = null;
        });
        colsToClear.forEach(c => {
            for (let r = 0; r < GRID_SIZE; r++) grid[r][c] = null;
        });

        const clearedCount = rowsToClear.length + colsToClear.length;
        score += clearedCount * 100 * (clearedCount > 1 ? clearedCount : 1);
        updateScore();
        sounds.playClear();
    }
}

function checkGameOver() {
    const availablePieces = tray.filter(p => p !== null);
    if (availablePieces.length === 0) return;

    let possible = false;
    for (let pieceObj of availablePieces) {
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (canPlace(pieceObj, c, r)) {
                    possible = true;
                    break;
                }
            }
            if (possible) break;
        }
        if (possible) break;
    }

    if (!possible) {
        gameActive = false;
        sounds.playGameOver();
        overlayTitle.textContent = "GAME OVER";
        overlayDesc.textContent = `Final Score: ${score}`;
        startBtn.textContent = "PLAY AGAIN";
        overlay.style.display = "flex";
    }
}

function updateScore() {
    scoreEl.textContent = score;
    if (score > bestScore) {
        bestScore = score;
        bestEl.textContent = bestScore;
        localStorage.setItem('neon_fit_best', bestScore);
    }
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cellSize = canvas.width / GRID_SIZE;

    // Draw grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, canvas.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
    }

    // Draw filled blocks
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const color = grid[r][c];
            if (color) {
                ctx.fillStyle = color;
                ctx.shadowColor = color;
                ctx.shadowBlur = 12;
                ctx.fillRect(c * cellSize + 2, r * cellSize + 2, cellSize - 4, cellSize - 4);
            }
        }
    }
    ctx.shadowBlur = 0;
}

function drawDraggingPiece() {
    if (!activeDrag) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const dropX = (activeDrag.currentX - rect.left) * scaleX;
    const dropY = (activeDrag.currentY - rect.top) * scaleY;
    
    const cellSize = canvas.width / GRID_SIZE;
    const piece = activeDrag.piece;
    
    ctx.save();
    ctx.globalAlpha = 0.85;
    const shape = piece.shape;
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[0].length; c++) {
            if (shape[r][c]) {
                const px = dropX + (c * cellSize) - (cellSize * shape[0].length / 2);
                const py = dropY + (r * cellSize) - (cellSize * shape.length / 2);
                ctx.fillStyle = piece.color;
                ctx.shadowColor = piece.color;
                ctx.shadowBlur = 15;
                ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
            }
        }
    }
    ctx.restore();
}

startBtn.addEventListener('click', () => {
    sounds.init();
    initGrid();
    score = 0;
    updateScore();
    tray = [null, null, null];
    fillTray();
    gameActive = true;
    overlay.style.display = 'none';
    drawGame();
});

muteBtn.addEventListener('click', () => {
    sounds.muted = !sounds.muted;
    muteBtn.textContent = sounds.muted ? '🔇' : '🔊';
});

// Initial static render
initGrid();
drawGame();
