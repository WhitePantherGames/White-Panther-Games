(function() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    const scoreEl = document.getElementById('score-val');
    const bestEl = document.getElementById('best-val');
    const muteBtn = document.getElementById('mute-btn');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayDesc = document.getElementById('overlay-desc');
    const startBtn = document.getElementById('start-btn');

    let score = 0;
    let bestScore = localStorage.getItem('neon_penalty_best') || 0;
    bestEl.textContent = bestScore;

    let gameState = 'START'; // START, AIMING, SHOOTING, RESOLVED, GAMEOVER
    let isMuted = false;
    let audioCtx = null;

    // Game dimensions reference: 800 x 500
    const goal = { x: 250, y: 50, w: 300, h: 140 };
    
    const crosshair = {
        x: 400,
        y: 120,
        vx: 0,
        vy: 0,
        speed: 5,
        radius: 14
    };

    const ball = {
        x: 400,
        y: 420,
        startX: 400,
        startY: 420,
        radius: 12,
        vx: 0,
        vy: 0,
        scale: 1
    };

    const keeper = {
        x: 400,
        y: 120,
        w: 50,
        h: 30,
        speed: 3,
        dir: 1
    };

    let particles = [];
    let messageText = '';
    let messageTimer = 0;

    // Audio Initialization
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } else if (audioCtx.state === 'suspended') {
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

            if (type === 'move') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(300, now);
                osc.frequency.exponentialRampToValueAtTime(150, now + 0.05);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
                osc.start(now);
                osc.stop(now + 0.05);
            } else if (type === 'shoot') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.15);
            } else if (type === 'score') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(440, now);
                osc.frequency.setValueAtTime(880, now + 0.1);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
            } else if (type === 'saved') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.linearRampToValueAtTime(80, now + 0.25);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
                osc.start(now);
                osc.stop(now + 0.25);
            } else if (type === 'gameover') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.linearRampToValueAtTime(50, now + 0.5);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
                osc.start(now);
                osc.stop(now + 0.5);
            }
        } catch(e) {}
    }

    // Input state
    const keys = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false, Space: false };

    window.addEventListener('keydown', (e) => {
        initAudio();
        if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.ArrowUp = true; e.preventDefault(); }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.ArrowDown = true; e.preventDefault(); }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.ArrowLeft = true; e.preventDefault(); }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.ArrowRight = true; e.preventDefault(); }
        if (e.code === 'Space' || e.code === 'Enter') {
            if (gameState === 'AIMING') shootBall();
            e.preventDefault();
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.ArrowUp = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.ArrowDown = false;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.ArrowLeft = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.ArrowRight = false;
    });

    // Touch buttons binding
    function bindTouch(id, keyName) {
        const el = document.getElementById(id);
        if (!el) return;
        const press = (e) => { initAudio(); keys[keyName] = true; e.preventDefault(); };
        const release = (e) => { keys[keyName] = false; e.preventDefault(); };
        el.addEventListener('touchstart', press);
        el.addEventListener('touchend', release);
        el.addEventListener('mousedown', press);
        el.addEventListener('mouseup', release);
    }

    bindTouch('btn-up', 'ArrowUp');
    bindTouch('btn-down', 'ArrowDown');
    bindTouch('btn-left', 'ArrowLeft');
    bindTouch('btn-right', 'ArrowRight');

    document.getElementById('btn-shoot').addEventListener('click', () => {
        initAudio();
        if (gameState === 'AIMING') shootBall();
    });

    canvas.addEventListener('mousemove', (e) => {
        if (gameState !== 'AIMING') return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        crosshair.x = (e.clientX - rect.left) * scaleX;
        crosshair.y = (e.clientY - rect.top) * scaleY;
        // Clamp inside goal bounds
        crosshair.x = Math.max(goal.x + 20, Math.min(goal.x + goal.w - 20, crosshair.x));
        crosshair.y = Math.max(goal.y + 20, Math.min(goal.y + goal.h - 20, crosshair.y));
    });

    canvas.addEventListener('click', () => {
        initAudio();
        if (gameState === 'AIMING') {
            shootBall();
        }
    });

    muteBtn.addEventListener('click', () => {
        initAudio();
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    startBtn.addEventListener('click', () => {
        initAudio();
        startGame();
    });

    function startGame() {
        score = 0;
        scoreEl.textContent = score;
        overlay.style.opacity = '0';
        setTimeout(() => overlay.style.display = 'none', 300);
        resetRound();
    }

    function resetRound() {
        gameState = 'AIMING';
        ball.x = ball.startX;
        ball.y = ball.startY;
        ball.vx = 0;
        ball.vy = 0;
        ball.scale = 1;
        crosshair.x = 400;
        crosshair.y = 120;
        keeper.speed = 3 + Math.min(score * 0.4, 6); // gets faster per goal
    }

    function shootBall() {
        gameState = 'SHOOTING';
        playSound('shoot');

        const targetX = crosshair.x;
        const targetY = crosshair.y;
        const dx = targetX - ball.x;
        const dy = targetY - ball.y;
        const dist = Math.hypot(dx, dy);
        
        const speed = 14;
        ball.vx = (dx / dist) * speed;
        ball.vy = (dy / dist) * speed;
    }

    function triggerGameOver() {
        gameState = 'GAMEOVER';
        playSound('gameover');
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('neon_penalty_best', bestScore);
            bestEl.textContent = bestScore;
        }
        overlayTitle.textContent = "GAME OVER";
        overlayDesc.textContent = `You scored ${score} neon goals! Can you beat your cyber record?`;
        startBtn.textContent = "PLAY AGAIN";
        overlay.style.display = 'flex';
        setTimeout(() => overlay.style.opacity = '1', 10);
    }

    function createParticles(x, y, color) {
        for (let i = 0; i < 25; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 6 + 2;
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                color: color,
                size: Math.random() * 4 + 2
            });
        }
    }

    function showMessage(txt) {
        messageText = txt;
        messageTimer = 90;
    }

    function update() {
        // Keyboard Crosshair Movement
        if (gameState === 'AIMING') {
            if (keys.ArrowLeft) crosshair.x -= crosshair.speed;
            if (keys.ArrowRight) crosshair.x += crosshair.speed;
            if (keys.ArrowUp) crosshair.y -= crosshair.speed;
            if (keys.ArrowDown) crosshair.y += crosshair.speed;
            
            crosshair.x = Math.max(goal.x + 20, Math.min(goal.x + goal.w - 20, crosshair.x));
            crosshair.y = Math.max(goal.y + 20, Math.min(goal.y + goal.h - 20, crosshair.y));
        }

        // Keeper movement
        keeper.x += keeper.speed * keeper.dir;
        if (keeper.x < goal.x + 30 || keeper.x > goal.x + goal.w - 30 - keeper.w) {
            keeper.dir *= -1;
        }

        // Ball flight mechanics
        if (gameState === 'SHOOTING') {
            ball.x += ball.vx;
            ball.y += ball.vy;
            ball.scale = Math.max(0.4, 1 - (ball.startY - ball.y) / 600);

            // Check Goal line collision (y around 120)
            if (ball.y <= goal.y + goal.h / 2) {
                // Check Keeper Save
                const keeperBox = {
                    x: keeper.x,
                    y: keeper.y,
                    w: keeper.w,
                    h: keeper.h
                };

                if (
                    ball.x >= keeperBox.x &&
                    ball.x <= keeperBox.x + keeperBox.w &&
                    ball.y >= keeperBox.y &&
                    ball.y <= keeperBox.y + keeperBox.h
                ) {
                    // SAVED!
                    playSound('saved');
                    createParticles(ball.x, ball.y, '#ec4899');
                    gameState = 'RESOLVED';
                    showMessage("SAVED BY KEEPER!");
                    setTimeout(triggerGameOver, 1500);
                } else if (
                    ball.x >= goal.x &&
                    ball.x <= goal.x + goal.w &&
                    ball.y >= goal.y &&
                    ball.y <= goal.y + goal.h
                ) {
                    // GOAL!
                    playSound('score');
                    createParticles(ball.x, ball.y, '#22c55e');
                    score++;
                    scoreEl.textContent = score;
                    gameState = 'RESOLVED';
                    showMessage("GOAL! +1");
                    setTimeout(resetRound, 1200);
                } else {
                    // MISSED / OUTSIDE
                    playSound('saved');
                    gameState = 'RESOLVED';
                    showMessage("MISSED!");
                    setTimeout(triggerGameOver, 1500);
                }
            }
        }

        // Particles update
        for (let i = particles.length - 1; i >= 0; i--) {
            let p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= 0.03;
            if (p.alpha <= 0) {
                particles.splice(i, 1);
            }
        }

        if (messageTimer > 0) messageTimer--;
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Neon Pitch Background
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Pitch Perspective Lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.lineWidth = 2;
        
        // Center circle / arc
        ctx.beginPath();
        ctx.arc(400, 500, 180, Math.PI, 0, false);
        ctx.stroke();

        // Penalty spot
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(400, 420, 4, 0, Math.PI * 2);
        ctx.fill();

        // Goal Net / Frame
        ctx.strokeStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4;
        ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);

        // Goal Net pattern
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.lineWidth = 1;
        for (let i = goal.x + 20; i < goal.x + goal.w; i += 20) {
            ctx.beginPath();
            ctx.moveTo(i, goal.y);
            ctx.lineTo(i, goal.y + goal.h);
            ctx.stroke();
        }
        for (let j = goal.y + 20; j < goal.y + goal.h; j += 20) {
            ctx.beginPath();
            ctx.moveTo(goal.x, j);
            ctx.lineTo(goal.x + goal.w, j);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;

        // Cyber Goalkeeper
        ctx.fillStyle = '#ec4899';
        ctx.shadowColor = '#ec4899';
        ctx.shadowBlur = 15;
        ctx.fillRect(keeper.x, keeper.y, keeper.w, keeper.h);
        // Keeper glowing eyes
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(keeper.x + 10, keeper.y + 10, 8, 4);
        ctx.fillRect(keeper.x + keeper.w - 18, keeper.y + 10, 8, 4);
        ctx.shadowBlur = 0;

        // Crosshair / Aiming Reticle
        if (gameState === 'AIMING') {
            ctx.strokeStyle = '#22c55e';
            ctx.shadowColor = '#22c55e';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(crosshair.x, crosshair.y, crosshair.radius, 0, Math.PI * 2);
            ctx.moveTo(crosshair.x - crosshair.radius - 4, crosshair.y);
            ctx.lineTo(crosshair.x + crosshair.radius + 4, crosshair.y);
            ctx.moveTo(crosshair.x, crosshair.y - crosshair.radius - 4);
            ctx.lineTo(crosshair.x, crosshair.y + crosshair.radius + 4);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Aim line trajectory preview
            ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(ball.startX, ball.startY);
            ctx.lineTo(crosshair.x, crosshair.y);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Ball
        const currentRadius = ball.radius * ball.scale;
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, currentRadius, 0, Math.PI * 2);
        ctx.fill();
        // Ball neon core
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, currentRadius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Particles
        for (let p of particles) {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }

        // Floating Message Banner
        if (messageTimer > 0) {
            ctx.font = 'bold 32px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = messageText.includes('GOAL') ? '#22c55e' : '#ec4899';
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = 20;
            ctx.fillText(messageText, canvas.width / 2, canvas.height / 2 - 40);
            ctx.shadowBlur = 0;
        }
    }

    function loop() {
        update();
        draw();
        requestAnimationFrame(loop);
    }

    // Start loop
    requestAnimationFrame(loop);
})();
