const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-val');
const bestEl = document.getElementById('best-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');
const pieceTray = document.getElementById('piece-tray');

const GRID_SIZE = 8;
const CELL_SIZE = canvas.width / GRID_SIZE;

let score = 0;
let bestScore = parseInt(localStorage.getItem('neon_block_best')) || 0;
bestEl.textContent = bestScore;

let grid = [];
let trayPieces = [null, null, null];
let selectedPieceIndex = 0;

// Cursor position for keyboard & mouse placement
let cursor = { x: 2, y: 2 };

let gameState = 'START'; // START, PLAYING, GAMEOVER
let isMuted = false;
let audioCtx = null;

const SHAPES = [
    [[1]], // Single
    [[1, 1]], // Domino H
    [[1], [1]], // Domino V
    [[1, 1, 1]], // Tromino H
    [[1], [1], [1]], // Tromino V
    [[1, 1], [1, 1]], // Square 2x2
    [[1, 1, 1], [0, 1, 0]], // T-tromino
    [[1, 0], [1, 1]], // L-tromino
    [[1, 1, 1], [1, 0, 0], [1, 0, 0]], // L-tetromino
    [[1, 1, 1], [1, 1, 1]] // Block 2x3
];

const PALETTE = [
    '#38bdf8',
    '#22c55e',
    '#ec4899',
    '#a855f7',
    '#eab308',
    '#06b6d4'
];

// Audio Synth Engine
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

        if (type === 'click') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.05);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } else if (type === 'place') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'clear') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.setValueAtTime(500, now + 0.08);
            osc.frequency.setValueAtTime(700, now + 0.16);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.linearRampToValueAtTime(80, now + 0.4);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        }
    } catch (e) {
        console.error(e);
    }
}

function clampCursor() {
    const piece = trayPieces[selectedPieceIndex];
    if (!piece) return;
    const maxY = Math.max(0, GRID_SIZE - piece.matrix.length);
    const maxX = Math.max(0, GRID_SIZE - piece.matrix[0].length);
    cursor.y = Math.max(0, Math.min(maxY, cursor.y));
    cursor.x = Math.max(0, Math.min(maxX, cursor.x));
}

function initGrid() {
    grid = [];
    for (let r = 0; r < GRID_SIZE; r++) {
        let row = [];
        for (let c = 0; c < GRID_SIZE; c++) {
            row.push(null);
        }
        grid.push(row);
    }
}

function generateRandomPiece() {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const matrix = shape.map(row => [...row]);
    return { matrix, color };
}

function refillTray() {
    for (let i = 0; i < 3; i++) {
        trayPieces[i] = generateRandomPiece();
    }
    selectedPieceIndex = 0;
    cursor = { x: 2, y: 2 };
    clampCursor();
    renderTray();
    checkGameOver();
}

function renderTray() {
    pieceTray.innerHTML = '';
    trayPieces.forEach((piece, idx) => {
        const wrap = document.createElement('div');
        wrap.className = `mini-canvas-wrap ${idx === selectedPieceIndex ? 'selected' : ''}`;
        wrap.title = 'Click to select (Click again, R, or Right-Click to rotate)';
        wrap.addEventListener('click', () => {
            if (piece) {
                if (selectedPieceIndex === idx) {
                    rotateSelectedPiece();
                } else {
                    selectedPieceIndex = idx;
                    clampCursor();
                    playSound('click');
                    renderTray();
                }
            }
        });

        if (piece) {
            const mCanvas = document.createElement('canvas');
            const rows = piece.matrix.length;
            const cols = piece.matrix[0].length;
            const mCellSize = 14;
            mCanvas.width = cols * mCellSize;
            mCanvas.height = rows * mCellSize;
            const mCtx = mCanvas.getContext('2d');

            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (piece.matrix[r][c]) {
                        mCtx.fillStyle = piece.color;
                        mCtx.shadowColor = piece.color;
                        mCtx.shadowBlur = 6;
                        mCtx.fillRect(c * mCellSize + 1, r * mCellSize + 1, mCellSize - 2, mCellSize - 2);
                    }
                }
            }
            wrap.appendChild(mCanvas);
        } else {
            wrap.style.width = '30px';
            wrap.style.height = '30px';
            wrap.style.opacity = '0.3';
        }
        pieceTray.appendChild(wrap);
    });
}

function startGame() {
    initAudio();
    initGrid();
    score = 0;
    scoreEl.textContent = score;
    gameState = 'PLAYING';
    overlay.style.opacity = '0';
    overlay.style.display = 'none';
    window.focus();
    refillTray();
    playSound('click');
}

function gameOver() {
    gameState = 'GAMEOVER';
    playSound('gameover');
    if (score > bestScore) {
        bestScore = score;
        bestEl.textContent = bestScore;
        localStorage.setItem('neon_block_best', bestScore);
    }
    overlayTitle.textContent = 'Game Over';
    overlayDesc.textContent = `Final Score: ${score}. Try again to beat your record!`;
    startBtn.textContent = 'Play Again';
    overlay.style.display = 'flex';
    setTimeout(() => overlay.style.opacity = '1', 10);
}

function canPlacePiece(piece, startR, startC) {
    if (!piece) return false;
    const rows = piece.matrix.length;
    const cols = piece.matrix[0].length;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (piece.matrix[r][c]) {
                let targetR = startR + r;
                let targetC = startC + c;
                if (targetR < 0 || targetR >= GRID_SIZE || targetC < 0 || targetC >= GRID_SIZE) {
                    return false;
                }
                if (grid[targetR][targetC] !== null) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placePieceAt(piece, startR, startC) {
    const rows = piece.matrix.length;
    const cols = piece.matrix[0].length;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (piece.matrix[r][c]) {
                grid[startR + r][startC + c] = piece.color;
            }
        }
    }
    score += rows * cols * 10;
    scoreEl.textContent = score;
    playSound('place');

    trayPieces[selectedPieceIndex] = null;

    checkLines();

    if (trayPieces.every(p => p === null)) {
        refillTray();
    } else {
        let nextIdx = trayPieces.findIndex(p => p !== null);
        if (nextIdx !== -1) {
            selectedPieceIndex = nextIdx;
        }
        clampCursor();
        renderTray();
        checkGameOver();
    }
}

function checkLines() {
    let rowsToClear = [];
    let colsToClear = [];

    for (let r = 0; r < GRID_SIZE; r++) {
        if (grid[r].every(cell => cell !== null)) {
            rowsToClear.push(r);
        }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
        let colFull = true;
        for (let r = 0; r < GRID_SIZE; r++) {
            if (grid[r][c] === null) {
                colFull = false;
                break;
            }
        }
        if (colFull) {
            colsToClear.push(c);
        }
    }

    let totalCleared = rowsToClear.length + colsToClear.length;
    if (totalCleared > 0) {
        rowsToClear.forEach(r => {
            for (let c = 0; c < GRID_SIZE; c++) grid[r][c] = null;
        });
        colsToClear.forEach(c => {
            for (let r = 0; r < GRID_SIZE; r++) grid[r][c] = null;
        });

        score += totalCleared * 100 * totalCleared;
        scoreEl.textContent = score;
        playSound('clear');
    }
}

function checkGameOver() {
    let possibleMoves = 0;
    trayPieces.forEach(piece => {
        if (!piece) return;
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (canPlacePiece(piece, r, c)) {
                    possibleMoves++;
                }
            }
        }
    });

    if (possibleMoves === 0 && trayPieces.some(p => p !== null)) {
gameOver();
}
}
function rotateSelectedPiece() {
const piece = trayPieces[selectedPieceIndex];
if (!piece) return;
const rows = piece.matrix.length;
const cols = piece.matrix[0].length;
let rotated = [];
for (let c = 0; c < cols; c++) {
let newRow = [];
for (let r = rows - 1; r >= 0; r--) {
newRow.push(piece.matrix[r][c]);
}
rotated.push(newRow);
}
piece.matrix = rotated;
clampCursor();
playSound('click');
renderTray();
checkGameOver();
}
// Drawing
function draw() {
clampCursor();
ctx.clearRect(0, 0, canvas.width, canvas.height);
// Draw grid background & lines
for (let r = 0; r < GRID_SIZE; r++) {
for (let c = 0; c < GRID_SIZE; c++) {
ctx.strokeStyle = '#1e293b';
ctx.lineWidth = 1;
ctx.strokeRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE);
const color = grid[r][c];
if (color) {
ctx.fillStyle = color;
ctx.shadowColor = color;
ctx.shadowBlur = 10;
ctx.fillRect(c * CELL_SIZE + 2, r * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
ctx.shadowBlur = 0;
}
}
}
// Draw cursor & ghost preview if playing
if (gameState === 'PLAYING') {
const currentPiece = trayPieces[selectedPieceIndex];
if (currentPiece) {
const rows = currentPiece.matrix.length;
const cols = currentPiece.matrix[0].length;
const valid = canPlacePiece(currentPiece, cursor.y, cursor.x);
ctx.fillStyle = valid ? currentPiece.color : '#ef4444';
ctx.globalAlpha = 0.45;
for (let r = 0; r < rows; r++) {
for (let c = 0; c < cols; c++) {
if (currentPiece.matrix[r][c] && cursor.y + r < GRID_SIZE && cursor.x + c < GRID_SIZE) {
ctx.fillRect((cursor.x + c) * CELL_SIZE + 2, (cursor.y + r) * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
}
}
}
ctx.globalAlpha = 1.0;
ctx.strokeStyle = valid ? '#ffffff' : '#ef4444';
ctx.lineWidth = 2;
ctx.strokeRect(cursor.x * CELL_SIZE, cursor.y * CELL_SIZE, cols * CELL_SIZE, rows * CELL_SIZE);
}
}
}
// Game Loop
function gameLoop() {
draw();
requestAnimationFrame(gameLoop);
}
// Event Listeners
startBtn.addEventListener('click', startGame);
muteBtn.addEventListener('click', () => {
isMuted = !isMuted;
muteBtn.textContent = isMuted ? '🔇' : '🔊';
});
window.addEventListener('keydown', (e) => {
if (gameState !== 'PLAYING') return;
if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
cursor.y = Math.max(0, cursor.y - 1);
clampCursor();
e.preventDefault();
} else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
cursor.y = cursor.y + 1;
clampCursor();
e.preventDefault();
} else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
cursor.x = Math.max(0, cursor.x - 1);
clampCursor();
e.preventDefault();
} else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
cursor.x = cursor.x + 1;
clampCursor();
e.preventDefault();
} else if (e.key === 'r' || e.key === 'R') {
rotateSelectedPiece();
e.preventDefault();
} else if (e.key === ' ' || e.key === 'Enter') {
const piece = trayPieces[selectedPieceIndex];
if (piece && canPlacePiece(piece, cursor.y, cursor.x)) {
placePieceAt(piece, cursor.y, cursor.x);
} else {
playSound('click');
}
e.preventDefault();
} else if (['1', '2', '3'].includes(e.key)) {
let idx = parseInt(e.key) - 1;
if (trayPieces[idx]) {
selectedPieceIndex = idx;
clampCursor();
playSound('click');
renderTray();
}
e.preventDefault();
}
});
// Live mouse hover preview
canvas.addEventListener('mousemove', (e) => {
if (gameState !== 'PLAYING') return;
const rect = canvas.getBoundingClientRect();
const scaleX = canvas.width / rect.width;
const scaleY = canvas.height / rect.height;
const c = Math.floor(((e.clientX - rect.left) * scaleX) / CELL_SIZE);
const r = Math.floor(((e.clientY - rect.top) * scaleY) / CELL_SIZE);
cursor.x = c;
cursor.y = r;
clampCursor();
});
// Right-click canvas to rotate
canvas.addEventListener('contextmenu', (e) => {
e.preventDefault();
if (gameState === 'PLAYING') {
rotateSelectedPiece();
}
});
// Canvas touch/click placement
canvas.addEventListener('click', (e) => {
if (gameState !== 'PLAYING') return;
const rect = canvas.getBoundingClientRect();
const scaleX = canvas.width / rect.width;
const scaleY = canvas.height / rect.height;
const clientX = (e.clientX - rect.left) * scaleX;
const clientY = (e.clientY - rect.top) * scaleY;
cursor.x = Math.floor(clientX / CELL_SIZE);
cursor.y = Math.floor(clientY / CELL_SIZE);
clampCursor();
const piece = trayPieces[selectedPieceIndex];
if (piece && canPlacePiece(piece, cursor.y, cursor.x)) {
placePieceAt(piece, cursor.y, cursor.x);
}
});
// Mobile controls mapping
document.getElementById('btn-up').addEventListener('click', () => {
if (gameState === 'PLAYING') {
cursor.y = Math.max(0, cursor.y - 1);
clampCursor();
}
});
document.getElementById('btn-down').addEventListener('click', () => {
if (gameState === 'PLAYING') {
cursor.y = cursor.y + 1;
clampCursor();
}
});
document.getElementById('btn-left').addEventListener('click', () => {
if (gameState === 'PLAYING') {
cursor.x = Math.max(0, cursor.x - 1);
clampCursor();
}
});
document.getElementById('btn-right').addEventListener('click', () => {
if (gameState === 'PLAYING') {
cursor.x = cursor.x + 1;
clampCursor();
}
});
document.getElementById('btn-rot').addEventListener('click', () => {
if (gameState === 'PLAYING') rotateSelectedPiece();
});
document.getElementById('btn-drop').addEventListener('click', () => {
if (gameState !== 'PLAYING') return;
const piece = trayPieces[selectedPieceIndex];
if (piece && canPlacePiece(piece, cursor.y, cursor.x)) {
placePieceAt(piece, cursor.y, cursor.x);
} else {
playSound('click');
}
});
// Initialize grid placeholder display
initGrid();
requestAnimationFrame(gameLoop);
