const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');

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

        if (type === 'click') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.05);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } else if (type === 'merge') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.setValueAtTime(500, now + 0.08);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(250, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.4);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        }
    } catch (e) {
        console.error(e);
    }
}

// Game Constants & Variables
const RADIUS = 2; // Axial coordinate radius (19-hex board)
let grid = {}; // Key: "q,r", Value: number value (e.g. 2, 4, 8...)
let score = 0;
let bestScore = parseInt(localStorage.getItem('hexa_best') || '0', 10);
bestScoreEl.textContent = bestScore;

let selectedKey = null;
let gameActive = false;

// Tile Color Palettes
const tileColors = {
    2: { bg: '#3b82f6', text: '#ffffff' },
    4: { bg: '#0ea5e9', text: '#ffffff' },
    8: { bg: '#14b8a6', text: '#ffffff' },
    16: { bg: '#10b981', text: '#ffffff' },
    32: { bg: '#84cc16', text: '#ffffff' },
    64: { bg: '#eab308', text: '#ffffff' },
    128: { bg: '#f97316', text: '#ffffff' },
    256: { bg: '#ef4444', text: '#ffffff' },
    512: { bg: '#d946ef', text: '#ffffff' },
    1024: { bg: '#8b5cf6', text: '#ffffff' },
    2048: { bg: '#6366f1', text: '#ffffff' }
};

function getTileColor(val) {
    return tileColors[val] || { bg: '#475569', text: '#ffffff' };
}

// Axial coordinate directions
const directions = [
    { q: 1, r: 0 },
    { q: 1, r: -1 },
    { q: 0, r: -1 },
    { q: -1, r: 0 },
    { q: -1, r: 1 },
    { q: 0, r: 1 }
];

function keyStr(q, r) {
    return `${q},${r}`;
}

function getValidCoordinates() {
    let coords = [];
    for (let q = -RADIUS; q <= RADIUS; q++) {
        let r1 = Math.max(-RADIUS, -q - RADIUS);
        let r2 = Math.min(RADIUS, -q + RADIUS);
        for (let r = r1; r <= r2; r++) {
            coords.push({ q, r });
        }
    }
    return coords;
}

function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    draw();
}
window.addEventListener('resize', resizeCanvas);

function initGame() {
    grid = {};
    score = 0;
    scoreEl.textContent = score;
    selectedKey = null;
    gameActive = true;
    overlay.style.opacity = '0';
    setTimeout(() => overlay.style.display = 'none', 300);

    // Spawn 5 initial tiles so the board feels lively right away
    for (let i = 0; i < 5; i++) {
        spawnRandomTile();
    }
    resizeCanvas();
}

function spawnRandomTile() {
    const valid = getValidCoordinates();
    const empty = valid.filter(c => !grid[keyStr(c.q, c.r)]);
    if (empty.length === 0) return false;

    const spot = empty[Math.floor(Math.random() * empty.length)];
    const val = Math.random() < 0.75 ? 2 : 4;
    grid[keyStr(spot.q, spot.r)] = val;
    return true;
}

function checkGameOver() {
    const valid = getValidCoordinates();
    const empty = valid.filter(c => !grid[keyStr(c.q, c.r)]);
    if (empty.length > 0) return false;

    for (let c of valid) {
        let k1 = keyStr(c.q, c.r);
        let val = grid[k1];
        if (!val) continue;
        for (let dir of directions) {
            let nk = keyStr(c.q + dir.q, c.r + dir.r);
            if (grid[nk] === val) {
                return false;
            }
        }
    }
    return true;
}

// Hexagon math configuration
let hexSize = 0;
let originX = 0;
let originY = 0;

function updateHexMetrics() {
    const width = canvas.width / window.devicePixelRatio;
    const height = canvas.height / window.devicePixelRatio;
    hexSize = Math.min(width, height) / 9.5;
    originX = width / 2;
    originY = height / 2;
}

function axialToPixel(q, r) {
    const x = hexSize * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
    const y = hexSize * (3 / 2 * r);
    return { x: originX + x, y: originY + y };
}

function pixelToAxial(x, y) {
    const ptX = x - originX;
    const ptY = y - originY;
    const q = (Math.sqrt(3) / 3 * ptX - 1 / 3 * ptY) / hexSize;
    const r = (2 / 3 * ptY) / hexSize;
    return axialRound(q, r);
}

function axialRound(q, r) {
    let s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    let rs = Math.round(s);

    let q_diff = Math.abs(rq - q);
    let r_diff = Math.abs(rr - r);
    let s_diff = Math.abs(rs - s);

    if (q_diff > r_diff && q_diff > s_diff) {
        rq = -rr - rs;
    } else if (r_diff > s_diff) {
        rr = -rq - rs;
    }
    return { q: rq, r: rr };
}

function drawHexagon(x, y, size, fillColor, strokeColor, lineWidth = 2) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i + Math.PI / 6;
        const hx = x + size * Math.cos(angle);
        const hy = y + size * Math.sin(angle);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    if (fillColor) {
        ctx.fillStyle = fillColor;
        ctx.fill();
    }
    if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
    }
}

function draw() {
    updateHexMetrics();
    ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio);

    const valid = getValidCoordinates();

    // Draw empty/background grid slots
    for (let c of valid) {
        const pt = axialToPixel(c.q, c.r);
        drawHexagon(pt.x, pt.y, hexSize - 2, '#334155', '#475569', 1);
    }

    // Highlight valid adjacent moves/merges when a tile is selected
    if (selectedKey && grid[selectedKey]) {
        const [sq, sr] = selectedKey.split(',').map(Number);
        const selVal = grid[selectedKey];
        for (const dir of directions) {
            const nq = sq + dir.q;
            const nr = sr + dir.r;
            const nk = keyStr(nq, nr);
            if (!valid.some(c => c.q === nq && c.r === nr)) continue;
            if (!grid[nk] || grid[nk] === selVal) {
                const pt = axialToPixel(nq, nr);
                drawHexagon(pt.x, pt.y, hexSize - 4, 'rgba(56, 189, 248, 0.16)', '#38bdf8', 2);
            }
        }
    }

    // Draw filled tiles
    for (let c of valid) {
        const k = keyStr(c.q, c.r);
        const val = grid[k];
        if (!val) continue;

        const pt = axialToPixel(c.q, c.r);
        const colors = getTileColor(val);

        let isSelected = (selectedKey === k);
        let stroke = isSelected ? '#facc15' : '#1e293b';
        let width = isSelected ? 4 : 2;

        drawHexagon(pt.x, pt.y, hexSize - 3, colors.bg, stroke, width);

        ctx.fillStyle = colors.text;
        ctx.font = `bold ${Math.floor(hexSize * 0.55)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(val, pt.x, pt.y);
    }
}

function finishTurn() {
    spawnRandomTile();
    if (checkGameOver()) {
        gameActive = false;
        playSound('gameover');
        overlayTitle.textContent = 'Game Over';
        overlayDesc.textContent = `Final Score: ${score}. Better luck next time!`;
        startBtn.textContent = 'Play Again';
        overlay.style.display = 'flex';
        setTimeout(() => overlay.style.opacity = '1', 10);
    }
}

// Interaction handling
function handleTouch(clientX, clientY) {
    if (!gameActive) return;
    initAudio();

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const axial = pixelToAxial(x, y);
    const k = keyStr(axial.q, axial.r);

    const valid = getValidCoordinates();
    const exists = valid.some(c => c.q === axial.q && c.r === axial.r);
    if (!exists) return;

    if (selectedKey === null) {
        if (grid[k]) {
            selectedKey = k;
            playSound('click');
        }
        draw();
        return;
    }

    if (selectedKey === k) {
        selectedKey = null;
        playSound('click');
        draw();
        return;
    }

const [sq, sr] = selectedKey.split(',').map(Number);
const isAdjacent = directions.some(d => sq + d.q === axial.q && sr + d.r === axial.r);
// 1. Slide selected tile into an adjacent empty hex
if (!grid[k]) {
if (isAdjacent) {
grid[k] = grid[selectedKey];
delete grid[selectedKey];
selectedKey = null;
playSound('click');
finishTurn();
} else {
selectedKey = null;
playSound('click');
}
draw();
return;
}
// 2. Merge selected tile into an adjacent matching tile
if (isAdjacent && grid[selectedKey] === grid[k]) {
const newVal = grid[k] * 2;
grid[k] = newVal;
delete grid[selectedKey];
score += newVal;
scoreEl.textContent = score;
if (score > bestScore) {
bestScore = score;
bestScoreEl.textContent = bestScore;
localStorage.setItem('hexa_best', bestScore);
}
playSound('merge');
selectedKey = null;
finishTurn();
} else {
// Switch selection to the newly clicked tile
selectedKey = k;
playSound('click');
}
draw();
}
canvas.addEventListener('pointerdown', (e) => {
handleTouch(e.clientX, e.clientY);
});
startBtn.addEventListener('click', () => {
initAudio();
playSound('click');
initGame();
});
muteBtn.addEventListener('click', () => {
initAudio();
isMuted = !isMuted;
muteBtn.textContent = isMuted ? '🔇' : '🔊';
});
// Initial setup render
resizeCanvas();
