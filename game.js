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
  screen: "menu", // "menu" | "playing"
  currentLevel: 1,
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  fps: 0,
  frameCount: 0,
  fpsTimer: 0,
  centrifugeAngle: 0,
  spinSpeed: 1.4,
  conveyorOffset: 0,
  paused: false,
  keys: new Set(),
  pointer: { x: 0, y: 0, down: false },
  embers: [],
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

function startGame(level = state.currentLevel) {
  state.currentLevel = level;
  state.screen = "playing";
  state.paused = false;
  state.spinSpeed = 1.2 + (level - 1) * 0.6;
  showOverlay(null);
  inGameMenuBtn.classList.remove("hidden");
}

function returnToMenu() {
  state.screen = "menu";
  state.paused = false;
  inGameMenuBtn.classList.add("hidden");
  showOverlay(mainMenu);
}

function setupUI() {
  playBtn.addEventListener("click", () => startGame(state.currentLevel));
  instructionsBtn.addEventListener("click", () => showOverlay(instructionsPanel));
  levelSelectBtn.addEventListener("click", () => showOverlay(levelSelectPanel));
  instructionsBackBtn.addEventListener("click", () => showOverlay(mainMenu));
  levelBackBtn.addEventListener("click", () => showOverlay(mainMenu));
  inGameMenuBtn.addEventListener("click", returnToMenu);

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const level = Number(btn.dataset.level) || 1;
      startGame(level);
    });
  });
}

function setupInput() {
  window.addEventListener("keydown", (e) => {
    state.keys.add(e.code);
    if (e.code === "Space" && state.screen === "playing") {
      state.paused = !state.paused;
    }
    if (e.code === "Escape" && state.screen === "playing") {
      returnToMenu();
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys.delete(e.code);
  });

  canvas.addEventListener("pointermove", (e) => {
    state.pointer.x = e.clientX;
    state.pointer.y = e.clientY;
  });

  canvas.addEventListener("pointerdown", () => {
    state.pointer.down = true;
  });

  window.addEventListener("pointerup", () => {
    state.pointer.down = false;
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

  if (state.screen === "playing" && state.paused) return;

  state.elapsed += dt;

  if (state.screen === "playing") {
    if (state.keys.has("ArrowUp") || state.keys.has("KeyW")) {
      state.spinSpeed = Math.min(8, state.spinSpeed + 2 * dt);
    }
    if (state.keys.has("ArrowDown") || state.keys.has("KeyS")) {
      state.spinSpeed = Math.max(0.2, state.spinSpeed - 2 * dt);
    }
  }

  state.centrifugeAngle += state.spinSpeed * dt;
  state.conveyorOffset = (state.conveyorOffset + 45 * dt) % 24;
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
  const beltH = 18;
  const leftBeltW = width * 0.28;
  const rightBeltX = width * 0.72;
  const rightBeltW = width * 0.28;

  const belts = [
    { x: width * 0.08, y: beltY, w: leftBeltW - width * 0.04, dir: 1 },
    { x: rightBeltX - width * 0.04, y: beltY, w: rightBeltW - width * 0.04, dir: 1 },
  ];

  for (const belt of belts) {
    // Belt frame
    ctx.fillStyle = "#2b190b";
    ctx.strokeStyle = "#8a521d";
    ctx.lineWidth = 2;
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

function drawCentrifugeMachinery(cx, cy, radius) {
  // Support struts & base pedestal
  ctx.strokeStyle = "#5c3412";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.65, cy + radius * 1.15);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + radius * 0.65, cy + radius * 1.15);
  ctx.stroke();

  // Outer machinery housing ring
  ctx.strokeStyle = "#42240c";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 14, 0, Math.PI * 2);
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

  const armCount = 6;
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
  drawConveyorBelts(width, height);
  drawOreContainers(width, height);
  drawCentrifugeMachinery(cx, cy, radius);

  // HUD only when playing
  if (state.screen === "playing") {
    ctx.fillStyle = "rgba(247, 200, 115, 0.85)";
    ctx.font = "14px monospace";
    ctx.fillText(`AMBER CENTRIFUGE - LEVEL ${state.currentLevel}`, 20, 30);
    ctx.fillText(`FPS: ${state.fps} | RPM-ish: ${(state.spinSpeed * 9.55).toFixed(1)}`, 20, 52);
    ctx.fillText(`Controls: [W/S] Speed | [Space] ${state.paused ? "Resume" : "Pause"} | [Esc] Menu`, 20, 74);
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
