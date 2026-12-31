(() => {
  const MUTE_KEY = "wpg_sfx_muted_v1";
  let ctx = null;
  let muted = localStorage.getItem(MUTE_KEY) === "1";
  let lastMotionTime = 0;

  function playTone(freq, endFreq, dur, type = "sine", vol = 0.06) {
    if (muted) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {}
  }

  function playMotion(freq, endFreq, dur = 0.08, type = "triangle", vol = 0.045) {
    const now = performance.now();
    if (now - lastMotionTime < 65) return;
    lastMotionTime = now;
    playTone(freq, endFreq, dur, type, vol);
  }

  window.WPG_SFX = {
    click: () => playTone(460, 620, 0.06, "sine", 0.05),
    move: () => playMotion(260, 380, 0.07, "triangle", 0.045),
    slide: () => playMotion(340, 170, 0.09, "triangle", 0.05),
    swipe: () => playMotion(300, 540, 0.09, "sine", 0.05),
    jump: () => playTone(230, 560, 0.14, "square", 0.06),
    shoot: () => playTone(680, 170, 0.11, "sawtooth", 0.06),
    hit: () => playTone(190, 65, 0.15, "sawtooth", 0.08),
    win: () => {
      playTone(523, 659, 0.12, "triangle", 0.08);
      setTimeout(() => playTone(659, 784, 0.18, "triangle", 0.08), 110);
    },
    over: () => playTone(280, 55, 0.4, "sawtooth", 0.09)
  };

  // Floating Mute Toggle Button
  window.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("wpg-mute-btn")) return;
    const btn = document.createElement("button");
    btn.id = "wpg-mute-btn";
    btn.title = "Toggle Sound Effects";
    btn.textContent = muted ? "🔇" : "🔊";
    Object.assign(btn.style, {
      position: "fixed",
      bottom: "12px",
      right: "12px",
      zIndex: "9998",
      width: "36px",
      height: "36px",
      borderRadius: "50%",
      border: "1px solid #334155",
      background: "rgba(15, 23, 42, 0.85)",
      color: "#f8fafc",
      fontSize: "16px",
      cursor: "pointer"
    });
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      muted = !muted;
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      btn.textContent = muted ? "🔇" : "🔊";
      if (!muted) window.WPG_SFX.click();
    });
    document.body.appendChild(btn);
  });

  // Button & D-pad / Steering clicks
  document.addEventListener("click", (e) => {
    if (e.target.id === "wpg-mute-btn") return;
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.classList.contains("correct")) window.WPG_SFX.win();
    else if (btn.classList.contains("wrong")) window.WPG_SFX.hit();
    else if (btn.classList.contains("blast")) window.WPG_SFX.shoot();
    else if (btn.classList.contains("atk")) window.WPG_SFX.hit();
    else if (btn.classList.contains("steer-btn") || btn.classList.contains("d-btn") || btn.classList.contains("t-btn")) {
      window.WPG_SFX.move();
    } else {
      window.WPG_SFX.click();
    }
  }, true);

  // Keyboard motion, jump, and action triggers
  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      window.WPG_SFX.jump();
    } else if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "KeyA" || e.code === "KeyD") {
      window.WPG_SFX.move();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      window.WPG_SFX.slide();
    } else if (e.code === "KeyL") {
      window.WPG_SFX.shoot();
    } else if (e.code === "KeyJ" || e.code === "KeyK") {
      window.WPG_SFX.hit();
    } else if (/^[A-Za-z0-9]$/.test(e.key) || e.key === "Backspace" || e.key === "Enter") {
      window.WPG_SFX.click();
    }
  });

  // Mobile Touch Swipes & Canvas Taps
  let touchStartX = 0;
  let touchStartY = 0;
  document.addEventListener("touchstart", (e) => {
    if (e.target.id === "wpg-mute-btn" || e.target.closest("button")) return;
    if (e.touches[0]) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
    if (e.target.tagName === "CANVAS") {
      window.WPG_SFX.move();
    }
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    if (!e.changedTouches[0]) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.hypot(dx, dy) > 26) {
      window.WPG_SFX.swipe();
    }
  }, { passive: true });
})();
