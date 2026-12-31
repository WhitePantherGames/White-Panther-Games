(() => {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const startBtn = document.getElementById('start-btn');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayDesc = document.getElementById('overlay-desc');
    const muteBtn = document.getElementById('mute-btn');
    
    const levelVal = document.getElementById('level-val');
    const movesVal = document.getElementById('moves-val');
    const bestVal = document.getElementById('best-val');

    let audioCtx = null;
    let isMuted = false;
    let gameState = 'IDLE'; // IDLE, PLAYING, GAMEOVER, WIN
    
    let level = 1;
    let moves = 0;
    let bestScore = localStorage.getItem('neon_circuit_best') || 0;
    bestVal.textContent = bestScore;

    let gridSize = 3;
    let grid = [];
    let particles = [];
    let animFrameId = null;

    // Resize canvas for crisp rendering
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * window.devicePixelRatio;
        canvas.height = rect.height * window.devicePixelRatio;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Audio Synthesizer
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playTone(freq, type, duration, vol = 0.1) {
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
        } catch(e) {}
    }

    const sounds = {
        toggle: () => playTone(440, 'sine', 0.1, 0.08),
        hit: () => playTone(220, 'triangle', 0.15, 0.1),
        win: () => {
            playTone(523.25, 'sine', 0.15, 0.1);
            setTimeout(() => playTone(659.25, 'sine', 0.15, 0.1), 100);
            setTimeout(() => playTone(783.99, 'sine', 0.3, 0.1), 200);
        },
        start: () => {
            playTone(300, 'square', 0.2, 0.05);
        }
    };

    muteBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    // Grid Setup
    function initGrid() {
        gridSize = Math.min(3 + Math.floor((level - 1) / 2), 6);
        grid = Array(gridSize).fill(false).map(() => Array(gridSize).fill(false));
        
        // Randomize by making valid moves so it's always solvable
        const scrambleMoves = gridSize + level;
        for (let i = 0; i < scrambleMoves; i++) {
            const rx = Math.floor(Math.random() * gridSize);
            const ry = Math.floor(Math.random() * gridSize);
            toggleNodeSilent(rx, ry);
        }

        // Ensure it doesn't start completely solved
        if (checkWin()) {
            toggleNodeSilent(0, 0);
            if (gridSize > 1) toggleNodeSilent(0, 1);
        }
    }

    function toggleNodeSilent(x, y) {
        const dirs = [[0,0], [0,1], [0,-1], [1,0], [-1,0]];
        for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
                grid[ny][nx] = !grid[ny][nx];
            }
        }
    }

    function triggerNode(x, y) {
        if (gameState !== 'PLAYING') return;
        toggleNodeSilent(x, y);
        moves++;
        movesVal.textContent = moves;
        sounds.toggle();
        spawnSparks(x, y);

        if (checkWin()) {
            gameState = 'WIN';
            sounds.win();
            if (level > bestScore) {
                bestScore = level;
                localStorage.setItem('neon_circuit_best', bestScore);
                bestVal.textContent = bestScore;
            }
            showOverlay('CIRCUIT CLEARED', `Level ${level} completed in ${moves} moves!`, 'NEXT LEVEL');
            level++;
        }
    }

    function checkWin() {
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                if (grid[y][x]) return false;
            }
        }
        return true;
    }

    // Particles System
    function spawnSparks(gridX, gridY) {
        const rect = canvas.getBoundingClientRect();
        const cellW = rect.width / gridSize;
        const cellH = rect.height / gridSize;
        const px = (gridX + 0.5) * cellW;
        const py = (gridY + 0.5) * cellH;

        for (let i = 0; i < 12; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 3;
            particles.push({
                x: px,
                y: py,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                color: Math.random() > 0.5 ? '#38bdf8' : '#22c55e'
            });
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.03;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function drawParticles() {
        for (const p of particles) {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.life;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }

    // Render Loop
    function draw() {
        const width = canvas.width / window.devicePixelRatio;
        const height = canvas.height / window.devicePixelRatio;

        ctx.clearRect(0, 0, width, height);

        const cellW = width / gridSize;
        const cellH = height / gridSize;

        // Draw connections / circuit board traces
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                if (x < gridSize - 1) {
                    ctx.beginPath();
                    ctx.moveTo((x + 0.5) * cellW, (y + 0.5) * cellH);
                    ctx.lineTo((x + 1.5) * cellW, (y + 0.5) * cellH);
                    ctx.stroke();
                }
                if (y < gridSize - 1) {
                    ctx.beginPath();
                    ctx.moveTo((x + 0.5) * cellW, (y + 0.5) * cellH);
                    ctx.lineTo((x + 0.5) * cellW, (y + 1.5) * cellH);
                    ctx.stroke();
                }
            }
        }

        // Draw Nodes
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                const isActive = grid[y][x];
                const cx = (x + 0.5) * cellW;
                const cy = (y + 0.5) * cellH;
                const radius = Math.min(cellW, cellH) * 0.35;

                // Outer glow
                if (isActive) {
                    ctx.shadowColor = '#38bdf8';
                    ctx.shadowBlur = 15;
                    ctx.fillStyle = '#38bdf8';
                } else {
                    ctx.shadowColor = '#22c55e';
                    ctx.shadowBlur = 8;
                    ctx.fillStyle = '#1e293b';
                }

                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                ctx.fill();

                // Inner core
                ctx.shadowBlur = 0;
                ctx.lineWidth = 3;
                ctx.strokeStyle = isActive ? '#bae6fd' : '#166534';
                ctx.stroke();

                // Center dot
                ctx.fillStyle = isActive ? '#ffffff' : '#14532d';
                ctx.beginPath();
                ctx.arc(cx, cy, radius * 0.3, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        updateParticles();
        drawParticles();

        animFrameId = requestAnimationFrame(draw);
    }

    // Input handling
    function handleInteraction(clientX, clientY) {
        if (gameState !== 'PLAYING') return;
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        const cellW = rect.width / gridSize;
        const cellH = rect.height / gridSize;

        const gridX = Math.floor(x / cellW);
        const gridY = Math.floor(y / cellH);

        if (gridX >= 0 && gridX < gridSize && gridY >= 0 && gridY < gridSize) {
            triggerNode(gridX, gridY);
        }
    }

    canvas.addEventListener('click', (e) => {
        initAudio();
        handleInteraction(e.clientX, e.clientY);
    });

    canvas.addEventListener('touchstart', (e) => {
        initAudio();
        if (e.touches.length > 0) {
            handleInteraction(e.touches[0].clientX, e.touches[0].clientY);
        }
        e.preventDefault();
    }, { passive: false });

    function showOverlay(title, desc, btnText) {
        overlayTitle.textContent = title;
        overlayDesc.textContent = desc;
        startBtn.textContent = btnText;
        overlay.style.display = 'flex';
        overlay.style.opacity = '1';
    }

    function hideOverlay() {
        overlay.style.opacity = '0';
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 300);
    }

    startBtn.addEventListener('click', () => {
        initAudio();
        sounds.start();
        if (gameState === 'WIN' || gameState === 'IDLE' || gameState === 'GAMEOVER') {
            if (gameState === 'IDLE' || gameState === 'GAMEOVER') {
                level = 1;
            }
            moves = 0;
            movesVal.textContent = moves;
            levelVal.textContent = level;
            initGrid();
            gameState = 'PLAYING';
            hideOverlay();
        }
    });

    // Initial setup
    draw();
})();