(function() {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const scoreValEl = document.getElementById('score-val');
  const bestValEl = document.getElementById('best-val');
  const waveValEl = document.getElementById('wave-val');
  const startOverlay = document.getElementById('start-overlay');
  const gameOverOverlay = document.getElementById('game-over-overlay');
  const finalScoreEl = document.getElementById('final-score');
  const finalBestEl = document.getElementById('final-best');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const touchShootBtn = document.getElementById('touch-shoot');

  // Audio Synthesizer
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playSound(type) {
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'laser') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'explosion') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.25);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'powerup') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'hit') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.06);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);
      }
    } catch(e) {}
  }

  // Game Variables
  const CANVAS_WIDTH = 480;
  const CANVAS_HEIGHT = 640;
  let gameState = 'START'; // START, PLAYING, GAMEOVER
  let score = 0;
  let bestScore = 0;
  let wave = 1;
  let enemiesToSpawn = 0;
  let spawnTimer = 0;
  let keys = {};
  let isTouchFiring = false;
  let isPointerDown = false;
  let pointerX = 0;
  let pointerY = 0;

  // Load Best Score
  try {
    bestScore = parseInt(localStorage.getItem('galaxy_star_shooter_best')) || 0;
  } catch (e) {
    bestScore = 0;
  }
  bestValEl.textContent = bestScore;

  // Starfield Background
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      size: Math.random() * 2 + 0.5,
      speed: Math.random() * 2 + 0.5,
      alpha: Math.random() * 0.7 + 0.3
    });
  }

  // Game Objects
  let player = {};
  let playerBullets = [];
  let enemyBullets = [];
  let enemies = [];
  let powerups = [];
  let particles = [];
  let floatingTexts = [];

  function resetPlayer() {
    player = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 70,
      width: 36,
      height: 36,
      speed: 6,
      hp: 3,
      maxHp: 3,
      shield: 0,
      weaponLevel: 1,
      shootCooldown: 0,
      shootRate: 10,
      invulnerable: 0
    };
  }

  function initGame() {
    score = 0;
    wave = 1;
    scoreValEl.textContent = score;
    waveValEl.textContent = wave;
    resetPlayer();
    playerBullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    floatingTexts = [];
    startWave(wave);
  }

  function startWave(w) {
    waveValEl.textContent = w;
    enemiesToSpawn = 8 + w * 4;
    spawnTimer = 0;
    addFloatingText(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40, 'WAVE ' + w, '#38bdf8', 30);
  }

  // Spawners
  function spawnEnemy() {
    if (enemiesToSpawn <= 0) return;
    enemiesToSpawn--;

    const rand = Math.random();
    let enemyType = 'asteroid';
    if (rand < 0.4) enemyType = 'asteroid';
    else if (rand < 0.75) enemyType = 'scout';
    else enemyType = 'fighter';

    // Boss every 5 waves
    if (wave % 5 === 0 && enemiesToSpawn === 0 && !enemies.some(e => e.type === 'boss')) {
      enemyType = 'boss';
    }

    if (enemyType === 'asteroid') {
      const radius = Math.random() * 14 + 14;
      enemies.push({
        type: 'asteroid',
        x: Math.random() * (CANVAS_WIDTH - radius * 2) + radius,
        y: -radius,
        radius: radius,
        hp: Math.floor(radius / 8),
        maxHp: Math.floor(radius / 8),
        vx: (Math.random() - 0.5) * 1.5,
        vy: Math.random() * 1.5 + 1.2,
        rotation: 0,
        rotSpeed: (Math.random() - 0.5) * 0.05,
        scoreValue: 50
      });
    } else if (enemyType === 'scout') {
      enemies.push({
        type: 'scout',
        x: Math.random() * (CANVAS_WIDTH - 30) + 15,
        y: -30,
        width: 28,
        height: 28,
        hp: 2,
        maxHp: 2,
        vx: (Math.random() - 0.5) * 3,
        vy: Math.random() * 1.5 + 2,
        shootTimer: 0,
        scoreValue: 100
      });
    } else if (enemyType === 'fighter') {
      enemies.push({
        type: 'fighter',
        x: Math.random() * (CANVAS_WIDTH - 40) + 20,
        y: -40,
        width: 36,
        height: 36,
        hp: 4,
        maxHp: 4,
        vx: Math.sin(Date.now() * 0.002) * 2,
        vy: Math.random() * 1 + 1.2,
        shootTimer: Math.random() * 40,
        scoreValue: 150
      });
    } else if (enemyType === 'boss') {
      enemies.push({
        type: 'boss',
        x: CANVAS_WIDTH / 2,
        y: -80,
        width: 100,
        height: 70,
        hp: 60 + wave * 10,
        maxHp: 60 + wave * 10,
        vx: 2,
        vy: 1,
        targetY: 80,
        shootTimer: 0,
        scoreValue: 1500
      });
    }
  }

  function spawnPowerup(x, y) {
    if (Math.random() > 0.3) return; // 30% drop chance
    const types = ['weapon', 'shield', 'heal', 'bomb'];
    const type = types[Math.floor(Math.random() * types.length)];
    powerups.push({
      type: type,
      x: x,
      y: y,
      radius: 12,
      vy: 1.5
    });
  }

  function addExplosion(x, y, color, count) {
    playSound('explosion');
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: Math.random() * 0.04 + 0.02,
        color: color || '#f97316',
        size: Math.random() * 4 + 2
      });
    }
  }

  function addFloatingText(x, y, text, color, fontSize) {
    floatingTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || '#ffffff',
      fontSize: fontSize || 16,
      alpha: 1,
      vy: -1
    });
  }

  // Input Listeners
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    initAudio();
    if (e.code === 'Space') e.preventDefault();
  });

  window.addEventListener('keyup', e => {
    keys[e.code] = false;
  });

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let clientX = e.clientX;
    let clientY = e.clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    }
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  canvas.addEventListener('mousedown', e => {
    initAudio();
    isPointerDown = true;
    const pos = getCanvasCoords(e);
    pointerX = pos.x;
    pointerY = pos.y;
  });

  canvas.addEventListener('mousemove', e => {
    if (isPointerDown) {
      const pos = getCanvasCoords(e);
      pointerX = pos.x;
      pointerY = pos.y;
    }
  });

  window.addEventListener('mouseup', () => isPointerDown = false);

  canvas.addEventListener('touchstart', e => {
    initAudio();
    isPointerDown = true;
    const pos = getCanvasCoords(e);
    pointerX = pos.x;
    pointerY = pos.y;
  }, { passive: true });

  canvas.addEventListener('touchmove', e => {
    if (isPointerDown) {
      const pos = getCanvasCoords(e);
      pointerX = pos.x;
      pointerY = pos.y;
    }
  }, { passive: true });

  window.addEventListener('touchend', () => isPointerDown = false);

  if (touchShootBtn) {
    touchShootBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      initAudio();
      isTouchFiring = true;
    });
    touchShootBtn.addEventListener('touchend', () => isTouchFiring = false);
    touchShootBtn.addEventListener('mousedown', () => isTouchFiring = true);
    touchShootBtn.addEventListener('mouseup', () => isTouchFiring = false);
  }

  startBtn.addEventListener('click', () => {
    initAudio();
    startOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    gameState = 'PLAYING';
    initGame();
  });

  restartBtn.addEventListener('click', () => {
    initAudio();
    gameOverOverlay.classList.add('hidden');
    gameState = 'PLAYING';
    initGame();
  });

  // Update Logic
  function update() {
    // Starfield animation
    stars.forEach(star => {
      star.y += star.speed;
      if (star.y > CANVAS_HEIGHT) {
        star.y = 0;
        star.x = Math.random() * CANVAS_WIDTH;
      }
    });

    if (gameState !== 'PLAYING') return;

    // Player Invulnerability timer
    if (player.invulnerable > 0) player.invulnerable--;

    // Movement Logic (Keyboard)
    let moveX = 0;
    let moveY = 0;
    if (keys['ArrowLeft'] || keys['KeyA']) moveX -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) moveX += 1;
    if (keys['ArrowUp'] || keys['KeyW']) moveY -= 1;
    if (keys['ArrowDown'] || keys['KeyS']) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      player.x += moveX * player.speed;
      player.y += moveY * player.speed;
    } else if (isPointerDown) {
      // Pointer Follow Drag
      player.x += (pointerX - player.x) * 0.2;
      player.y += (pointerY - player.y) * 0.2;
    }

    // Screen Bounds
    player.x = Math.max(player.width / 2, Math.min(CANVAS_WIDTH - player.width / 2, player.x));
    player.y = Math.max(player.height / 2, Math.min(CANVAS_HEIGHT - player.height / 2, player.y));

    // Firing Logic
    const wantsToFire = keys['Space'] || isTouchFiring || isPointerDown;
    if (player.shootCooldown > 0) player.shootCooldown--;

    if (wantsToFire && player.shootCooldown <= 0) {
      player.shootCooldown = player.shootRate;
      playSound('laser');

      if (player.weaponLevel === 1) {
        playerBullets.push({ x: player.x, y: player.y - 18, vx: 0, vy: -10, radius: 4, color: '#38bdf8' });
      } else if (player.weaponLevel === 2) {
        playerBullets.push({ x: player.x - 10, y: player.y - 14, vx: 0, vy: -10, radius: 4, color: '#38bdf8' });
        playerBullets.push({ x: player.x + 10, y: player.y - 14, vx: 0, vy: -10, radius: 4, color: '#38bdf8' });
      } else if (player.weaponLevel === 3) {
        playerBullets.push({ x: player.x, y: player.y - 18, vx: 0, vy: -10, radius: 4, color: '#38bdf8' });
        playerBullets.push({ x: player.x - 12, y: player.y - 14, vx: -2, vy: -9.5, radius: 4, color: '#38bdf8' });
        playerBullets.push({ x: player.x + 12, y: player.y - 14, vx: 2, vy: -9.5, radius: 4, color: '#38bdf8' });
      } else {
        // Max Spread
        playerBullets.push({ x: player.x - 14, y: player.y - 12, vx: -3, vy: -9, radius: 4, color: '#a855f7' });
        playerBullets.push({ x: player.x - 6, y: player.y - 18, vx: -1, vy: -10, radius: 4, color: '#38bdf8' });
        playerBullets.push({ x: player.x + 6, y: player.y - 18, vx: 1, vy: -10, radius: 4, color: '#38bdf8' });
        playerBullets.push({ x: player.x + 14, y: player.y - 12, vx: 3, vy: -9, radius: 4, color: '#a855f7' });
      }
    }

    // Engine Particles
    if (Math.random() < 0.6) {
      particles.push({
        x: player.x + (Math.random() - 0.5) * 8,
        y: player.y + 16,
        vx: (Math.random() - 0.5) * 1,
        vy: Math.random() * 2 + 2,
        life: 1,
        decay: 0.05,
        color: '#38bdf8',
        size: 3
      });
    }

    // Update Bullets
    playerBullets.forEach((b, index) => {
      b.x += b.vx;
      b.y += b.vy;
      if (b.y < -10 || b.x < -10 || b.x > CANVAS_WIDTH + 10) {
        playerBullets.splice(index, 1);
      }
    });

    enemyBullets.forEach((b, index) => {
      b.x += b.vx;
      b.y += b.vy;
      if (b.y > CANVAS_HEIGHT + 10 || b.x < -10 || b.x > CANVAS_WIDTH + 10) {
        enemyBullets.splice(index, 1);
      } else {
        // Hit Player
        const dist = Math.hypot(b.x - player.x, b.y - player.y);
        if (dist < b.radius + player.width / 3) {
          enemyBullets.splice(index, 1);
          damagePlayer(1);
        }
      }
    });

    // Wave & Enemy Spawning
    spawnTimer++;
    if (spawnTimer > 50 && enemiesToSpawn > 0) {
      spawnEnemy();
      spawnTimer = 0;
    }

    if (enemiesToSpawn <= 0 && enemies.length === 0) {
      wave++;
      startWave(wave);
    }

    // Update Enemies
    enemies.forEach((enemy, eIndex) => {
      if (enemy.type === 'asteroid') {
        enemy.x += enemy.vx;
        enemy.y += enemy.vy;
        enemy.rotation += enemy.rotSpeed;
      } else if (enemy.type === 'scout') {
        enemy.x += enemy.vx;
        enemy.y += enemy.vy;
        if (enemy.x < 20 || enemy.x > CANVAS_WIDTH - 20) enemy.vx *= -1;
      } else if (enemy.type === 'fighter') {
        enemy.y += enemy.vy;
        enemy.x += Math.sin(enemy.y * 0.05) * 2;
        enemy.shootTimer++;
        if (enemy.shootTimer > 90) {
          enemy.shootTimer = 0;
          enemyBullets.push({ x: enemy.x, y: enemy.y + 18, vx: 0, vy: 5, radius: 4 });
        }
      } else if (enemy.type === 'boss') {
        if (enemy.y < enemy.targetY) enemy.y += enemy.vy;
        enemy.x += enemy.vx;
        if (enemy.x < 60 || enemy.x > CANVAS_WIDTH - 60) enemy.vx *= -1;
        enemy.shootTimer++;
        if (enemy.shootTimer > 40) {
          enemy.shootTimer = 0;
          enemyBullets.push({ x: enemy.x - 30, y: enemy.y + 20, vx: -1.5, vy: 4.5, radius: 5 });
          enemyBullets.push({ x: enemy.x, y: enemy.y + 30, vx: 0, vy: 5, radius: 5 });
          enemyBullets.push({ x: enemy.x + 30, y: enemy.y + 20, vx: 1.5, vy: 4.5, radius: 5 });
        }
      }

      // Remove offscreen enemies
      if (enemy.y > CANVAS_HEIGHT + 60) {
        enemies.splice(eIndex, 1);
        return;
      }

      // Bullet Collision with Enemy
      playerBullets.forEach((b, bIndex) => {
        let hit = false;
        if (enemy.type === 'asteroid') {
          hit = Math.hypot(b.x - enemy.x, b.y - enemy.y) < b.radius + enemy.radius;
        } else {
          hit = Math.abs(b.x - enemy.x) < enemy.width / 2 && Math.abs(b.y - enemy.y) < enemy.height / 2;
        }

        if (hit) {
          playSound('hit');
          enemy.hp--;
          playerBullets.splice(bIndex, 1);
          // Spark particles
          for (let p = 0; p < 3; p++) {
            particles.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 3,
              vy: (Math.random() - 0.5) * 3,
              life: 1,
              decay: 0.1,
              color: '#38bdf8',
              size: 2
            });
          }

          if (enemy.hp <= 0) {
            score += enemy.scoreValue;
            scoreValEl.textContent = score;
            addExplosion(enemy.x, enemy.y, enemy.type === 'boss' ? '#ef4444' : '#f97316', enemy.type === 'boss' ? 40 : 15);
            spawnPowerup(enemy.x, enemy.y);
            addFloatingText(enemy.x, enemy.y, '+' + enemy.scoreValue, '#22c55e', 14);
            enemies.splice(eIndex, 1);
          }
        }
      });

      // Enemy Collision with Player
      if (player.invulnerable <= 0) {
        let playerHit = false;
        if (enemy.type === 'asteroid') {
          playerHit = Math.hypot(player.x - enemy.x, player.y - enemy.y) < enemy.radius + player.width / 3;
        } else {
          playerHit = Math.abs(player.x - enemy.x) < (enemy.width + player.width) / 2.5 &&
                    Math.abs(player.y - enemy.y) < (enemy.height + player.height) / 2.5;
        }

        if (playerHit) {
          damagePlayer(1);
          if (enemy.type !== 'boss') {
            addExplosion(enemy.x, enemy.y, '#f97316', 12);
            enemies.splice(eIndex, 1);
          }
        }
      }
    });

    // Powerups Update
    powerups.forEach((p, pIndex) => {
      p.y += p.vy;
      if (p.y > CANVAS_HEIGHT + 20) {
        powerups.splice(pIndex, 1);
      } else if (Math.hypot(p.x - player.x, p.y - player.y) < p.radius + player.width / 2) {
        playSound('powerup');
        if (p.type === 'weapon') {
          player.weaponLevel = Math.min(player.weaponLevel + 1, 4);
          addFloatingText(player.x, player.y - 20, 'WEAPON UP!', '#38bdf8', 16);
        } else if (p.type === 'shield') {
          player.shield = Math.min(player.shield + 2, 3);
          addFloatingText(player.x, player.y - 20, 'SHIELD RECHARGED!', '#38bdf8', 16);
        } else if (p.type === 'heal') {
          player.hp = Math.min(player.hp + 1, player.maxHp);
          addFloatingText(player.x, player.y - 20, 'HEALTH RESTORED!', '#22c55e', 16);
        } else if (p.type === 'bomb') {
          enemies.forEach(e => {
            score += e.scoreValue;
            addExplosion(e.x, e.y, '#eab308', 15);
          });
          enemies = [];
          enemyBullets = [];
          scoreValEl.textContent = score;
          addFloatingText(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 'MEGA BOMB!', '#eab308', 24);
        }
        powerups.splice(pIndex, 1);
      }
    });

    // Particles Update
    particles.forEach((pt, ptIndex) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= pt.decay;
      if (pt.life <= 0) particles.splice(ptIndex, 1);
    });

    // Floating Text Update
    floatingTexts.forEach((ft, ftIndex) => {
      ft.y += ft.vy;
      ft.alpha -= 0.02;
      if (ft.alpha <= 0) floatingTexts.splice(ftIndex, 1);
    });
  }

  function damagePlayer(amount) {
    if (player.invulnerable > 0) return;
    if (player.shield > 0) {
      player.shield -= amount;
      if (player.shield < 0) {
        player.hp += player.shield;
        player.shield = 0;
      }
    } else {
      player.hp -= amount;
    }
    player.invulnerable = 30; // ~0.5s invincibility
    playSound('hit');

    if (player.hp <= 0) {
      addExplosion(player.x, player.y, '#38bdf8', 35);
      triggerGameOver();
    }
  }

  function triggerGameOver() {
    gameState = 'GAMEOVER';
    if (score > bestScore) {
      bestScore = score;
      try {
        localStorage.setItem('galaxy_star_shooter_best', bestScore);
      } catch (e) {}
    }
    bestValEl.textContent = bestScore;
    finalScoreEl.textContent = score;
    finalBestEl.textContent = bestScore;
    setTimeout(() => {
      gameOverOverlay.classList.remove('hidden');
    }, 800);
  }

  // Render Logic
  function render() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Stars
    stars.forEach(star => {
      ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    if (gameState === 'PLAYING' || gameState === 'GAMEOVER') {
      // Draw Player Ship (if alive)
      if (player.hp > 0 && (player.invulnerable % 4 < 2)) {
        ctx.save();
        ctx.translate(player.x, player.y);

        // Shield aura
        if (player.shield > 0) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2 + player.shield;
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Hull
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(16, 14);
        ctx.lineTo(0, 8);
        ctx.lineTo(-16, 14);
        ctx.closePath();
        ctx.fill();

        // Cockpit
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, -2, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Draw Player Bullets
      playerBullets.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Enemy Bullets
      ctx.fillStyle = '#ef4444';
      enemyBullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Enemies
      enemies.forEach(enemy => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);

        if (enemy.type === 'asteroid') {
          ctx.rotate(enemy.rotation);
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const pts = 7;
          for (let i = 0; i < pts; i++) {
            const angle = (i / pts) * Math.PI * 2;
            const r = enemy.radius * (0.8 + Math.sin(i * 3) * 0.2);
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (enemy.type === 'scout') {
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.moveTo(0, 14);
          ctx.lineTo(12, -14);
          ctx.lineTo(-12, -14);
          ctx.closePath();
          ctx.fill();
        } else if (enemy.type === 'fighter') {
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.moveTo(0, 18);
          ctx.lineTo(16, -12);
          ctx.lineTo(0, -4);
          ctx.lineTo(-16, -12);
          ctx.closePath();
          ctx.fill();
        } else if (enemy.type === 'boss') {
          // Main body
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(-enemy.width / 2, -enemy.height / 2, enemy.width, enemy.height);
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(-enemy.width / 4, enemy.height / 4, enemy.width / 2, 10);

          // Boss Health Bar
          ctx.restore();
          ctx.fillStyle = '#334155';
          ctx.fillRect(CANVAS_WIDTH / 2 - 100, 15, 200, 10);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(CANVAS_WIDTH / 2 - 100, 15, Math.max(0, (enemy.hp / enemy.maxHp) * 200), 10);
          return;
        }

        ctx.restore();
      });

      // Draw Powerups
      powerups.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);
        let color = '#38bdf8';
        let char = 'W';
        if (p.type === 'shield') { color = '#38bdf8'; char = 'S'; }
        else if (p.type === 'heal') { color = '#22c55e'; char = 'H'; }
        else if (p.type === 'bomb') { color = '#eab308'; char = 'B'; }
        else if (p.type === 'weapon') { color = '#a855f7'; char = 'W'; }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(char, 0, 1);
        ctx.restore();
      });

      // Draw Particles
      particles.forEach(pt => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = pt.life;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Draw Floating Text
      floatingTexts.forEach(ft => {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.color;
        ctx.font = `bold ${ft.fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });

      // Draw Player HUD Health / Shield Bars
      if (gameState === 'PLAYING') {
        for (let i = 0; i < player.maxHp; i++) {
          ctx.fillStyle = i < player.hp ? '#22c55e' : '#334155';
          ctx.fillRect(15 + i * 18, CANVAS_HEIGHT - 25, 14, 8);
        }
        for (let i = 0; i < player.shield; i++) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(15 + i * 18, CANVAS_HEIGHT - 36, 14, 6);
        }
      }
    }
  }

  // Main Loop
  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  loop();
})();