
const container = document.getElementById("arena-wrap");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.FogExp2(0x070b14, 0.032);

const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 100);
camera.position.set(0, 6.2, 13.5);
camera.lookAt(0, 1.4, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(680, 382);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// Lights
const ambient = new THREE.AmbientLight(0x94a3b8, 0.85);
scene.add(ambient);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
dirLight.position.set(6, 14, 8);
dirLight.castShadow = true;
scene.add(dirLight);

const cyanLight = new THREE.PointLight(0x38bdf8, 2.2, 18);
cyanLight.position.set(-6, 3, 2);
scene.add(cyanLight);

const redLight = new THREE.PointLight(0xf43f5e, 2.2, 18);
redLight.position.set(6, 3, 2);
scene.add(redLight);

// 3D Arena Floor & Neon Ring
const floorGeo = new THREE.CylinderGeometry(8.5, 9, 0.6, 48);
const floorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 });
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.position.y = -0.3;
floor.receiveShadow = true;
scene.add(floor);

const ringGeo = new THREE.TorusGeometry(8.4, 0.09, 12, 64);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.02;
scene.add(ring);

const gridHelper = new THREE.GridHelper(14, 14, 0x38bdf8, 0x1e293b);
gridHelper.position.y = 0.01;
scene.add(gridHelper);

// Build Articulated 3D Fighter
function buildFighterMesh(bodyHex, visorHex) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35 });
  const visorMat = new THREE.MeshBasicMaterial({ color: visorHex });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.55), bodyMat);
  torso.position.y = 1.45;
  torso.castShadow = true;
  root.add(torso);

  // Head + Ears
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.65, 0.65), bodyMat);
  head.position.y = 2.45;
  head.castShadow = true;
  root.add(head);

  const earGeo = new THREE.ConeGeometry(0.14, 0.34, 4);
  const earL = new THREE.Mesh(earGeo, bodyMat);
  earL.position.set(-0.22, 2.9, 0);
  const earR = new THREE.Mesh(earGeo, bodyMat);
  earR.position.set(0.22, 2.9, 0);
  root.add(earL, earR);

  // Glowing Visor (faces +X by default)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.52), visorMat);
  visor.position.set(0.32, 2.48, 0);
  root.add(visor);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.85, 0.28, 0.28);
  const armR = new THREE.Mesh(armGeo, bodyMat);
  armR.position.set(0.35, 1.75, 0.42);
  const armL = new THREE.Mesh(armGeo, bodyMat);
  armL.position.set(0.2, 1.75, -0.42);
  root.add(armR, armL);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.32, 0.85, 0.32);
  const legR = new THREE.Mesh(legGeo, bodyMat);
  legR.position.set(0.1, 0.45, 0.22);
  const legL = new THREE.Mesh(legGeo, bodyMat);
  legL.position.set(-0.1, 0.45, -0.22);
  root.add(legR, legL);

  // Energy Shield Dome
  const shieldGeo = new THREE.SphereGeometry(1.55, 20, 16);
  const shieldMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.45 });
  const shield = new THREE.Mesh(shieldGeo, shieldMat);
  shield.position.y = 1.5;
  shield.visible = false;
  root.add(shield);

  scene.add(root);
  return { root, armR, legR, shield };
}

let vsCpu = true;
let running = false;
let timeLeft = 60;
let timerInterval = null;
let p1Wins = 0;
let p2Wins = 0;
let shakeTimer = 0;
let projectiles = [];
const keys = {};

function createFighterState(x, z, bodyHex, visorHex) {
  return {
    x, y: 0, z, vx: 0, vy: 0, vz: 0,
    facing: 0, hp: 100, energy: 100,
    blocking: false, atkType: null, atkTimer: 0, hitDone: false, hurtTimer: 0,
    mesh: buildFighterMesh(bodyHex, visorHex),
    accent: visorHex
  };
}

let p1 = createFighterState(-3.2, 0, 0xf8fafc, 0x38bdf8);
let p2 = createFighterState(3.2, 0, 0x334155, 0xf43f5e);

function updateHud() {
  document.getElementById("p1-hp").style.width = `${Math.max(0, p1.hp)}%`;
  document.getElementById("p2-hp").style.width = `${Math.max(0, p2.hp)}%`;
  document.getElementById("p1-en").style.width = `${Math.max(0, p1.energy)}%`;
  document.getElementById("p2-en").style.width = `${Math.max(0, p2.energy)}%`;
  document.getElementById("p1-wins").textContent = `W: ${p1Wins}`;
  document.getElementById("p2-wins").textContent = `W: ${p2Wins}`;
  document.getElementById("round-timer").textContent = timeLeft;
}

function triggerAttack(f, type) {
  if (f.atkTimer > 0 || f.hurtTimer > 0 || f.blocking) return;
  if (type === "blast") {
    if (f.energy < 35) return;
    f.energy -= 35;
    f.atkType = "blast";
    f.atkTimer = 16;

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 14),
      new THREE.MeshBasicMaterial({ color: f.accent })
    );
    const dirX = Math.cos(f.facing);
    const dirZ = -Math.sin(f.facing);
    orb.position.set(f.x + dirX * 1.1, f.y + 1.65, f.z + dirZ * 1.1);
    scene.add(orb);
    projectiles.push({ owner: f, mesh: orb, vx: dirX * 0.28, vz: dirZ * 0.28, life: 70 });
    return;
  }
  f.atkType = type;
  f.atkTimer = type === "punch" ? 15 : 22;
  f.hitDone = false;
}

function startRound() {
  projectiles.forEach(pr => scene.remove(pr.mesh));
  projectiles = [];

  Object.assign(p1, { x: -3.2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hp: 100, energy: 100, blocking: false, atkType: null, atkTimer: 0, hurtTimer: 0 });
  Object.assign(p2, { x: 3.2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hp: 100, energy: 100, blocking: false, atkType: null, atkTimer: 0, hurtTimer: 0 });
  timeLeft = 60;
  updateHud();
  document.getElementById("overlay").classList.add("hidden");
  running = true;

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!running) return;
    timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) endRound(p1.hp >= p2.hp ? "P1" : "P2", "⏰ Time Up!");
  }, 1000);
}

function endRound(winner, reason) {
  running = false;
  clearInterval(timerInterval);
  if (winner === "P1") p1Wins++;
  else p2Wins++;
  updateHud();

  const title = winner === "P1" ? "🏆 White Panther Wins!" : vsCpu ? "💀 Cyber Bot Wins!" : "🏆 Player 2 Wins!";
  document.getElementById("ov-title").textContent = title;
  document.getElementById("ov-sub").textContent = `${reason} • Score: ${p1Wins} - ${p2Wins}`;
  document.getElementById("start-btn").textContent = "Next Round ⚔️";
  document.getElementById("overlay").classList.remove("hidden");
}

function updateCpu() {
  const dx = p1.x - p2.x;
  const dz = p1.z - p2.z;
  const dist = Math.hypot(dx, dz);
  p2.blocking = false;

  if (p1.atkTimer > 0 && dist < 2.2 && Math.random() < 0.35) {
    p2.blocking = true;
    p2.vx = 0;
    p2.vz = 0;
    return;
  }

  if (dist > 1.75) {
    p2.vx = (dx / dist) * 0.085;
    p2.vz = (dz / dist) * 0.085;
    if (dist > 4.2 && p2.energy >= 50 && Math.random() < 0.025) triggerAttack(p2, "blast");
  } else {
    p2.vx = 0;
    p2.vz = 0;
    if (Math.random() < 0.065) triggerAttack(p2, Math.random() < 0.6 ? "punch" : "kick");
  }
  if (p2.y <= 0 && Math.random() < 0.01) p2.vy = 0.25;
}

function updateFighter(f, opp, ctrl) {
  f.energy = Math.min(100, f.energy + 0.16);

  if (ctrl) {
    f.blocking = Boolean(keys[ctrl.block]) && f.y <= 0 && f.atkTimer === 0;
    if (!f.blocking && f.hurtTimer === 0) {
      let mx = 0, mz = 0;
      if (keys[ctrl.left]) mx -= 1;
      if (keys[ctrl.right]) mx += 1;
      if (keys[ctrl.up]) mz -= 1;
      if (keys[ctrl.down]) mz += 1;
      const len = Math.hypot(mx, mz) || 1;
      f.vx = (mx / len) * 0.11;
      f.vz = (mz / len) * 0.11;

      if (keys[ctrl.jump] && f.y <= 0) f.vy = 0.26;
      if (keys[ctrl.punch]) triggerAttack(f, "punch");
      if (keys[ctrl.kick]) triggerAttack(f, "kick");
      if (keys[ctrl.blast]) triggerAttack(f, "blast");
    } else {
      f.vx = 0;
      f.vz = 0;
    }
  }

  // Face opponent in 3D space
  f.facing = Math.atan2(-(opp.z - f.z), opp.x - f.x);

  f.x += f.vx;
  f.z += f.vz;
  f.y += f.vy;
  if (f.y > 0) f.vy -= 0.014;
  else { f.y = 0; f.vy = 0; }

  // Keep inside circular 3D arena
  const rDist = Math.hypot(f.x, f.z);
  if (rDist > 7.4) {
    f.x = (f.x / rDist) * 7.4;
    f.z = (f.z / rDist) * 7.4;
  }

  if (f.hurtTimer > 0) f.hurtTimer--;
  if (f.atkTimer > 0) {
    f.atkTimer--;
    if (!f.hitDone && f.atkType !== "blast" && f.atkTimer === 9) {
      const reach = f.atkType === "punch" ? 1.85 : 2.3;
      const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
      if (dist <= reach && Math.abs(f.y - opp.y) < 1.3) {
        f.hitDone = true;
        const raw = f.atkType === "punch" ? 8 : 13;
        const dmg = opp.blocking ? Math.ceil(raw * 0.25) : raw;
        opp.hp -= dmg;
        opp.x += Math.cos(f.facing) * (opp.blocking ? 0.25 : 0.7);
        opp.z += -Math.sin(f.facing) * (opp.blocking ? 0.25 : 0.7);
        if (!opp.blocking) {
          opp.hurtTimer = 10;
          shakeTimer = 6;
        }
        updateHud();
      }
    }
    if (f.atkTimer === 0) f.atkType = null;
  }

  // Sync 3D Mesh & Limb Animations
  f.mesh.root.position.set(f.x, f.y, f.z);
  f.mesh.root.rotation.y = f.facing;
  f.mesh.shield.visible = f.blocking;
  f.mesh.armR.position.x = f.atkType === "punch" ? 0.95 : 0.35;
  f.mesh.legR.rotation.z = f.atkType === "kick" ? 1.15 : 0;
  f.mesh.root.rotation.z = f.hurtTimer > 0 ? -0.22 : 0;
}

function animate() {
  requestAnimationFrame(animate);

  if (running) {
    updateFighter(p1, p2, { left: "KeyA", right: "KeyD", up: "KeyW", down: "KeyS", jump: "Space", block: "KeyQ", punch: "KeyJ", kick: "KeyK", blast: "KeyL" });
    if (vsCpu) {
      updateCpu();
      updateFighter(p2, p1, null);
    } else {
updateFighter(p2, p1, { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown", jump: "Digit0", block: "ShiftRight", punch: "Digit1", kick: "Digit2", blast: "Digit3" });
}
for (let i = projectiles.length - 1; i >= 0; i--) {
const pr = projectiles[i];
const target = pr.owner === p1 ? p2 : p1;
pr.mesh.position.x += pr.vx;
pr.mesh.position.z += pr.vz;
pr.life--;
const d = Math.hypot(pr.mesh.position.x - target.x, pr.mesh.position.z - target.z);
if (d < 1.15 && Math.abs(pr.mesh.position.y - (target.y + 1.5)) < 1.3) {
const dmg = target.blocking ? 5 : 16;
target.hp -= dmg;
if (!target.blocking) {
target.hurtTimer = 12;
shakeTimer = 8;
}
scene.remove(pr.mesh);
projectiles.splice(i, 1);
updateHud();
} else if (pr.life <= 0) {
scene.remove(pr.mesh);
projectiles.splice(i, 1);
}
}
if (p1.hp <= 0) endRound("P2", "💥 K.O.!");
else if (p2.hp <= 0) endRound("P1", "💥 K.O.!");
} else {
p1.mesh.root.position.set(p1.x, p1.y, p1.z);
p2.mesh.root.position.set(p2.x, p2.y, p2.z);
}
// Dynamic 3D Camera Tracking + Impact Shake
const midX = (p1.x + p2.x) * 0.35;
const shakeX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.35 : 0;
if (shakeTimer > 0) shakeTimer--;
camera.position.x += (midX + shakeX - camera.position.x) * 0.1;
camera.lookAt(midX, 1.4, 0);
renderer.render(scene, camera);
}
document.addEventListener("keydown", (e) => {
if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
keys[e.code] = true;
});
document.addEventListener("keyup", (e) => { keys[e.code] = false; });
const actMap = { left: "KeyA", right: "KeyD", up: "KeyW", down: "KeyS", jump: "Space", block: "KeyQ", punch: "KeyJ", kick: "KeyK", blast: "KeyL" };
document.querySelectorAll(".t-btn").forEach(btn => {
const code = actMap[btn.dataset.act];
btn.addEventListener("touchstart", (e) => { e.preventDefault(); keys[code] = true; });
btn.addEventListener("touchend", (e) => { e.preventDefault(); keys[code] = false; });
btn.addEventListener("mousedown", () => { keys[code] = true; });
btn.addEventListener("mouseup", () => { keys[code] = false; });
});
document.getElementById("mode-cpu").addEventListener("click", () => {
vsCpu = true;
document.getElementById("mode-cpu").classList.add("active");
document.getElementById("mode-pvp").classList.remove("active");
document.getElementById("p2-name").textContent = "CYBER BOT 🤖";
startRound();
});
document.getElementById("mode-pvp").addEventListener("click", () => {
vsCpu = false;
document.getElementById("mode-pvp").classList.add("active");
document.getElementById("mode-cpu").classList.remove("active");
document.getElementById("p2-name").textContent = "PLAYER 2 👤";
startRound();
});
document.getElementById("start-btn").addEventListener("click", startRound);
updateHud();
animate();
