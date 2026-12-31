(() => {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreValEl = document.getElementById('score-val');
    const bestValEl = document.getElementById('best-val');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayDesc = document.getElementById('overlay-desc');
    const startBtn = document.getElementById('start-btn');
    const muteBtn = document.getElementById('mute-btn');

    let audioCtx = null;
    let isMuted = false;

    let score = 0;
    let bestScore = parseInt(localStorage.getItem('hexa_best') || '0', 10);
    bestValEl.textContent = bestScore;

    let gameState = 'START'; // START, PLAYING, GAMEOVER
    let grid = [];
    let hexRadius = 36;
    let hexWidth, hexHeight;
    let cols = 4;
    let rows = 4;
    let selectedHex = null;

    const colors = {
        2: '#3b82f6',
        4: '#6366f1',
        8: '#8b5cf6',
        16: '#a855f7',
        32: '#d946ef',
        64: '#ec4899',
        128: '#f43f5e',
        256: '#f97316',
        512: '#eab308',
        1024: '#84cc16',
        2048: '#10b981'
    };

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playTone(freq, duration, type = 'sine', vol = 0.1) {
        if (isMuted || !audioCtx) return;
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gain.gain.setValueAtTime(vol, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
            // Ignore audio errors
        }
    }

    function soundMerge() {
        playTone(587.33, 0.15, 'triangle', 0.15); // D5
        setTimeout(() => playTone(880, 0.2, 'triangle', 0.15), 80); // A5
    }

    function soundSpawn() {
        playTone(300, 0.08, 'sine', 0.1);
    }

    function soundGameOver() {
        playTone(200, 0.3, 'sawtooth', 0.1);
        setTimeout(() => playTone(150, 0.4, 'sawtooth', 0.1), 200);
    }

    muteBtn.addEventListener('click', () => {
        initAudio();
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    function resizeCanvas() {
        const container = document.getElementById('canvas-wrapper');
        const width = container.clientWidth;
        const height = container.clientHeight;

        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        // Compute optimal hex radius based on container size
        // 4 columns, flat-topped or pointy-topped. Let's use pointy-topped layout.
        const availW = width - 40;
        const availH = height - 40;
        
        // Pointy-topped hex math
        // width = sqrt(3) * r, height = 2 * r
        // For col cols and row rows:
        // total width = cols * (sqrt(3)*r * 0.75) + sqrt(3)*r * 0.25 ... approx
        const maxRByW = availW / (cols * 1.5 + 0.5) / 0.866;
        const maxRByH = availH / (rows * 0.866 + 0.5) / 2;
        
        hexRadius = Math.min(maxRByW, maxRByH, 42);
        hexRadius = Math.max(hexRadius, 24);
        
        hexWidth = Math.sqrt(3) * hexRadius;
        hexHeight = 2 * hexRadius;
    }

    class HexNode {
        constructor(q, r, value = 0) {
            this.q = q;
            this.r = r;
            this.value = value;
            this.targetX = 0;
            this.targetY = 0;
            this.x = 0;
            this.y = 0;
            this.scale = 1;
        }

        getPixelCoord() {
            const width = canvas.clientWidth;
            const height = canvas.clientHeight;
            
            // Pointy-topped axial to pixel calculation
            const xSize = hexWidth;
            const ySize = hexHeight;
            
            const colSpacing = xSize * 0.85;
            const rowSpacing = ySize * 0.75;

            // Center the grid
            const totalGridW = (cols - 1) * colSpacing + xSize;
            const totalGridH = (rows - 1) * rowSpacing + ySize;
            
            const startX = (width - totalGridW) / 2 + xSize / 2;
            const startY = (height - totalGridH) / 2 + ySize / 2;

            const x = startX + this.q * colSpacing;
            const y = startY + this.r * rowSpacing + (this.q % 2) * (rowSpacing / 2);
            return { x, y };
        }

        update() {
            const pt = this.getPixelCoord();
            this.targetX = pt.x;
            this.targetY = pt.y;
            
            if (this.x === 0 && this.y === 0) {
                this.x = this.targetX;
                this.y = this.targetY;
            } else {
                this.x += (this.targetX - this.x) * 0.2;
                this.y += (this.targetY - this.y) * 0.2;
            }

            if (this.scale < 1) {
                this.scale += (1 - this.scale) * 0.2;
            }
        }

        draw() {
            const pt = { x: this.x, y: this.y };
            if (this.value === 0) return;

            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.scale(this.scale, this.scale);

            // Draw hexagon
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI / 3) * i - Math.PI / 6;
                const hx = hexRadius * Math.cos(angle);
                const hy = hexRadius * Math.sin(angle);
                if (i === 0) ctx.moveTo(hx, hy);
                else ctx.lineTo(hx, hy);
            }
            ctx.closePath();

            const bgCol = colors[this.value] || '#334155';
            ctx.fillStyle = bgCol;
            ctx.fill();
            
            ctx.lineWidth = 3;
            ctx.strokeStyle = selectedHex === this ? '#ffffff' : 'rgba(255,255,255,0.2)';
            ctx.stroke();

            // Draw Text
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.floor(hexRadius * 0.5)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.value, 0, 0);

            ctx.restore();
        }
    }

    function initGrid() {
        grid = [];
        for (let r = 0; r < rows; r++) {
            for (let q = 0; q < cols; q++) {
                grid.push(new HexNode(q, r, 0));
            }
        }
        spawnRandomHex();
        spawnRandomHex();
    }

    function getEmptyNodes() {
        return grid.filter(node => node.value === 0);
    }

    function spawnRandomHex() {
        const empty = getEmptyNodes();
        if (empty.length === 0) return false;
        
        const node = empty[Math.floor(Math.random() * empty.length)];
        node.value = Math.random() < 0.8 ? 2 : 4;
        node.scale = 0.2;
        soundSpawn();
        return true;
    }

    function getNeighbors(node) {
        // Axial coordinate neighbor offsets for pointy-topped hex grid
        const directionsEven = [
            { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
            { q: -1, r: -1 }, { q: -1, r: 0 }, { q: 0, r: 1 }
        ];
        const directionsOdd = [
            { q: 1, r: 1 }, { q: 1, r: 0 }, { q: 0, r: -1 },
            { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }
        ];

        const dirs = (node.q % 2 === 0) ? directionsEven : directionsOdd;
        const neighbors = [];

        dirs.forEach(d => {
            const nq = node.q + d.q;
            const nr = node.r + d.r;
            const target = grid.find(item => item.q === nq && item.r === nr);
            if (target) {
                neighbors.push(target);
            }
        });

        return neighbors;
    }

    function checkGameOver() {
        if (getEmptyNodes().length > 0) return false;

        // Check if any adjacent nodes have the same value
        for (let node of grid) {
            const neighbors = getNeighbors(node);
            for (let n of neighbors) {
                if (n.value === node.value) {
                    return false;
                }
            }
        }
        return true;
    }

    function handleNodeClick(clickedNode) {
        if (gameState !== 'PLAYING') return;

        if (!selectedHex) {
            if (clickedNode.value > 0) {
                selectedHex = clickedNode;
                playTone(440, 0.05, 'sine', 0.05);
            }
        } else {
            if (selectedHex === clickedNode) {
                selectedHex = null;
            } else {
                // Check if clickedNode is a neighbor of selectedHex and has same value
                const neighbors = getNeighbors(selectedHex);
                if (neighbors.includes(clickedNode) && clickedNode.value === selectedHex.value) {
                    // Merge!
                    clickedNode.value *= 2;
                    clickedNode.scale = 0.5;
                    score += clickedNode.value;
                    scoreValEl.textContent = score;

                    if (score > bestScore) {
                        bestScore = score;
                        bestValEl.textContent = bestScore;
                        localStorage.setItem('hexa_best', bestScore);
                    }

                    selectedHex.value = 0;
                    selectedHex = null;

                    soundMerge();

                    // Spawn new tiles after merge
                    setTimeout(() => {
                        spawnRandomHex();
                        if (checkGameOver()) {
                            endGame();
                        }
                    }, 150);
                } else {
                    // Select new node if valid, otherwise deselect
                    if (clickedNode.value > 0) {
                        selectedHex = clickedNode;
                        playTone(440, 0.05, 'sine', 0.05);
                    } else {
                        selectedHex = null;
                    }
                }
            }
        }
    }

    // Input handling
    canvas.addEventListener('pointerdown', (e) => {
        initAudio();
        if (gameState !== 'PLAYING') return;

        const rect = canvas.getBoundingClientRect();
        const clientX = e.clientX - rect.left;
        const clientY = e.clientY - rect.top;

        // Find closest hex node
        let closest = null;
        let minDist = hexRadius;

        grid.forEach(node => {
            const pt = { x: node.x, y: node.y };
            const dist = Math.hypot(pt.x - clientX, pt.y - clientY);
            if (dist < minDist) {
                minDist = dist;
                closest = node;
            }
        });

        if (closest) {
            handleNodeClick(closest);
        }
    });

    function startGame() {
        initAudio();
        score = 0;
        scoreValEl.textContent = score;
        selectedHex = null;
        gameState = 'PLAYING';
        overlay.classList.add('hidden');
        resizeCanvas();
        initGrid();
    }

    function endGame() {
        gameState = 'GAMEOVER';
        soundGameOver();
        overlayTitle.textContent = 'Game Over';
        overlayDesc.textContent = `No more moves available! Final Score: ${score}`;
        startBtn.textContent = 'Play Again';
        overlay.classList.remove('hidden');
    }

    startBtn.addEventListener('click', () => {
        startGame();
    });

    window.addEventListener('resize', () => {
        resizeCanvas();
    });

    // Main Game Loop
    function gameLoop() {
        ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio);

        grid.forEach(node => {
            node.update();
            node.draw();
        });

        requestAnimationFrame(gameLoop);
    }

    // Initial setup
    resizeCanvas();
    requestAnimationFrame(gameLoop);
})();
