// Web Audio API Synthesizer (Ambient Cavern Music & SFX)
let audioCtx = null;
let musicOsc = null;
let musicGain = null;
let audioMuted = false;

function initAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioCtx = new AudioContext();

  // Subtle ambient cavern drone
  musicOsc = audioCtx.createOscillator();
  musicGain = audioCtx.createGain();
  musicOsc.type = "sine";
  musicOsc.frequency.value = 65; // Deep C2 cavern hum
  musicGain.gain.value = audioMuted ? 0 : 0.04;
  musicOsc.connect(musicGain);
  musicGain.connect(audioCtx.destination);
  musicOsc.start();
}

function playSfx(type) {
  if (!audioCtx || audioMuted) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === "collect") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.16);
  } else if (type === "error") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.2);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.start(now);
    osc.stop(now + 0.23);
  } else if (type === "reverse") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.18);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.21);
  } else if (type === "victory") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(554, now + 0.1);
    osc.frequency.setValueAtTime(659, now + 0.2);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.start(now);
    osc.stop(now + 0.46);
  }
}

// Amber Centrifuge - Core Game Loop & Main Menu

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const mainMenu = document.getElementById("mainMenu");
const instructionsPanel = document.getElementById("instructionsPanel");
const levelSelectPanel = document.getElementById("levelSelectPanel");
const playBtn = document.getElementById("playBtn");
const levelSelectBtn = document.getElementById("levelSelectBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const instructionsBackBtn = document.getElementById("instructionsBackBtn");
const levelBackBtn = document.getElementById("levelBackBtn");
const inGameMenuBtn = document.getElementById("inGameMenuBtn");
const levelButtons = document.querySelectorAll(".level-btn");

const state = {
  screen: "menu", // "menu" | "playing" | "paused" | "gameover" | "victory"
  currentLevel: 1,
  unlockedLevel: Number(localStorage.getItem("amberCentrifugeUnlockedLevel")) || 1,
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  fps: 0,
  frameCount: 0,
  fpsTimer: 0,
  centrifugeAngle: 0,
  spinSpeed: 1.6,
  drumAngle: 0,
  drumSpin: 0,
  conveyorOffset: 0,
  conveyorDir: 1,
  centrifugeActivations: 0,
  conveyorFlash: 0,
  score: 0,
  integrity: 3,
  maxIntegrity: 3,
  oreCollected: 0,
  oreTarget: 15,
  lightCollected: 0,
  heavyCollected: 0,
  timeRemaining: 120, // 2-minute timer
  resinDripsEnabled: false,
  spawnTimer: 0,
  dripTimer: 0,
  shakeTime: 0,
  keys: new Set(),
  pointer: { x: 0, y: 0, down: false },
  embers: [],
  orbs: [],
  resinDrips: [],
  resinBuildups: [],
  particles: [],
  feedbackTexts: [],
  ringFlash: { left: 0, right: 0, leftColor: "#ffcf6b", rightColor: "#ffcf6b" },
};

function initEmbers() {
  state.embers = Array.from({ length: 28 }, () => ({
    x: Math.random() * (state.width || window.innerWidth),
    y: Math.random() * (state.height || window.innerHeight),
    r: 1 + Math.random() * 2.5,
    vy: -12 - Math.random() * 22,
    alpha: 0.25 + Math.random() * 0.55,
  }));
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function showOverlay(overlay) {
  mainMenu.classList.add("hidden");
  instructionsPanel.classList.add("hidden");
  levelSelectPanel.classList.add("hidden");
  if (overlay) overlay.classList.remove("hidden");
}

function resetLevelState(level = state.currentLevel) {
  state.currentLevel = level;
  state.spinSpeed = 1.4 + (level - 1) * 0.5;
  state.drumAngle = 0;
  state.drumSpin = 0;
  state.conveyorDir = 1;
  state.centrifugeActivations = 0;
  state.conveyorFlash = 0;
  state.score = 0;
  state.integrity = state.maxIntegrity;
  state.oreCollected = 0;
  state.oreTarget = 10 + level * 5;
  state.lightCollected = 0;
  state.heavyCollected = 0;
  state.timeRemaining = 120; // 2-minute timer
  state.resinDripsEnabled = level > 1; // No active resin drips in Level 1
  state.spawnTimer = 0;
  state.dripTimer = 0;
  state.shakeTime = 0;
  state.orbs = [];
  state.resinDrips = [];
  state.resinBuildups = [];
  state.particles = [];
  state.feedbackTexts = [];
  state.ringFlash = { left: 0, right: 0, leftColor: "#ffcf6b", rightColor: "#ffcf6b" };
}

function startGame(level = state.currentLevel) {
  initAudio();
  resetLevelState(level);
  state.screen = "playing";
  showOverlay(null);
  inGameMenuBtn.classList.remove("hidden");
}

function restartGame() {
  if (state.screen === "menu") return;
  resetLevelState(state.currentLevel);
  state.screen = "playing";
}

function updateLevelSelectUI() {
  levelButtons.forEach((btn) => {
    const level = Number(btn.dataset.level) || 1;
    const locked = level > state.unlockedLevel;
    btn.disabled = locked;
    btn.style.opacity = locked ? "0.45" : "1";
    btn.style.cursor = locked ? "not-allowed" : "pointer";
    const baseText = btn.textContent.replace(" 🔒", "");
    btn.textContent = locked ? `${baseText} 🔒` : baseText;
  });
}

function returnToMenu() {
  state.screen = "menu";
  inGameMenuBtn.classList.add("hidden");
  updateLevelSelectUI();
  showOverlay(mainMenu);
}

function setupUI() {
  updateLevelSelectUI();
  playBtn.addEventListener("click", () => startGame(state.currentLevel));
  instructionsBtn.addEventListener("click", () => showOverlay(instructionsPanel));
  levelSelectBtn.addEventListener("click", () => {
    updateLevelSelectUI();
    showOverlay(levelSelectPanel);
  });
  instructionsBackBtn.addEventListener("click", () => showOverlay(mainMenu));
  levelBackBtn.addEventListener("click", () => showOverlay(mainMenu));
  inGameMenuBtn.addEventListener("click", returnToMenu);

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const level = Number(btn.dataset.level) || 1;
      if (level <= state.unlockedLevel) {
        startGame(level);
      }
    });
  });
}

function setupInput() {
  window.addEventListener("keydown", (e) => {
    state.keys.add(e.code);
    if (e.code === "Space" || e.code === "KeyP") {
      if (state.screen === "playing") {
        state.screen = "paused";
      } else if (state.screen === "paused") {
        state.screen = "playing";
      }
    }
    if (e.code === "KeyR" && state.screen !== "menu") {
      restartGame();
    }
    if (e.code === "Enter" && state.screen === "victory") {
      startGame(Math.min(3, state.currentLevel + 1));
    }
    if (e.code === "KeyM") {
      audioMuted = !audioMuted;
      if (musicGain) musicGain.gain.value = audioMuted ? 0 : 0.04;
    }
    if (e.code === "Escape" && state.screen !== "menu") {
      returnToMenu();
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys.delete(e.code);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (state.pointer.down && state.screen === "playing") {
      const dx = e.clientX - state.pointer.x;
      state.drumSpin = Math.max(-8, Math.min(8, state.drumSpin + dx * 0.04));
    }
    state.pointer.x = e.clientX;
    state.pointer.y = e.clientY;
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (state.screen === "playing") {
        e.preventDefault();
        state.drumSpin = Math.max(-8, Math.min(8, state.drumSpin + e.deltaY * 0.01));
      }
    },
    { passive: false }
  );

  canvas.addEventListener("pointerdown", (e) => {
    state.pointer.down = true;
    state.pointer.x = e.clientX;
    state.pointer.y = e.clientY;

    // Clicking an orb, hazard, or resin drip in-game: refine/deflect/clear it!
    // Clicking a resin buildup chips it away!
    if (state.screen === "playing") {
      for (let i = state.resinBuildups.length - 1; i >= 0; i--) {
        const b = state.resinBuildups[i];
        const dx = b.x - e.clientX;
        const dy = b.y - e.clientY;
        if (dx * dx + dy * dy <= (b.r + 16) * (b.r + 16)) {
          spawnParticles(b.x, b.y, "#d97706", 10);
          addFeedback(b.x, b.y - 10, "RESIN CHIPPED!", "#fbbf24");
          state.score += 10;
          state.resinBuildups.splice(i, 1);
          return;
        }
      }

      for (let i = state.resinDrips.length - 1; i >= 0; i--) {
        const drip = state.resinDrips[i];
        const dx = drip.x - e.clientX;
        const dy = drip.y - e.clientY;
        if (dx * dx + dy * dy <= (drip.r + 16) * (drip.r + 16)) {
          spawnParticles(drip.x, drip.y, "#fbbf24", 10);
          addFeedback(drip.x, drip.y - 10, "+10 DRIP CLEARED!", "#fbbf24");
          state.score += 10;
          state.resinDrips.splice(i, 1);
          return;
        }
      }

      for (let i = state.orbs.length - 1; i >= 0; i--) {
        const orb = state.orbs[i];
        const dx = orb.x - e.clientX;
        const dy = orb.y - e.clientY;
        if (dx * dx + dy * dy <= (orb.r + 16) * (orb.r + 16)) {
          if (orb.type === "hazard") {
            spawnParticles(orb.x, orb.y, "#a855f7", 8);
            state.score += 5;
          } else {
            spawnParticles(orb.x, orb.y, "#ffcf6b", 10);
            state.score += 15;
            state.oreCollected++;
          }
          state.orbs.splice(i, 1);
          break;
        }
      }
    }
  });

  window.addEventListener("pointerup", () => {
    state.pointer.down = false;
  });
}

function triggerCentrifugeActivation(cx, cy, radius) {
  state.centrifugeActivations++;
  if (state.centrifugeActivations % 3 === 0) {
    state.conveyorDir *= -1;
    state.conveyorFlash = 0.6;
    playSfx("reverse");
    addFeedback(cx, cy + radius * 1.1, "CONVEYORS REVERSED!", "#38bdf8");
  }
}

function addFeedback(x, y, text, color) {
  state.feedbackTexts.push({
    x,
    y,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
  });
}

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 120;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 2 + Math.random() * 3,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      color,
    });
  }
}

const ORE_TYPES = [
  { name: "amber", color: "#ffcf6b", glow: "#ff9900", shape: "circle", density: 0.8, type: "amber", points: 10, r: 9 },
  { name: "quartz", color: "#fde68a", glow: "#fbbf24", shape: "diamond", density: 1.1, type: "amber", points: 15, r: 10 },
  { name: "pyrite", color: "#f59e0b", glow: "#d97706", shape: "hex", density: 1.4, type: "amber", points: 20, r: 10 },
  { name: "slag", color: "#8b5cf6", glow: "#ef4444", shape: "triangle", density: 1.6, type: "hazard", points: 5, r: 11 },
];

function spawnResinDrip() {
  const cx = state.width / 2;
  const x = cx + (Math.random() - 0.5) * state.width * 0.55;
  state.resinDrips.push({
    x,
    y: state.height * 0.13,
    vy: 65 + state.currentLevel * 18 + Math.random() * 30,
    r: 10,
    hardened: 0, // 0 = liquid, 1 = hardened
  });
}

function spawnOrb() {
  const cx = state.width / 2;
  const cy = state.height * 0.47;
  const spawnFromTop = Math.random() < 0.7;
  const x = spawnFromTop
    ? cx + (Math.random() - 0.5) * state.width * 0.45
    : Math.random() < 0.5
      ? state.width * 0.12
      : state.width * 0.88;
  const y = spawnFromTop ? state.height * 0.14 : state.height * 0.72;

  const angle = Math.atan2(cy - y, cx - x);
  const hazardChance = Math.min(0.4, 0.2 + state.currentLevel * 0.05);
  const oreDef =
    Math.random() < hazardChance
      ? ORE_TYPES[3]
      : ORE_TYPES[Math.floor(Math.random() * 3)];

  // Lighter density ores move faster; heavier ores have more inertia
  const baseSpeed = 75 + state.currentLevel * 20 + Math.random() * 35;
  const speed = baseSpeed / Math.sqrt(oreDef.density);

  state.orbs.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: oreDef.r,
    type: oreDef.type,
    color: oreDef.color,
    glow: oreDef.glow,
    shape: oreDef.shape,
    density: oreDef.density,
    points: oreDef.points,
    rot: Math.random() * Math.PI * 2,
  });
}

function update(dt) {
  // Floating amber embers
  for (const ember of state.embers) {
    ember.y += ember.vy * dt;
    if (ember.y < -10) {
      ember.y = state.height + 10;
      ember.x = Math.random() * state.width;
    }
  }

  if (state.screen === "menu") {
    state.centrifugeAngle += 0.8 * dt;
    state.conveyorOffset = (state.conveyorOffset + 35 * dt) % 24;
    return;
  }

  if (state.screen !== "playing") return;

  state.elapsed += dt;
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.ringFlash.left > 0) state.ringFlash.left = Math.max(0, state.ringFlash.left - dt);
  if (state.ringFlash.right > 0) state.ringFlash.right = Math.max(0, state.ringFlash.right - dt);
  if (state.conveyorFlash > 0) state.conveyorFlash = Math.max(0, state.conveyorFlash - dt);

  if (state.keys.has("ArrowUp") || state.keys.has("KeyW")) {
    state.spinSpeed = Math.min(8, state.spinSpeed + 2.5 * dt);
  }
  if (state.keys.has("ArrowDown") || state.keys.has("KeyS")) {
    state.spinSpeed = Math.max(0.3, state.spinSpeed - 2.5 * dt);
  }

  // Keyboard controls to spin the density drums (A/D or Left/Right)
  if (state.keys.has("ArrowLeft") || state.keys.has("KeyA")) {
    state.drumSpin = Math.max(-8, state.drumSpin - 10 * dt);
  }
  if (state.keys.has("ArrowRight") || state.keys.has("KeyD")) {
    state.drumSpin = Math.min(8, state.drumSpin + 10 * dt);
  }
  // Smooth damping on drum spin
  state.drumSpin *= Math.pow(0.25, dt);
  state.drumAngle += state.drumSpin * dt;

  state.centrifugeAngle += state.spinSpeed * dt;
  state.conveyorOffset = (state.conveyorOffset + 45 * state.conveyorDir * dt + 24) % 24;

  // Spawn orbs
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnOrb();
    state.spawnTimer = Math.max(0.45, 1.3 - state.currentLevel * 0.18);
  }

  const cx = state.width / 2;
  const cy = state.height * 0.47;
  const radius = Math.min(state.width, state.height) * 0.21;

  // Rotor capsule positions for sprite collision (2-node centrifuge in Level 1)
  const capsules = [];
  const armCount = state.currentLevel === 1 ? 2 : 6;
  for (let i = 0; i < armCount; i++) {
    const a = state.centrifugeAngle + (i * Math.PI * 2) / armCount;
    capsules.push({
      x: cx + Math.cos(a) * radius,
      y: cy + Math.sin(a) * radius,
      r: 10,
    });
  }

  // Move orbs & check collisions
  for (let i = state.orbs.length - 1; i >= 0; i--) {
    const orb = state.orbs[i];

    // Subtle centrifugal swirl & drum-driven density separation
    const dxCenter = orb.x - cx;
    const dyCenter = orb.y - cy;
    const distCenter = Math.hypot(dxCenter, dyCenter);
    if (distCenter < radius * 1.55 && distCenter > 1) {
      const swirl = (state.spinSpeed * 18) / orb.density;
      orb.x += (-dyCenter / distCenter) * swirl * dt;
      orb.y += (dxCenter / distCenter) * swirl * dt;

      // Drum rotation separates mixed ores by density (light vs heavy)
      if (Math.abs(state.drumSpin) > 0.05) {
        const sepForce = state.drumSpin * 28 * (1.2 - orb.density);
        orb.x += sepForce * dt;
        // Heavy hazards pushed outward when drums spin fast
        if (orb.type === "hazard") {
          orb.x += (dxCenter / distCenter) * Math.abs(state.drumSpin) * 16 * dt;
          orb.y += (dyCenter / distCenter) * Math.abs(state.drumSpin) * 16 * dt;
        }
      }
    }

    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    orb.rot += (1.5 / orb.density) * dt;

    let hit = false;
    for (const cap of capsules) {
      const dx = orb.x - cap.x;
      const dy = orb.y - cap.y;
      const minDist = orb.r + cap.r;
      if (dx * dx + dy * dy <= minDist * minDist) {
        hit = true;
        if (orb.type === "amber") {
          state.score += orb.points || 10;
          state.oreCollected++;
          triggerCentrifugeActivation(cx, cy, radius);
          spawnParticles(orb.x, orb.y, orb.color || "#ffcf6b", 12);
        } else {
          state.integrity--;
          state.shakeTime = 0.25;
          spawnParticles(orb.x, orb.y, "#ef4444", 14);
        }
        break;
      }
    }

    // Also check core collision
    if (!hit) {
      const dx = orb.x - cx;
      const dy = orb.y - cy;
      if (dx * dx + dy * dy <= (orb.r + 15) * (orb.r + 15)) {
        hit = true;
        if (orb.type === "amber") {
          state.score += 15;
          state.oreCollected++;
          spawnParticles(cx, cy, "#ffcf6b", 12);
        } else {
          state.integrity--;
          state.shakeTime = 0.25;
          spawnParticles(cx, cy, "#ef4444", 14);
        }
      }
    }

    if (hit) {
      state.orbs.splice(i, 1);
      continue;
    }

    // Check outer collector rings around DRUM A (left = light) & DRUM B (right = heavy)
    const drumOffset = radius * 1.45;
    const collectorR = radius * 0.48;
    const distLeft = Math.hypot(orb.x - (cx - drumOffset), orb.y - cy);
    const distRight = Math.hypot(orb.x - (cx + drumOffset), orb.y - cy);

    if (distLeft <= collectorR) {
      if (state.resinBuildups.some((b) => b.target === "drumA")) {
        addFeedback(orb.x, orb.y - 12, "OBSTRUCTED BY RESIN!", "#f59e0b");
        orb.vx = -orb.vx * 0.85;
        orb.vy = -orb.vy * 0.85;
        continue;
      }
      if (state.currentLevel >= 2 && Math.abs(state.drumSpin) < 0.8) {
        state.ringFlash.left = 0.25;
        state.ringFlash.leftColor = "#f59e0b";
        addFeedback(orb.x, orb.y - 12, "SPIN DRUMS FASTER!", "#f59e0b");
        orb.vx = -orb.vx * 0.8;
        orb.vy = -orb.vy * 0.8;
        continue;
      }
      if (orb.type === "amber" && orb.density <= 1.1) {
        state.score += (orb.points || 10) + 10;
        state.oreCollected++;
        state.lightCollected++;
        playSfx("collect");
        triggerCentrifugeActivation(cx, cy, radius);
        state.ringFlash.left = 0.35;
        state.ringFlash.leftColor = "#4ade80";
        addFeedback(orb.x, orb.y - 12, `+${(orb.points || 10) + 10} LIGHT RING!`, "#4ade80");
        spawnParticles(orb.x, orb.y, "#4ade80", 12);
      } else {
        state.integrity = Math.max(0, state.integrity - 1);
        state.shakeTime = 0.25;
        playSfx("error");
        state.ringFlash.left = 0.35;
        state.ringFlash.leftColor = "#ef4444";
        addFeedback(orb.x, orb.y - 12, "WRONG RING!", "#ef4444");
        spawnParticles(orb.x, orb.y, "#ef4444", 12);
      }
      state.orbs.splice(i, 1);
      continue;
    }

    if (distRight <= collectorR) {
      if (state.resinBuildups.some((b) => b.target === "drumB")) {
        addFeedback(orb.x, orb.y - 12, "OBSTRUCTED BY RESIN!", "#f59e0b");
        orb.vx = -orb.vx * 0.85;
        orb.vy = -orb.vy * 0.85;
        continue;
      }
      if (state.currentLevel >= 2 && Math.abs(state.drumSpin) < 0.8) {
        state.ringFlash.right = 0.25;
        state.ringFlash.rightColor = "#f59e0b";
        addFeedback(orb.x, orb.y - 12, "SPIN DRUMS FASTER!", "#f59e0b");
        orb.vx = -orb.vx * 0.8;
        orb.vy = -orb.vy * 0.8;
        continue;
      }
      if (orb.type === "amber" && orb.density > 1.1) {
        state.score += (orb.points || 15) + 10;
        state.oreCollected++;
        state.heavyCollected++;
        playSfx("collect");
        triggerCentrifugeActivation(cx, cy, radius);
        state.ringFlash.right = 0.35;
        state.ringFlash.rightColor = "#4ade80";
        addFeedback(orb.x, orb.y - 12, `+${(orb.points || 15) + 10} HEAVY RING!`, "#4ade80");
        spawnParticles(orb.x, orb.y, "#4ade80", 12);
      } else {
        state.integrity = Math.max(0, state.integrity - 1);
        state.shakeTime = 0.25;
        playSfx("error");
        state.ringFlash.right = 0.35;
        state.ringFlash.rightColor = "#ef4444";
        addFeedback(orb.x, orb.y - 12, orb.type === "hazard" ? "SLAG CONTAMINATION!" : "WRONG RING!", "#ef4444");
        spawnParticles(orb.x, orb.y, "#ef4444", 12);
      }
      state.orbs.splice(i, 1);
      continue;
    }

    // Remove off-screen orbs
    if (orb.x < -40 || orb.x > state.width + 40 || orb.y < -40 || orb.y > state.height + 40) {
      state.orbs.splice(i, 1);
    }
  }

  // Spawn moving hardening resin drips at varying intervals (Level 2+)
  if (state.resinDripsEnabled) {
    state.dripTimer -= dt;
    if (state.dripTimer <= 0) {
      spawnResinDrip();
      const baseInterval = Math.max(0.8, 2.2 - state.currentLevel * 0.4);
      state.dripTimer = baseInterval * (0.6 + Math.random() * 0.9);
    }
  }

  // Move resin drips & check collisions with core, rotor capsules, and density drums
  const drumOffset = radius * 1.45;
  const drumRadius = radius * 0.42;
  for (let i = state.resinDrips.length - 1; i >= 0; i--) {
    const drip = state.resinDrips[i];
    drip.y += drip.vy * dt;
    drip.hardened = Math.min(1, drip.hardened + 0.35 * dt);

    let hitHazard = false;

    // Core collision
    if (Math.hypot(drip.x - cx, drip.y - cy) <= radius * 0.45) {
      hitHazard = true;
      state.spinSpeed = Math.max(0.4, state.spinSpeed * 0.6);
      state.resinBuildups.push({ x: cx, y: cy, r: 22, life: 5, maxLife: 5, target: "core" });
      addFeedback(drip.x, drip.y - 12, "RESIN JAM!", "#ef4444");
    }

    // Rotor capsule collision
    if (!hitHazard) {
      for (const cap of capsules) {
        if (Math.hypot(drip.x - cap.x, drip.y - cap.y) <= drip.r + cap.r) {
          hitHazard = true;
          state.spinSpeed = Math.max(0.4, state.spinSpeed * 0.7);
          state.resinBuildups.push({ x: cap.x, y: cap.y, r: 16, life: 4.5, maxLife: 4.5, target: "core" });
          addFeedback(drip.x, drip.y - 12, "ROTOR GUMMED!", "#ef4444");
          break;
        }
      }
    }

    // Density drum collision (Drum A & Drum B)
    if (!hitHazard) {
      const hitLeftDrum = Math.hypot(drip.x - (cx - drumOffset), drip.y - cy) <= drumRadius + drip.r;
      const hitRightDrum = Math.hypot(drip.x - (cx + drumOffset), drip.y - cy) <= drumRadius + drip.r;
      if (hitLeftDrum || hitRightDrum) {
        hitHazard = true;
        state.drumSpin = 0;
        const target = hitLeftDrum ? "drumA" : "drumB";
        const bx = hitLeftDrum ? cx - drumOffset : cx + drumOffset;
        state.resinBuildups.push({ x: bx, y: cy, r: drumRadius * 0.75, life: 5, maxLife: 5, target });
        addFeedback(drip.x, drip.y - 12, "DRUM GUMMED!", "#ef4444");
      }
    }

    if (hitHazard) {
      state.integrity = Math.max(0, state.integrity - 1);
      state.shakeTime = 0.25;
      playSfx("error");
      spawnParticles(drip.x, drip.y, "#92400e", 14);
      state.resinDrips.splice(i, 1);
      continue;
    }

    if (drip.y > state.height + 20) {
      state.resinDrips.splice(i, 1);
    }
  }

  // Update hardened resin buildups
  for (let i = state.resinBuildups.length - 1; i >= 0; i--) {
    const b = state.resinBuildups[i];
    b.life -= dt;
    if (b.life <= 0) {
      state.resinBuildups.splice(i, 1);
    }
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  // Update floating feedback texts
  for (let i = state.feedbackTexts.length - 1; i >= 0; i--) {
    const fb = state.feedbackTexts[i];
    fb.y -= 28 * dt;
    fb.life -= dt;
    if (fb.life <= 0) state.feedbackTexts.splice(i, 1);
  }

  // Check win/loss state
  if (state.integrity <= 0 || state.timeRemaining <= 0 || state.resinBuildups.length >= 4) {
    state.screen = "gameover";
    playSfx("error");
  } else if (state.oreCollected >= state.oreTarget) {
    state.screen = "victory";
    playSfx("victory");
    const nextLevel = Math.min(3, state.currentLevel + 1);
    if (nextLevel > state.unlockedLevel) {
      state.unlockedLevel = nextLevel;
      localStorage.setItem("amberCentrifugeUnlockedLevel", String(state.unlockedLevel));
    }
  }
}

function drawCavernWalls(width, height) {
  // Top rocky ceiling
  ctx.fillStyle = "#160c05";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height * 0.14);
  const topSteps = 12;
  for (let i = topSteps; i >= 0; i--) {
    const x = (width / topSteps) * i;
    const jag = Math.sin(i * 1.9) * 18 + (i % 2 === 0 ? 12 : -8);
    ctx.lineTo(x, height * 0.12 + jag);
  }
  ctx.closePath();
  ctx.fill();

  // Bottom rocky floor
  ctx.fillStyle = "#140a04";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(width, height);
  ctx.lineTo(width, height * 0.84);
  const botSteps = 14;
  for (let i = botSteps; i >= 0; i--) {
    const x = (width / botSteps) * i;
    const jag = Math.cos(i * 2.1) * 10 + (i % 2 === 0 ? -6 : 6);
    ctx.lineTo(x, height * 0.86 + jag);
  }
  ctx.closePath();
  ctx.fill();

  // Left & right rocky pillars
  ctx.fillStyle = "#1b0f06";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.08, 0);
  ctx.lineTo(width * 0.05, height * 0.4);
  ctx.lineTo(width * 0.09, height * 0.7);
  ctx.lineTo(width * 0.04, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(width * 0.92, 0);
  ctx.lineTo(width * 0.95, height * 0.35);
  ctx.lineTo(width * 0.91, height * 0.68);
  ctx.lineTo(width * 0.96, height);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawCrystalCluster(x, y, scale, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const shards = [
    { dx: -10, h: 28, w: 9, rot: -0.25 },
    { dx: 0, h: 40, w: 11, rot: 0.05 },
    { dx: 11, h: 24, w: 8, rot: 0.3 },
  ];

  ctx.shadowColor = "#ff9d00";
  ctx.shadowBlur = 16;

  for (const s of shards) {
    ctx.save();
    ctx.translate(s.dx, 0);
    ctx.rotate(s.rot);
    ctx.fillStyle = "#f7ad3b";
    ctx.beginPath();
    ctx.moveTo(-s.w / 2, 0);
    ctx.lineTo(0, -s.h);
    ctx.lineTo(s.w / 2, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255, 236, 179, 0.55)";
    ctx.beginPath();
    ctx.moveTo(-s.w / 4, -2);
    ctx.lineTo(0, -s.h + 4);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawGlowingCrystals(width, height) {
  drawCrystalCluster(width * 0.14, height * 0.13, 1.0, Math.PI * 0.95);
  drawCrystalCluster(width * 0.84, height * 0.14, 1.15, Math.PI * 1.05);
  drawCrystalCluster(width * 0.07, height * 0.52, 0.9, Math.PI * 0.48);
  drawCrystalCluster(width * 0.93, height * 0.48, 0.95, -Math.PI * 0.48);
  drawCrystalCluster(width * 0.22, height * 0.87, 0.85, -0.08);
  drawCrystalCluster(width * 0.78, height * 0.87, 0.9, 0.1);
}

function drawConveyorBelts(width, height) {
  const beltY = height * 0.76;
  const leftBeltW = width * 0.28;
  const rightBeltX = width * 0.72;
  const rightBeltW = width * 0.28;

  const belts = [
    { x: width * 0.08, y: beltY, w: leftBeltW - width * 0.04, h: 18 },
    { x: rightBeltX - width * 0.04, y: beltY, w: rightBeltW - width * 0.04, h: 18 },
  ];

  // Additional upper-tier feeder conveyor belts in Level 2+
  if (state.currentLevel >= 2) {
    belts.push(
      { x: width * 0.06, y: height * 0.34, w: width * 0.16, h: 14 },
      { x: width * 0.78, y: height * 0.34, w: width * 0.16, h: 14 }
    );
  }

  for (const belt of belts) {
    const beltH = belt.h;
    // Belt frame
    ctx.fillStyle = "#2b190b";
    ctx.strokeStyle = state.conveyorFlash > 0 ? "#38bdf8" : "#8a521d";
    ctx.lineWidth = state.conveyorFlash > 0 ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(belt.x, belt.y, belt.w, beltH, 8);
    ctx.fill();
    ctx.stroke();

    // Animated treads
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(belt.x + 2, belt.y + 2, belt.w - 4, beltH - 4, 6);
    ctx.clip();

    ctx.strokeStyle = "rgba(247, 173, 59, 0.35)";
    ctx.lineWidth = 2;
    for (let tx = -24 + state.conveyorOffset; tx < belt.w + 24; tx += 24) {
      ctx.beginPath();
      ctx.moveTo(belt.x + tx, belt.y);
      ctx.lineTo(belt.x + tx + 8, belt.y + beltH);
      ctx.stroke();
    }

    // Moving amber ore chunks on belt
    ctx.fillStyle = "#f7ad3b";
    for (let ox = -36 + state.conveyorOffset * 2; ox < belt.w; ox += 72) {
      if (ox > 8 && ox < belt.w - 8) {
        ctx.beginPath();
        ctx.arc(belt.x + ox, belt.y - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawOreContainers(width, height) {
  const containers = [
    { x: width * 0.08, y: height * 0.62, w: 68, h: 64, fill: 0.7 },
    { x: width * 0.85, y: height * 0.62, w: 68, h: 64, fill: 0.45 },
  ];

  for (const c of containers) {
    // Container body
    ctx.fillStyle = "#261508";
    ctx.strokeStyle = "#b86f24";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(c.x, c.y, c.w, c.h, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing amber ore level inside
    const innerH = (c.h - 10) * c.fill;
    ctx.fillStyle = "rgba(247, 173, 59, 0.75)";
    ctx.fillRect(c.x + 6, c.y + c.h - 5 - innerH, c.w - 12, innerH);

    // Rivets
    ctx.fillStyle = "#d9923b";
    ctx.beginPath();
    ctx.arc(c.x + 8, c.y + 8, 2.5, 0, Math.PI * 2);
    ctx.arc(c.x + c.w - 8, c.y + 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDensityDrum(x, y, r, angle, label) {
  ctx.save();
  ctx.translate(x, y);

  // Outer drum housing
  ctx.fillStyle = "#241307";
  ctx.strokeStyle = "#8a521d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating internal mechanical baffles
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = "rgba(247, 173, 59, 0.55)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.25), Math.sin(a) * (r * 0.25));
    ctx.lineTo(Math.cos(a) * (r * 0.85), Math.sin(a) * (r * 0.85));
    ctx.stroke();
  }
  ctx.restore();

  // Central input chamber
  ctx.fillStyle = "#f7ad3b";
  ctx.shadowColor = "#ff9900";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "rgba(255, 236, 179, 0.8)";
  ctx.font = "10px monospace";
  ctx.textAlign = "center";
  ctx.fillText(label, 0, r + 14);
  ctx.textAlign = "left";

  ctx.restore();
}

function drawAdvancedMachinery(width, height) {
  if (state.currentLevel < 2) return;

  // Overhead pressure pipes
  ctx.strokeStyle = "#5c3412";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(width * 0.18, height * 0.15);
  ctx.lineTo(width * 0.82, height * 0.15);
  ctx.stroke();

  // Dual rotating auxiliary gears
  const gearPositions = [
    { x: width * 0.22, y: height * 0.24, r: 22, dir: 1 },
    { x: width * 0.78, y: height * 0.24, r: 22, dir: -1 },
  ];
  for (const g of gearPositions) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(state.centrifugeAngle * 0.8 * g.dir);
    ctx.strokeStyle = "#8a521d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, g.r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (g.r - 6), Math.sin(a) * (g.r - 6));
      ctx.lineTo(Math.cos(a) * (g.r + 6), Math.sin(a) * (g.r + 6));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Visible resin hazard seams on ceiling
  if (state.resinDripsEnabled) {
    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 4);
    ctx.save();
    ctx.fillStyle = `rgba(245, 158, 11, ${0.45 + pulse * 0.4})`;
    ctx.shadowColor = "#f59e0b";
    ctx.shadowBlur = 12;
    for (const rx of [width * 0.34, width * 0.5, width * 0.66]) {
      ctx.beginPath();
      ctx.arc(rx, height * 0.14, 7 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawCentrifugeMachinery(cx, cy, radius) {
  const drumOffset = radius * 1.45;
  const drumRadius = radius * 0.42;

  // Connecting transfer pipes between the two density drums and central chamber
  ctx.strokeStyle = "#5c3412";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - drumOffset, cy);
  ctx.lineTo(cx + drumOffset, cy);
  ctx.stroke();

  // Support struts & base pedestal
  ctx.strokeStyle = "#5c3412";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.65, cy + radius * 1.15);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + radius * 0.65, cy + radius * 1.15);
  ctx.stroke();

  // Two connected density drums driven by player drum controls + idle rotation
  drawDensityDrum(cx - drumOffset, cy, drumRadius, state.centrifugeAngle * 0.5 + state.drumAngle, `DRUM A (LIGHT: ${state.lightCollected})`);
  drawDensityDrum(cx + drumOffset, cy, drumRadius, -state.centrifugeAngle * 0.5 - state.drumAngle, `DRUM B (HEAVY: ${state.heavyCollected})`);

  // Outer collector ring flash feedback
  if (state.ringFlash.left > 0) {
    ctx.save();
    ctx.strokeStyle = state.ringFlash.leftColor;
    ctx.lineWidth = 5;
    ctx.globalAlpha = state.ringFlash.left / 0.35;
    ctx.beginPath();
    ctx.arc(cx - drumOffset, cy, drumRadius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.ringFlash.right > 0) {
    ctx.save();
    ctx.strokeStyle = state.ringFlash.rightColor;
    ctx.lineWidth = 5;
    ctx.globalAlpha = state.ringFlash.right / 0.35;
    ctx.beginPath();
    ctx.arc(cx + drumOffset, cy, drumRadius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Outer collector ring (segmented rotating ring)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-state.centrifugeAngle * 0.5);
  ctx.strokeStyle = "rgba(247, 173, 59, 0.45)";
  ctx.lineWidth = 8;
  ctx.setLineDash([22, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, radius + 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Outer machinery housing ring
  ctx.strokeStyle = "#42240c";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating centrifuge rotor
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.centrifugeAngle);

  ctx.strokeStyle = "rgba(247, 173, 59, 0.45)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  const armCount = state.currentLevel === 1 ? 2 : 6;
  for (let i = 0; i < armCount; i++) {
    const angle = (i * Math.PI * 2) / armCount;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    ctx.strokeStyle = "rgba(247, 173, 59, 0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.fillStyle = "#f7ad3b";
    ctx.shadowColor = "#ff9900";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Core
  ctx.fillStyle = "#ffbf47";
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function render() {
  const { width, height } = state;
  const cx = width / 2;
  const cy = height * 0.47;
  const radius = Math.min(width, height) * 0.21;

  ctx.clearRect(0, 0, width, height);

  ctx.save();
  if (state.shakeTime > 0) {
    ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  }

  // Cavern background layers
  drawCavernWalls(width, height);
  drawGlowingCrystals(width, height);

  // Floating amber embers
  for (const ember of state.embers) {
    ctx.fillStyle = `rgba(255, 190, 75, ${ember.alpha})`;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Machinery & industrial props
  drawAdvancedMachinery(width, height);
  drawConveyorBelts(width, height);
  drawOreContainers(width, height);
  drawCentrifugeMachinery(cx, cy, radius);

  // Orbs & hazards (mixed shapes, colors, and densities)
  for (const orb of state.orbs) {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.rotate(orb.rot || 0);
    ctx.fillStyle = orb.color || (orb.type === "amber" ? "#ffcf6b" : "#8b5cf6");
    ctx.shadowColor = orb.glow || (orb.type === "amber" ? "#ff9900" : "#ef4444");
    ctx.shadowBlur = 12;

    ctx.beginPath();
    if (orb.shape === "diamond") {
      ctx.moveTo(0, -orb.r);
      ctx.lineTo(orb.r, 0);
      ctx.lineTo(0, orb.r);
      ctx.lineTo(-orb.r, 0);
      ctx.closePath();
    } else if (orb.shape === "hex") {
      for (let s = 0; s < 6; s++) {
        const a = (s * Math.PI) / 3;
        const px = Math.cos(a) * orb.r;
        const py = Math.sin(a) * orb.r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (orb.shape === "triangle") {
      for (let s = 0; s < 3; s++) {
        const a = (s * Math.PI * 2) / 3 - Math.PI / 2;
        const px = Math.cos(a) * orb.r;
        const py = Math.sin(a) * orb.r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(0, 0, orb.r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  // Moving hardening resin drips (Level 2+)
  for (const drip of state.resinDrips) {
    ctx.save();
    ctx.translate(drip.x, drip.y);
    ctx.fillStyle = drip.hardened > 0.6 ? "#92400e" : "#f59e0b";
    ctx.shadowColor = drip.hardened > 0.6 ? "#78350f" : "#fbbf24";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -drip.r * 1.4);
    ctx.quadraticCurveTo(drip.r, 0, 0, drip.r);
    ctx.quadraticCurveTo(-drip.r, 0, 0, -drip.r * 1.4);
    ctx.fill();
    ctx.restore();
  }

  // Hardened resin buildups (visual hardening & temporary obstruction)
  for (const b of state.resinBuildups) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.9, (b.life / b.maxLife) + 0.25);
    ctx.fillStyle = "#78350f";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating success/failure feedback text
  for (const fb of state.feedbackTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, fb.life / fb.maxLife);
    ctx.fillStyle = fb.color;
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText(fb.text, fb.x, fb.y);
    ctx.restore();
  }
  ctx.restore();

  // HUD & state overlays
  if (state.screen !== "menu") {
    const mins = Math.floor(state.timeRemaining / 60);
    const secs = Math.floor(state.timeRemaining % 60)
      .toString()
      .padStart(2, "0");
    const remaining = Math.max(0, state.oreTarget - state.oreCollected);
    const pct = Math.min(100, Math.round((state.oreCollected / Math.max(1, state.oreTarget)) * 100));

    ctx.fillStyle = "rgba(247, 200, 115, 0.95)";
    ctx.font = "bold 14px monospace";
    ctx.fillText(
      `LEVEL ${state.currentLevel} | TIME: ${mins}:${secs} | COLLECTED: ${state.oreCollected} | REMAINING: ${remaining} | SCORE: ${state.score} | INTEGRITY: ${"♦".repeat(Math.max(0, state.integrity))}`,
      20,
      28
    );

    ctx.fillStyle = "rgba(230, 190, 131, 0.9)";
    ctx.font = "13px monospace";
    ctx.fillText(
      `OBJECTIVE: Separate ${state.oreTarget} mixed ores into Light (Drum A) & Heavy (Drum B) rings`,
      20,
      48
    );

    // Separation progress bar
    const barX = 20;
    const barY = 58;
    const barW = 260;
    const barH = 12;
    const progress = Math.min(1, state.oreCollected / Math.max(1, state.oreTarget));
    ctx.fillStyle = "rgba(43, 25, 11, 0.85)";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = "#f7ad3b";
    ctx.fillRect(barX, barY, barW * progress, barH);
    ctx.strokeStyle = "rgba(247, 173, 59, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = "#ffcf6b";
    ctx.font = "12px monospace";
    ctx.fillText(`${pct}%`, barX + barW + 10, barY + 10);

    ctx.fillStyle = "rgba(247, 200, 115, 0.75)";
    ctx.font = "12px monospace";
    const drumSpeedLabel = Math.abs(state.drumSpin).toFixed(1);
    const drumStatus = state.currentLevel >= 2 && Math.abs(state.drumSpin) < 0.8 ? "LOW" : "OPTIMAL";
    const convStatus = state.conveyorDir === 1 ? "FORWARD (▶▶)" : "REVERSED (◀◀)";
    const reversalCount = Math.floor(state.centrifugeActivations / 3);
    ctx.fillText(
      `Controls: [W/S] Rotor | [A/D or Drag/Wheel] Drums (${drumSpeedLabel} ${drumStatus}) | CONVEYOR: ${convStatus}`,
      20,
      88
    );
    ctx.fillText(
      `ACTIVATIONS: ${state.centrifugeActivations} | REVERSALS: ${reversalCount} | RESIN DRIPS: ${state.resinDrips.length} | BUILDUPS: ${state.resinBuildups.length}`,
      20,
      106
    );

    if (state.screen === "paused" || state.screen === "gameover" || state.screen === "victory") {
      ctx.fillStyle = "rgba(10, 5, 2, 0.78)";
      ctx.fillRect(0, 0, width, height);

      ctx.textAlign = "center";
      ctx.fillStyle = state.screen === "gameover" ? "#ef4444" : "#ffcf6b";
      ctx.font = "bold 36px system-ui, sans-serif";
      const title =
        state.screen === "paused"
          ? "PAUSED"
          : state.screen === "gameover"
            ? state.timeRemaining <= 0
              ? "TIME EXPIRED - RETRY"
              : state.resinBuildups.length >= 4
                ? "RESIN OVERLOAD - RETRY"
                : "CENTRIFUGE DAMAGED - RETRY"
            : `LEVEL ${state.currentLevel} COMPLETE!`;
      ctx.fillText(title, width / 2, height / 2 - 36);

      ctx.fillStyle = "#e6be83";
      ctx.font = "18px monospace";
      if (state.screen === "paused") {
        ctx.fillText("Press [Space] to Resume | [R] to Restart | [Esc] Menu", width / 2, height / 2 + 12);
      } else {
        ctx.fillText(
          `Separated: ${state.oreCollected}/${state.oreTarget} (Light: ${state.lightCollected}, Heavy: ${state.heavyCollected}) | Score: ${state.score}`,
          width / 2,
          height / 2 + 8
        );
        ctx.fillStyle = "#ffcf6b";
        ctx.font = "16px monospace";
        const actionHint =
          state.screen === "victory"
            ? "Press [Enter] Next Level | [R] Replay | [Esc] Main Menu"
            : "Press [R] Retry Level | [Esc] Main Menu";
        ctx.fillText(actionHint, width / 2, height / 2 + 44);
      }
      ctx.textAlign = "left";
    }
  }
}

function gameLoop(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  state.frameCount++;
  state.fpsTimer += dt;
  if (state.fpsTimer >= 0.5) {
    state.fps = Math.round(state.frameCount / state.fpsTimer);
    state.frameCount = 0;
    state.fpsTimer = 0;
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function init() {
  resizeCanvas();
  initEmbers();
  window.addEventListener("resize", resizeCanvas);
  setupUI();
  setupInput();
  requestAnimationFrame(gameLoop);
}

init();
