(function() {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const scoreVal = document.getElementById('score-val');
    const bestVal = document.getElementById('best-val');
    const knivesVal = document.getElementById('knives-val');
    const muteBtn = document.getElementById('mute-btn');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayDesc = document.getElementById('overlay-desc');
    const startBtn = document.getElementById('start-btn');

    let width, height, dpr;
    let audioCtx = null;
    let isMuted = false;

    let gameState = 'START'; // START, PLAYING, GAMEOVER, STAGE_CLEAR
    let score = 0;
    let bestScore = parseInt(localStorage.getItem('cyber_knife_best') || '0', 10);
    let currentStageKnives = 10;
    let knivesRemaining = 10;
    
    let target = {
        x: 0,
        y: 0,
        radius: 65,
        angle: 0,
        speed: 0.02,
        hitKnives: [] // array of angles relative to target center
    };

    let flyingKnife = null; // {x, y, targetY, speed}
    let activeParticles = [];
    let screenShakeTimer = 0;

    bestVal.textContent = bestScore;

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } else if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playSound(type) {
        if (isMuted || !audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === 'throw') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'hit') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.15);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'score') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(880, now + 0.08);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(40, now + 0.4);
            gain.gain.setValueAtTime(0.5, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        }
    }

    function resize() {
        dpr = window.devicePixelRatio || 1;
        width = canvas.parentElement.clientWidth;
        height = canvas.parentElement.clientHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);

        target.x = width / 2;
        target.y = height * 0.3;
    }

    window.addEventListener('resize', resize);
    resize();

    function startGame() {
        initAudio();
        score = 0;
        currentStageKnives = 10;
        scoreVal.textContent = score;
        target.hitKnives = [];
        target.speed = 0.02;
        target.angle = 0;
        spawnNewStage();
        
        overlay.classList.add('hidden');
        gameState = 'PLAYING';
    }

    function spawnNewStage() {
        knivesRemaining = currentStageKnives;
        knivesVal.textContent = knivesRemaining;
        target.hitKnives = [];
    }

    function throwKnife() {
        if (gameState !== 'PLAYING' || flyingKnife !== null) return;
        if (knivesRemaining <= 0) return;

        playSound('throw');
        const startX = width / 2;
        const startY = height - 80;
        const targetY = target.y + target.radius;
        
        flyingKnife = {
            x: startX,
            y: startY,
            targetY: targetY,
            speed: 35
        };
        
        knivesRemaining--;
        knivesVal.textContent = knivesRemaining;
    }

    function createParticles(x, y, color) {
        for (let i = 0; i < 15; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 2;
            activeParticles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                decay: Math.random() * 0.03 + 0.02,
                color: color
            });
        }
    }

    function gameOver() {
        gameState = 'GAMEOVER';
        playSound('gameover');
        screenShakeTimer = 15;
        createParticles(width / 2, target.y, '#ef4444');
        
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('cyber_knife_best', bestScore);
            bestVal.textContent = bestScore;
        }

        setTimeout(() => {
            overlayTitle.textContent = "MISSION FAILED";
            overlayDesc.innerHTML = `Score: ${score}<br>Best: ${bestScore}`;
            startBtn.textContent = "TRY AGAIN";
            overlay.classList.remove('hidden');
        }, 500);
    }

    function update() {
        // Target rotation
        target.angle += target.speed;
        if (target.angle > Math.PI * 2) target.angle -= Math.PI * 2;

        // Flying knife update
        if (flyingKnife) {
            flyingKnife.y -= flyingKnife.speed;
            if (flyingKnife.y <= flyingKnife.targetY) {
                // Check collision
                // Normalize target angle
                const impactAngle = -target.angle;
                // Normalize to 0 - 2PI
                let normAngle = impactAngle % (Math.PI * 2);
                if (normAngle < 0) normAngle += Math.PI * 2;

                // Check against existing hit knives
                let collision = false;
                for (let kAngle of target.hitKnives) {
                    let diff = Math.abs(kAngle - normAngle);
                    if (diff > Math.PI) diff = Math.PI * 2 - diff;
                    if (diff < 0.25) { // collision threshold
                        collision = true;
                        break;
                    }
                }

                if (collision) {
                    // Hit existing knife -> Game Over
                    flyingKnife = null;
                    gameOver();
                } else {
                    // Successful hit
                    target.hitKnives.push(normAngle);
                    playSound('hit');
                    createParticles(width / 2, target.y + target.radius, '#38bdf8');
                    flyingKnife = null;

                    score += 10;
                    scoreVal.textContent = score;
                    playSound('score');

                    // Check stage clear
                    if (knivesRemaining <= 0) {
                        gameState = 'STAGE_CLEAR';
                        setTimeout(() => {
                            currentStageKnives = Math.min(15, currentStageKnives + 2);
                            target.speed += 0.005;
                            spawnNewStage();
                            gameState = 'PLAYING';
                        }, 400);
                    }
                }
            }
        }

        // Particles update
        for (let i = activeParticles.length - 1; i >= 0; i--) {
            let p = activeParticles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= p.decay;
            if (p.alpha <= 0) {
                activeParticles.splice(i, 1);
            }
        }

        if (screenShakeTimer > 0) {
            screenShakeTimer--;
        }
    }

    function draw() {
        ctx.save();
        
        if (screenShakeTimer > 0) {
            const shakeX = (Math.random() - 0.5) * 8;
            const shakeY = (Math.random() - 0.5) * 8;
            ctx.translate(shakeX, shakeY);
        }

        ctx.clearRect(0, 0, width, height);

        // Draw Target Core
        ctx.save();
        ctx.translate(target.x, target.y);
        
        // Outer glow ring
        ctx.beginPath();
        ctx.arc(0, 0, target.radius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Main target circle
        ctx.beginPath();
        ctx.arc(0, 0, target.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#38bdf8';
        ctx.stroke();

        // Target rotating cyber grid accents
        ctx.rotate(target.angle);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-target.radius + 10, 0);
        ctx.lineTo(target.radius - 10, 0);
        ctx.moveTo(0, -target.radius + 10);
        ctx.lineTo(0, target.radius - 10);
        ctx.stroke();

        // Draw embedded knives on target
        for (let kAngle of target.hitKnives) {
            ctx.save();
            ctx.rotate(kAngle);
            // Draw knife pointing inward/outward
            ctx.translate(0, target.radius);
            
            // Knife blade
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-3, 0, 6, 35);
            // Knife handle
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(-5, 35, 10, 15);
            
            ctx.restore();
        }

        ctx.restore(); // restore target translation

        // Draw Flying Knife
        if (flyingKnife) {
            ctx.save();
            ctx.translate(flyingKnife.x, flyingKnife.y);
            // Blade
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-3, -35, 6, 35);
            // Handle
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(-5, 0, 10, 15);
            ctx.restore();
        }

        // Draw waiting launcher knife at bottom
        if (gameState === 'PLAYING' && !flyingKnife && knivesRemaining > 0) {
            const startX = width / 2;
            const startY = height - 80;
            ctx.save();
            ctx.translate(startX, startY);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-3, -35, 6, 35);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(-5, 0, 10, 15);
            ctx.restore();
        }

        // Draw particles
        for (let p of activeParticles) {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
            ctx.restore();
        }

        ctx.restore(); // restore screenshake
    }

    function loop() {
        update();
        draw();
        requestAnimationFrame(loop);
    }

    // Input Handlers
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault();
            throwKnife();
        }
    });

    canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        throwKnife();
    });

    startBtn.addEventListener('click', () => {
        startGame();
    });

    muteBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    // Start loop
    requestAnimationFrame(loop);
})();
