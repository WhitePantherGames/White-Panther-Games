let audioCtx = null;
let isMuted = false;

const testScreen = document.getElementById('test-screen');
const screenTitle = document.getElementById('screen-title');
const screenInstruction = document.getElementById('screen-instruction');
const bestScoreEl = document.getElementById('best-score');
const lastScoreEl = document.getElementById('last-score');
const muteBtn = document.getElementById('mute-btn');

let gameState = 'IDLE'; // IDLE, READY, GO, RESULT, FALSE_START
let timeoutId = null;
let startTime = 0;
let bestScore = localStorage.getItem('bp_reaction_best') ? parseInt(localStorage.getItem('bp_reaction_best')) : null;

if (bestScore !== null) {
  bestScoreEl.textContent = bestScore;
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(freq, type, duration) {
  if (isMuted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.error(e);
  }
}

function playSound(type) {
  initAudio();
  if (type === 'start') {
    playTone(300, 'sine', 0.1);
  } else if (type === 'go') {
    playTone(600, 'triangle', 0.15);
  } else if (type === 'score') {
    playTone(880, 'sine', 0.2);
  } else if (type === 'fail') {
    playTone(150, 'sawtooth', 0.3);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? '🔇' : '🔊';
});

function setScreenState(state, title, instruction) {
  testScreen.className = '';
  testScreen.classList.add(`state-${state.toLowerCase()}`);
  screenTitle.textContent = title;
  screenInstruction.textContent = instruction;
  gameState = state.toUpperCase();
}

function startTest() {
  initAudio();
  playSound('start');
  setScreenState('ready', 'Wait for Green...', 'Do not click yet!');
  
  const randomDelay = Math.random() * 3000 + 2000; // 2 to 5 seconds
  timeoutId = setTimeout(() => {
    playSound('go');
    setScreenState('go', 'CLICK NOW!', 'Tap or press Space / Enter');
    startTime = performance.now();
  }, randomDelay);
}

function handleInteraction(e) {
  if (e) e.preventDefault();
  initAudio();

  if (gameState === 'IDLE' || gameState === 'RESULT') {
    startTest();
  } else if (gameState === 'READY') {
    // Clicked too early!
    clearTimeout(timeoutId);
    playSound('fail');
    setScreenState('false', 'Too Soon!', 'Click or tap to try again');
    gameState = 'RESULT';
  } else if (gameState === 'GO') {
    const reactionTime = Math.round(performance.now() - startTime);
    playSound('score');
    lastScoreEl.textContent = reactionTime;
    
    if (bestScore === null || reactionTime < bestScore) {
      bestScore = reactionTime;
      bestScoreEl.textContent = bestScore;
      localStorage.setItem('bp_reaction_best', bestScore);
    }
    
    setScreenState('result', `${reactionTime} ms`, 'Click or tap to play again');
    gameState = 'RESULT';
  } else if (gameState === 'FALSE_START') {
    startTest();
  }
}

// Event Listeners for Interaction
testScreen.addEventListener('click', handleInteraction);
testScreen.addEventListener('touchstart', (e) => {
  handleInteraction(e);
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    handleInteraction(e);
  }
});
setScreenState('IDLE', '⚡ Reaction Speed Test', 'Click, tap, or press Space to start');
