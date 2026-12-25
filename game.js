/* Filament Bolometer (0875) — Standalone HTML5 Canvas Rhythm Arcade Game */
(() => {
  "use strict";

  const STORAGE_KEY = "filament_bolometer_0875_v1";

  const defaultSave = {
    unlockedLevel: 1,
    bestScores: { 1: 0, 2: 0 },
    settings: {
      volume: 0.7,
      muted: false,
      visualFx: true,
      shake: true
    }
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultSave);
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(2, Number(parsed.unlockedLevel) || 1)),
        bestScores: {
          1: Number(parsed.bestScores?.[1]) || 0,
          2: Number(parsed.bestScores?.[2]) || 0
        },
        settings: {
          volume: typeof parsed.settings?.volume === "number" ? parsed.settings.volume : 0.7,
          muted: Boolean(parsed.settings?.muted),
          visualFx: parsed.settings?.visualFx !== false,
          shake: parsed.settings?.shake !== false
        }
      };
    } catch {
      return structuredClone(defaultSave);
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  // DOM References
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const hudLevel = document.getElementById("hudLevel");
  const hudScore = document.getElementById("hudScore");
  const hudCombo = document.getElementById("hudCombo");
  const hudAccuracy = document.getElementById("hudAccuracy");
  const hudMapPct = document.getElementById("hudMapPct");
  const hudMapBar = document.getElementById("hudMapBar");
  const hudHeatPct = document.getElementById("hudHeatPct");
  const hudHeatBar = document.getElementById("hudHeatBar");
  const hudEmp = document.getElementById("hudEmp");
  const switchRack = document.getElementById("switchRack");
  const tutorialBanner = document.getElementById("tutorialBanner");
  const tutorialStep = document.getElementById("tutorialStep");
  const tutorialText = document.getElementById("tutorialText");

  const menuOverlay = document.getElementById("menuOverlay");
  const levelOverlay = document.getElementById("levelOverlay");
  const howToOverlay = document.getElementById("howToOverlay");
  const settingsOverlay = document.getElementById("settingsOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resultOverlay = document.getElementById("resultOverlay");

  const menuBestScore = document.getElementById("menuBestScore");
  const bestLvl1 = document.getElementById("bestLvl1");
  const bestLvl2 = document.getElementById("bestLvl2");
  const statusLvl2 = document.getElementById("statusLvl2");
  const btnStartLvl2 = document.getElementById("btnStartLvl2");

  const optVolume = document.getElementById("optVolume");
  const optVolumeVal = document.getElementById("optVolumeVal");
  const optMute = document.getElementById("optMute");
  const optVisualFx = document.getElementById("optVisualFx");
  const optShake = document.getElementById("optShake");

  const resultBadge = document.getElementById("resultBadge");
  const resultTitle = document.getElementById("resultTitle");
  const resultSub = document.getElementById("resultSub");
  const resScore = document.getElementById("resScore");
  const resAcc = document.getElementById("resAcc");
  const resMap = document.getElementById("resMap");
  const resCombo = document.getElementById("resCombo");
  const unlockNotice = document.getElementById("unlockNotice");
  const btnNextLevel = document.getElementById("btnNextLevel");

  const audio = new window.LabAudio();
  let save = loadSave();

  function applySettingsToUI() {
    audio.setVolume(save.settings.volume);
    audio.setMuted(save.settings.muted);
    optVolume.value = Math.round(save.settings.volume * 100);
    optVolumeVal.textContent = `${optVolume.value}%`;
    optMute.checked = save.settings.muted;
    optVisualFx.checked = save.settings.visualFx;
    optShake.checked = save.settings.shake;
  }

  function refreshScoreUI() {
    const overallBest = Math.max(save.bestScores[1], save.bestScores[2]);
    menuBestScore.textContent = String(overallBest).padStart(5, "0");
    bestLvl1.textContent = save.bestScores[1];
    bestLvl2.textContent = save.bestScores[2];
    if (save.unlockedLevel >= 2) {
      statusLvl2.textContent = "AVAILABLE";
      statusLvl2.className = "status-open";
      btnStartLvl2.disabled = false;
      btnStartLvl2.textContent = "Launch Chamber II";
    } else {
      statusLvl2.textContent = "LOCKED";
      statusLvl2.className = "status-locked";
      btnStartLvl2.disabled = true;
      btnStartLvl2.textContent = "Complete Chamber I";
    }
  }

  // Level Definitions
  const LEVELS = {
    1: {
      id: 1,
      roman: "I",
      name: "Single-Lane Tube",
      bpm: 84,
      lanes: [0.52], // normalized y
      switchCount: 2,
      empEnabled: false,
      empInterval: 999,
      empLockDur: 0,
      perfectWindow: 0.19,
      goodWindow: 0.34,
      heatRate: 11,
      coolRate: 18,
      missHeat: 12,
      targets: [
        { lane: 0, x: 0.25, radius: 44, requiredHits: 1 },
        { lane: 0, x: 0.50, radius: 44, requiredHits: 1 },
        { lane: 0, x: 0.75, radius: 44, requiredHits: 1 },
        { lane: 0, x: 0.36, radius: 42, requiredHits: 1 },
        { lane: 0, x: 0.64, radius: 42, requiredHits: 1 },
        { lane: 0, x: 0.50, radius: 46, requiredHits: 1 }
      ]
    },
    2: {
      id: 2,
      roman: "II",
      name: "Dual-Anode Array",
      bpm: 102,
      lanes: [0.39, 0.65],
      switchCount: 3,
      empEnabled: true,
      empInterval: 9.5,
      empLockDur: 3.4,
      perfectWindow: 0.14,
      goodWindow: 0.27,
      heatRate: 16,
      coolRate: 15,
      missHeat: 15,
      targets: [
        { lane: 0, x: 0.24, radius: 38, requiredHits: 1 },
        { lane: 1, x: 0.76, radius: 38, requiredHits: 1 },
        { lane: 0, x: 0.52, radius: 36, requiredHits: 1 },
        { lane: 1, x: 0.30, radius: 36, requiredHits: 1 },
        { lane: 0, x: 0.78, radius: 36, requiredHits: 1 },
        { lane: 1, x: 0.54, radius: 36, requiredHits: 1 },
        { lane: 0, x: 0.36, radius: 34, requiredHits: 1 },
        { lane: 1, x: 0.66, radius: 34, requiredHits: 1 }
      ]
    }
  };

  // Game State
  let state = "menu"; // menu | playing | paused | victory | failure
  let currentLevelId = 1;
  let returnToPauseFromSettings = false;

  let width = 1280;
  let height = 720;
  let dpr = 1;

  // Timing & rhythm
  let time = 0;
  let lastFrame = 0;
  let beatTimer = 0;
  let beatCount = 0;
  let beatPulse = 0;

  // Player / Sensor
  const sensor = {
    x: 640,
    y: 420,
    angle: -Math.PI / 2,
    targetX: 640,
    targetY: 360,
    range: 420,
    strength: 0,
    activeSwitch: 0,
    lastUsedSwitch: 0,
    flash: 0
  };

  const keys = new Set();

  // Level entities
  let switches = [];
  let sources = [];
  let dust = [];
  let particles = [];
  let popups = [];
  let scannedZones = [];

  // Gameplay stats
  let score = 0;
  let combo = 0;
  let maxCombo = 1;
  let hitsPerfect = 0;
  let hitsGood = 0;
  let hitsMiss = 0;
  let heat = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let overheatWarnTimer = 0;

  // EMP
  let empCountdown = 0;
  let empWarnPlayed = false;
  let empFlash = 0;

  // Tutorial (Level 1)
  let tutStage = 0; // 0 aim, 1 reveal, 2 switch, 3 rhythm, 4 done
  let tutSwitchUsed = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sensor.range = Math.min(width, height) * 0.65;
  }

  function initDust() {
    dust = [];
    for (let i = 0; i < 42; i++) {
      dust.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        a: 0.15 + Math.random() * 0.35
      });
    }
  }

  function startLevel(levelId) {
    audio.unlock();
    const lvl = LEVELS[levelId];
    currentLevelId = levelId;
    state = "playing";

    score = 0;
    combo = 0;
    maxCombo = 1;
    hitsPerfect = 0;
    hitsGood = 0;
    hitsMiss = 0;
    heat = 0;
    beatTimer = 0;
    beatCount = 0;
    beatPulse = 0;
    shakeTime = 0;
    empFlash = 0;
    empCountdown = lvl.empInterval;
    empWarnPlayed = false;
    overheatWarnTimer = 0;

    particles = [];
    popups = [];
    scannedZones = [];

    switches = [];
    for (let i = 0; i < lvl.switchCount; i++) {
      switches.push({
        id: i,
        label: `SW-${i + 1}`,
        lockedTimer: 0
      });
    }

    sensor.activeSwitch = 0;
    sensor.lastUsedSwitch = 0;
    sensor.targetX = width * 0.5;
    sensor.targetY = height * lvl.lanes[0];
    sensor.x = width * 0.5;
    sensor.y = height - 74;

    sources = lvl.targets.map((t, idx) => ({
      id: idx,
      lane: t.lane,
      nx: t.x,
      ny: lvl.lanes[t.lane],
      radius: t.radius,
      reveal: levelId === 1 && idx === 0 ? 0.55 : 0.08,
      scanned: false,
      activeOrder: idx,
      anodeHeat: 0,
      pulsePhase: Math.random() * Math.PI * 2,
      // In Level 2, alternate switches nicely by lane
      preferredSwitch: levelId === 1 ? (idx % 2) : (t.lane % lvl.switchCount)
    }));

    tutStage = levelId === 1 ? 0 : 4;
    tutSwitchUsed = false;

    renderSwitchRack();
    hideAllOverlays();
    hud.classList.remove("hidden");
    hudLevel.textContent = lvl.roman;
    updateTutorialBanner();
    updateHUD();
  }

  function hideAllOverlays() {
    [menuOverlay, levelOverlay, howToOverlay, settingsOverlay, pauseOverlay, resultOverlay]
      .forEach((el) => el.classList.add("hidden"));
  }

  function showMenu() {
    state = "menu";
    hud.classList.add("hidden");
    hideAllOverlays();
    refreshScoreUI();
    menuOverlay.classList.remove("hidden");
  }

  function renderSwitchRack() {
    switchRack.innerHTML = "";
    switches.forEach((sw, i) => {
      const btn = document.createElement("button");
      btn.className = "switch-btn";
      if (i === sensor.activeSwitch) btn.classList.add("active");
      if (sw.lockedTimer > 0) btn.classList.add("locked");
      const lockText = sw.lockedTimer > 0 ? ` [${sw.lockedTimer.toFixed(1)}s]` : "";
      btn.innerHTML = `<span class="dot"></span><span>[${i + 1}] ${sw.label}${lockText}</span>`;
      btn.addEventListener("click", () => selectSwitch(i));
      switchRack.appendChild(btn);
    });
  }

  function selectSwitch(idx) {
    if (state !== "playing") return;
    if (idx < 0 || idx >= switches.length) return;
    if (switches[idx].lockedTimer > 0) {
      audio.playMiss();
      spawnPopup(sensor.x, sensor.y - 36, "LOCKED!", "#ff5e5e");
      return;
    }
    if (sensor.activeSwitch !== idx) {
      sensor.activeSwitch = idx;
      sensor.lastUsedSwitch = idx;
      tutSwitchUsed = true;
      audio.playSwitch();
      renderSwitchRack();
    }
  }

  function getActiveSource() {
    // First unscanned source is the primary rhythmic target
    return sources.find((s) => !s.scanned) || null;
  }

  function spawnParticles(x, y, color, count = 14) {
    if (!save.settings.visualFx) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 180;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75,
        r: 2 + Math.random() * 3.5,
        color
      });
    }
  }

  function spawnPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function triggerShake(mag, dur = 0.18) {
    if (!save.settings.shake) return;
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  function getAccuracy() {
    const total = hitsPerfect + hitsGood + hitsMiss;
    if (total === 0) return 100;
    return Math.round(((hitsPerfect * 1 + hitsGood * 0.65) / total) * 100);
  }

  function getMapPct() {
    if (!sources.length) return 0;
    const done = sources.filter((s) => s.scanned).length;
    return Math.round((done / sources.length) * 100);
  }

  function updateTutorialBanner() {
    if (currentLevelId !== 1 || tutStage >= 4) {
      tutorialBanner.classList.add("hidden");
      return;
    }
    tutorialBanner.classList.remove("hidden");
    const steps = [
      ["STEP 1/4", "Aim the bolometer beam over the glowing heat signature."],
      ["STEP 2/4", "Hold your beam steady to reveal the hidden thermal source."],
      ["STEP 3/4", "Press [1] or [2] to switch filaments if needed, then get ready to scan."],
      ["STEP 4/4", "Click or press [SPACE] when the beat ring closes on the target!"]
    ];
    tutorialStep.textContent = steps[tutStage][0];
    tutorialText.textContent = steps[tutStage][1];
  }

  function attemptScan() {
    if (state !== "playing") return;
    audio.unlock();
    sensor.flash = 1;

    const lvl = LEVELS[currentLevelId];
    const sw = switches[sensor.activeSwitch];
    if (sw && sw.lockedTimer > 0) {
      audio.playMiss();
      spawnPopup(sensor.targetX, sensor.targetY - 24, "SWITCH LOCKED", "#ff4f4f");
      return;
    }

    const active = getActiveSource();
    if (!active) return;

    const sx = active.nx * width;
    const sy = active.ny * height;
    const dist = Math.hypot(sensor.targetX - sx, sensor.targetY - sy);

    // Distance to nearest beat pulse (0 = exact beat)
    const beatDur = 60 / lvl.bpm;
    const phase = beatTimer / beatDur; // 0..1
    const distToBeat = Math.min(phase, 1 - phase);

    if (dist <= active.radius * 1.45) {
      let judgment = "MISS";
      let pts = 0;
      let color = "#ff5c5c";

      if (distToBeat <= lvl.perfectWindow) {
        judgment = "PERFECT";
        pts = 300;
        color = "#5ef2cf";
        hitsPerfect++;
        combo++;
        audio.playPerfect();
      } else if (distToBeat <= lvl.goodWindow) {
        judgment = "GOOD";
        pts = 150;
        color = "#ffd57a";
        hitsGood++;
        combo++;
        audio.playGood();
      } else {
        judgment = "OFF-BEAT";
        hitsMiss++;
        combo = 0;
        heat = Math.min(100, heat + lvl.missHeat * 0.7);
        audio.playMiss();
        triggerShake(4, 0.12);
      }

      if (pts > 0) {
        maxCombo = Math.max(maxCombo, combo);
        score += pts * Math.max(1, Math.min(8, combo));
        active.scanned = true;
        active.reveal = 1;
        heat = Math.max(0, heat - 10);
        sensor.lastUsedSwitch = sensor.activeSwitch;
        scannedZones.push({ x: sx, y: sy, r: active.radius * 1.65 });
        spawnParticles(sx, sy, color, judgment === "PERFECT" ? 22 : 12);
        if (currentLevelId === 1 && tutStage < 4) tutStage = 4;

        // Check victory
        if (sources.every((s) => s.scanned)) {
          finishGame(true);
        }
      }
      spawnPopup(sx, sy - active.radius - 12, judgment, color);
    } else {
      // Missed target
      hitsMiss++;
      combo = 0;
      heat = Math.min(100, heat + lvl.missHeat);
      audio.playMiss();
      spawnPopup(sensor.targetX, sensor.targetY - 22, "MISS", "#ff5c5c");
      spawnParticles(sensor.targetX, sensor.targetY, "#ff7b54", 8);
      triggerShake(5, 0.14);
      if (heat >= 100) {
        finishGame(false);
      }
    }
    updateTutorialBanner();
    updateHUD();
  }

  function finishGame(isWin) {
    state = isWin ? "victory" : "failure";
    let unlockedNow = false;

    if (score > save.bestScores[currentLevelId]) {
      save.bestScores[currentLevelId] = score;
    }
    if (isWin && currentLevelId === 1 && save.unlockedLevel < 2) {
      save.unlockedLevel = 2;
      unlockedNow = true;
    }
    saveData(save);

    hud.classList.add("hidden");
    resultOverlay.classList.remove("hidden");

    if (isWin) {
      audio.playVictory();
      resultBadge.textContent = `CHAMBER ${LEVELS[currentLevelId].roman} CALIBRATED`;
      resultTitle.textContent = "Victory";
      resultTitle.style.color = "#5ef2cf";
      resultSub.textContent = "All hidden thermal sources successfully mapped.";
      btnNextLevel.classList.toggle("hidden", currentLevelId >= 2);
    } else {
      audio.playFailure();
      resultBadge.textContent = "ANODE OVERHEATED";
      resultTitle.textContent = "System Failure";
      resultTitle.style.color = "#ff5c5c";
      resultSub.textContent = "Glass anode exceeded safe thermal limits.";
      btnNextLevel.classList.add("hidden");
    }

    resScore.textContent = score;
    resAcc.textContent = `${getAccuracy()}%`;
    resMap.textContent = `${getMapPct()}%`;
    resCombo.textContent = `x${maxCombo}`;
    unlockNotice.classList.toggle("hidden", !unlockedNow);
  }

  function updateHUD() {
    const lvl = LEVELS[currentLevelId];
    hudScore.textContent = String(score).padStart(5, "0");
    hudCombo.textContent = `x${Math.max(1, combo)}`;
    hudAccuracy.textContent = `${getAccuracy()}%`;

    const mapPct = getMapPct();
    hudMapPct.textContent = `${mapPct}%`;
    hudMapBar.style.width = `${mapPct}%`;

    const heatRounded = Math.round(heat);
    hudHeatPct.textContent = `${heatRounded}%`;
    hudHeatBar.style.width = `${Math.min(100, heat)}%`;

    if (!lvl.empEnabled) {
      hudEmp.textContent = "OFF";
      hudEmp.className = "hud-value emp-safe";
    } else if (empCountdown <= 2.5) {
      hudEmp.textContent = `${empCountdown.toFixed(1)}s!`;
      hudEmp.className = "hud-value emp-warn";
    } else {
      hudEmp.textContent = `${empCountdown.toFixed(1)}s`;
      hudEmp.className = "hud-value emp-safe";
    }
  }

  function update(dt) {
    time += dt;

    // Ambient dust drift
    dust.forEach((d) => {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < -10) { d.y = height + 10; d.x = Math.random() * width; }
      if (d.x < -10) d.x = width + 10;
      if (d.x > width + 10) d.x = -10;
    });

    // Particles
    particles = particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      return p.life > 0;
    });

    popups = popups.filter((p) => {
      p.y -= 34 * dt;
      p.life -= dt;
      return p.life > 0;
    });

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    if (state !== "playing") return;

    const lvl = LEVELS[currentLevelId];

    // Keyboard aiming
    const moveSpeed = Math.min(width, height) * 0.62;
    let dx = 0, dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      sensor.targetX = Math.max(60, Math.min(width - 60, sensor.targetX + (dx / len) * moveSpeed * dt));
      sensor.targetY = Math.max(90, Math.min(height - 90, sensor.targetY + (dy / len) * moveSpeed * dt));
    }

    sensor.x = width * 0.5;
    sensor.y = height - 74;
    sensor.angle = Math.atan2(sensor.targetY - sensor.y, sensor.targetX - sensor.x);
    sensor.flash = Math.max(0, sensor.flash - dt * 4.5);

    // Rhythm beat clock
    const beatDur = 60 / lvl.bpm;
    beatTimer += dt;
    if (beatTimer >= beatDur) {
      beatTimer -= beatDur;
      beatCount++;
      beatPulse = 1;
      audio.playBeat(beatCount % 4 === 0);
    }
    beatPulse = Math.max(0, beatPulse - dt * 3.8);

    // Switch EMP recovery
    let rackDirty = false;
    switches.forEach((sw) => {
      if (sw.lockedTimer > 0) {
        sw.lockedTimer = Math.max(0, sw.lockedTimer - dt);
        rackDirty = true;
      }
    });

    // Active EMP Pulse countdown (Level 2)
    if (lvl.empEnabled) {
      empCountdown -= dt;
      if (empCountdown <= 2.2 && !empWarnPlayed) {
        empWarnPlayed = true;
        audio.playEmpWarn();
      }
      if (empCountdown <= 0) {
        empCountdown = lvl.empInterval;
        empWarnPlayed = false;
        empFlash = 1;
        const targetSw = switches[sensor.lastUsedSwitch];
        if (targetSw) {
          targetSw.lockedTimer = lvl.empLockDur;
          // Auto-switch to an available switch so gameplay stays fluid
          const alt = switches.findIndex((s) => s.lockedTimer <= 0);
          if (alt !== -1 && sensor.activeSwitch === sensor.lastUsedSwitch) {
            sensor.activeSwitch = alt;
          }
          rackDirty = true;
        }
        audio.playEmpBlast();
        triggerShake(9, 0.3);
        spawnPopup(width * 0.5, height * 0.25, "EMP PULSE! SWITCH LOCKED", "#ff5c5c");
      }
    }
    empFlash = Math.max(0, empFlash - dt * 2.2);

    if (rackDirty) renderSwitchRack();

    // Detection & Anode overheating
    const active = getActiveSource();
    let maxStrength = 0;
    let heating = false;

    sources.forEach((s) => {
      if (s.scanned) return;
      const sx = s.nx * width;
      const sy = s.ny * height;
      const d = Math.hypot(sensor.targetX - sx, sensor.targetY - sy);
      const onTarget = d <= s.radius * 1.65;
      if (onTarget) {
        const str = 1 - Math.min(1, d / (s.radius * 1.65));
        maxStrength = Math.max(maxStrength, str);
        const wasHidden = s.reveal < 0.7;
        s.reveal = Math.min(1, s.reveal + dt * 1.45);
        if (wasHidden && s.reveal >= 0.7) {
          audio.playReveal();
        }
        // Holding too long on an already revealed anode builds heat
        if (s.reveal >= 0.95) {
          s.anodeHeat = Math.min(100, s.anodeHeat + dt * lvl.heatRate * 0.9);
          heating = true;
        }
      } else {
        s.anodeHeat = Math.max(0, s.anodeHeat - dt * 18);
      }
    });

    sensor.strength = maxStrength;

    if (heating) {
      heat = Math.min(100, heat + dt * lvl.heatRate);
    } else {
      heat = Math.max(0, heat - dt * lvl.coolRate);
    }

    if (heat >= 75) {
      overheatWarnTimer -= dt;
      if (overheatWarnTimer <= 0) {
        overheatWarnTimer = 0.9;
        audio.playOverheatWarn();
      }
    }

    if (heat >= 100) {
      finishGame(false);
    }

    // Level 1 Tutorial progression
    if (currentLevelId === 1 && tutStage < 4 && active) {
      const dist = Math.hypot(sensor.targetX - active.nx * width, sensor.targetY - active.ny * height);
      if (tutStage === 0 && dist <= active.radius * 1.8) {
        tutStage = 1;
        updateTutorialBanner();
      } else if (tutStage === 1 && active.reveal >= 0.92) {
        tutStage = 2;
        updateTutorialBanner();
      } else if (tutStage === 2 && (tutSwitchUsed || time > 9)) {
        tutStage = 3;
        updateTutorialBanner();
      }
    }

    updateHUD();
  }

  function drawBackground() {
    const grad = ctx.createRadialGradient(
      width * 0.5, height * 0.45, 40,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.75
    );
    grad.addColorStop(0, "#151a22");
    grad.addColorStop(0.6, "#0c1015");
    grad.addColorStop(1, "#05070a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle metallic blueprint grid
    ctx.strokeStyle = "rgba(255, 190, 100, 0.04)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Decorative glowing tungsten filaments (especially vivid on menu)
    const filamentCount = 5;
    for (let i = 0; i < filamentCount; i++) {
      const fx = width * (0.12 + i * 0.19);
      const flicker = 0.72 + Math.sin(time * (3 + i) + i * 2.1) * 0.14;
      const alpha = state === "menu" ? 0.34 * flicker : 0.11 * flicker;

      // Glass tube enclosure
      ctx.fillStyle = "rgba(180, 210, 230, 0.025)";
      ctx.strokeStyle = "rgba(180, 150, 110, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(fx - 26, height * 0.14, 52, height * 0.72, 26);
      ctx.fill();
      ctx.stroke();

      // Tungsten coil glow
      const glow = ctx.createRadialGradient(fx, height * 0.5, 4, fx, height * 0.5, 110);
      glow.addColorStop(0, `rgba(255, 174, 66, ${alpha})`);
      glow.addColorStop(1, "rgba(255, 120, 30, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, height * 0.5, 110, 0, Math.PI * 2);
      ctx.fill();

      // Coil zigzag
      ctx.strokeStyle = `rgba(255, 210, 120, ${alpha * 1.9})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let y = height * 0.25; y <= height * 0.75; y += 16) {
        const ox = Math.sin(y * 0.2 + i) * 7;
        if (y === height * 0.25) ctx.moveTo(fx + ox, y);
        else ctx.lineTo(fx + ox, y);
      }
      ctx.stroke();
    }

    // Floating dust motes
    dust.forEach((d) => {
      ctx.fillStyle = `rgba(255, 215, 150, ${d.a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawChamberLanes(lvl) {
    const padX = Math.max(48, width * 0.08);
    const tubeW = width - padX * 2;
    const tubeH = lvl.lanes.length === 1 ? 150 : 112;

    lvl.lanes.forEach((ny, idx) => {
      const cy = ny * height;
      const top = cy - tubeH / 2;

      // Glass tube background
      const g = ctx.createLinearGradient(0, top, 0, top + tubeH);
      g.addColorStop(0, "rgba(220, 235, 255, 0.06)");
      g.addColorStop(0.5, "rgba(18, 26, 36, 0.45)");
      g.addColorStop(1, "rgba(255, 180, 90, 0.06)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(padX, top, tubeW, tubeH, tubeH / 2);
      ctx.fill();

      // Metallic frame border
      ctx.strokeStyle = "rgba(205, 165, 108, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Lane label
      ctx.fillStyle = "rgba(255, 200, 120, 0.45)";
      ctx.font = "700 11px Consolas, monospace";
      ctx.fillText(`LANE ${idx + 1}`, padX + 26, top + 20);
    });

    // Scanned heat map zones
    scannedZones.forEach((z) => {
      const rg = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.r);
      rg.addColorStop(0, "rgba(79, 227, 193, 0.22)");
      rg.addColorStop(1, "rgba(79, 227, 193, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawSources(lvl) {
    const active = getActiveSource();
    const beatDur = 60 / lvl.bpm;
    const phase = beatTimer / beatDur; // 0..1

    sources.forEach((s) => {
      const sx = s.nx * width;
      const sy = s.ny * height;
      const isActive = active && active.id === s.id;

      if (s.scanned) {
        // Discovered node marker
        ctx.strokeStyle = "rgba(79, 227, 193, 0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(79, 227, 193, 0.85)";
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      // Heat shimmer glow scaled by reveal
      const alpha = 0.14 + s.reveal * 0.78;
      const rGlow = s.radius * (1.2 + Math.sin(time * 5 + s.pulsePhase) * 0.08);
      const rg = ctx.createRadialGradient(sx, sy, 4, sx, sy, rGlow);
      rg.addColorStop(0, `rgba(255, 225, 140, ${alpha})`);
      rg.addColorStop(0.55, `rgba(255, 120, 45, ${alpha * 0.65})`);
      rg.addColorStop(1, "rgba(255, 60, 20, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sx, sy, rGlow, 0, Math.PI * 2);
      ctx.fill();

      // Glass anode ring
      const heatMix = s.anodeHeat / 100;
      ctx.strokeStyle = heatMix > 0.45
        ? `rgba(255, 79, 79, ${0.45 + heatMix * 0.5})`
        : `rgba(255, 185, 85, ${0.25 + s.reveal * 0.65})`;
      ctx.lineWidth = isActive ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Core tungsten dot
      if (s.reveal > 0.25) {
        ctx.fillStyle = `rgba(255, 240, 190, ${s.reveal})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 6 + s.reveal * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rhythm contracting ring on active target
      if (isActive) {
        const ringScale = 1 + (1 - phase) * 1.15;
        const inPerfect = Math.min(phase, 1 - phase) <= lvl.perfectWindow;
        ctx.strokeStyle = inPerfect
          ? "rgba(94, 242, 207, 0.95)"
          : "rgba(255, 200, 95, 0.65)";
        ctx.lineWidth = inPerfect ? 4 : 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, s.radius * ringScale, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }

  function drawSensor() {
    const sx = sensor.x;
    const sy = sensor.y;
    const tx = sensor.targetX;
    const ty = sensor.targetY;

    // Radiant scan cone
    const coneHalf = 0.16;
    const dist = Math.hypot(tx - sx, ty - sy);
    const beamLen = Math.max(120, Math.min(sensor.range, dist + 60));

    const grad = ctx.createLinearGradient(sx, sy, sx + Math.cos(sensor.angle) * beamLen, sy + Math.sin(sensor.angle) * beamLen);
    const baseAlpha = 0.14 + sensor.strength * 0.26 + sensor.flash * 0.3;
    grad.addColorStop(0, `rgba(255, 195, 95, ${baseAlpha})`);
    grad.addColorStop(1, "rgba(255, 150, 50, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, beamLen, sensor.angle - coneHalf, sensor.angle + coneHalf);
    ctx.closePath();
    ctx.fill();

    // Center aiming laser line
    ctx.strokeStyle = sensor.strength > 0.35
      ? "rgba(94, 242, 207, 0.65)"
      : "rgba(255, 195, 95, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    // Reticle at target position
    const rSize = 18 - sensor.strength * 4 + beatPulse * 4;
    ctx.strokeStyle = sensor.strength > 0.35 ? "#5ef2cf" : "#ffae42";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, rSize, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = sensor.strength > 0.35 ? "#5ef2cf" : "#ffd57a";
    ctx.beginPath();
    ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Bolometer emitter base
    ctx.fillStyle = "#1b222c";
    ctx.strokeStyle = "rgba(255, 185, 85, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sensor.flash > 0.2 ? "#fff4cf" : "#ffae42";
    ctx.beginPath();
    ctx.arc(sx, sy, 9 + beatPulse * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function render() {
    ctx.save();
    if (shakeTime > 0 && save.settings.shake) {
      const mag = shakeMag * (shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawBackground();

    if (state === "playing" || state === "paused" || state === "victory" || state === "failure") {
      const lvl = LEVELS[currentLevelId];
      drawChamberLanes(lvl);
      drawSources(lvl);
      drawSensor();
    }

    // Particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Judgment Popups
    ctx.textAlign = "center";
    ctx.font = "800 18px Consolas, monospace";
    popups.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";

    // EMP screen flash
    if (empFlash > 0 && save.settings.visualFx) {
      ctx.fillStyle = `rgba(255, 79, 79, ${empFlash * 0.22})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Overheat vignette pulse
    if (state === "playing" && heat > 60 && save.settings.visualFx) {
      const hAlpha = ((heat - 60) / 40) * (0.18 + Math.sin(time * 9) * 0.08);
      ctx.fillStyle = `rgba(255, 65, 35, ${hAlpha})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }

  function loop(now) {
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Event Listeners
  window.addEventListener("resize", resize);

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    sensor.targetX = e.clientX - rect.left;
    sensor.targetY = e.clientY - rect.top;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0 && state === "playing") {
      attemptScan();
    }
  });

  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space" || e.code === "Enter") {
      if (state === "playing") {
        e.preventDefault();
        attemptScan();
      }
    } else if (e.code === "Digit1") {
      selectSwitch(0);
    } else if (e.code === "Digit2") {
      selectSwitch(1);
    } else if (e.code === "Digit3") {
      selectSwitch(2);
    } else if (e.code === "KeyQ") {
      selectSwitch((sensor.activeSwitch - 1 + switches.length) % switches.length);
    } else if (e.code === "KeyE") {
      selectSwitch((sensor.activeSwitch + 1) % switches.length);
    } else if (e.code === "KeyR") {
      if (state === "playing" || state === "paused" || state === "victory" || state === "failure") {
        startLevel(currentLevelId);
      }
    } else if (e.code === "Escape" || e.code === "KeyP") {
      if (state === "playing") {
        state = "paused";
        pauseOverlay.classList.remove("hidden");
      } else if (state === "paused" && settingsOverlay.classList.contains("hidden")) {
        state = "playing";
        pauseOverlay.classList.add("hidden");
      }
    }
  });

  window.addEventListener("keyup", (e) => keys.delete(e.code));

  // UI Button Wiring
  document.getElementById("btnPlay").addEventListener("click", () => {
    audio.unlock();
    audio.playClick();
    startLevel(1);
  });

  document.getElementById("btnLevelSelect").addEventListener("click", () => {
    audio.unlock();
    audio.playClick();
    refreshScoreUI();
    levelOverlay.classList.remove("hidden");
  });

  document.getElementById("btnHowTo").addEventListener("click", () => {
    audio.unlock();
    audio.playClick();
    howToOverlay.classList.remove("hidden");
  });

  document.getElementById("btnSettings").addEventListener("click", () => {
    audio.unlock();
    audio.playClick();
    returnToPauseFromSettings = false;
    settingsOverlay.classList.remove("hidden");
  });

  document.getElementById("btnStartLvl1").addEventListener("click", () => startLevel(1));
  document.getElementById("btnStartLvl2").addEventListener("click", () => {
    if (save.unlockedLevel >= 2) startLevel(2);
  });

  document.getElementById("btnPause").addEventListener("click", () => {
    if (state === "playing") {
      audio.playClick();
      state = "paused";
      pauseOverlay.classList.remove("hidden");
    }
  });

  document.getElementById("btnRestartHud").addEventListener("click", () => {
    audio.playClick();
    startLevel(currentLevelId);
  });

  document.getElementById("btnResume").addEventListener("click", () => {
    audio.playClick();
    state = "playing";
    pauseOverlay.classList.add("hidden");
  });

  document.getElementById("btnRestartPause").addEventListener("click", () => {
    audio.playClick();
    startLevel(currentLevelId);
  });

  document.getElementById("btnSettingsPause").addEventListener("click", () => {
    audio.playClick();
    returnToPauseFromSettings = true;
    pauseOverlay.classList.add("hidden");
    settingsOverlay.classList.remove("hidden");
  });

  document.getElementById("btnMenuPause").addEventListener("click", () => {
    audio.playClick();
    showMenu();
  });

  document.getElementById("btnRetry").addEventListener("click", () => {
    audio.playClick();
    startLevel(currentLevelId);
  });

  document.getElementById("btnNextLevel").addEventListener("click", () => {
    audio.playClick();
    startLevel(2);
  });

  document.getElementById("btnMenuResult").addEventListener("click", () => {
    audio.playClick();
    showMenu();
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.playClick();
      const targetId = btn.getAttribute("data-close");
      document.getElementById(targetId).classList.add("hidden");
      if (targetId === "settingsOverlay" && returnToPauseFromSettings && state === "paused") {
        pauseOverlay.classList.remove("hidden");
      }
    });
  });

  optVolume.addEventListener("input", () => {
    save.settings.volume = Number(optVolume.value) / 100;
    optVolumeVal.textContent = `${optVolume.value}%`;
    audio.setVolume(save.settings.volume);
    saveData(save);
  });

  optMute.addEventListener("change", () => {
    save.settings.muted = optMute.checked;
    audio.setMuted(save.settings.muted);
    saveData(save);
  });

  optVisualFx.addEventListener("change", () => {
    save.settings.visualFx = optVisualFx.checked;
    saveData(save);
  });

  optShake.addEventListener("change", () => {
    save.settings.shake = optShake.checked;
    saveData(save);
  });

  document.getElementById("btnResetData").addEventListener("click", () => {
    save = structuredClone(defaultSave);
    saveData(save);
    applySettingsToUI();
    refreshScoreUI();
    audio.playClick();
  });

  // Boot
  resize();
  initDust();
  applySettingsToUI();
  refreshScoreUI();
  requestAnimationFrame(loop);
})();
