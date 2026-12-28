(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const levelEl = document.getElementById("levelVal");
  const scoreEl = document.getElementById("scoreVal");
  const timerEl = document.getElementById("timerVal");
  const j1Btn = document.getElementById("j1Btn");
  const j2Btn = document.getElementById("j2Btn");
  const continueBtn = document.getElementById("continueBtn");
  const restartBtn = document.getElementById("restartBtn");

  const W = canvas.width;
  const H = canvas.height;
  const FINISH_X = 860;

  // Game state
  let level = 1;
  let level2Unlocked = false;
  let score = 0;
  let elapsed = 0;
  let raceState = "racing"; // "racing" | "decision" | "won" | "lost" | "tie"
  let decisionIndex = -1; // 0 for J1, 1 for J2
  let winnerText = "";
  let lastTime = performance.now();

  // Junction states: "short" | "long"
  // Start both on "long" so the player must actively switch them to beat the rival!
  const junctions = [
    { id: 1, mode: "long", locked: false, decided: false, x: 220, y: 190 },
    { id: 2, mode: "long", locked: false, decided: false, x: 540, y: 190 },
  ];

  // Blue track segments (polyline points)
  const blueEntry = [
    { x: 60, y: 190 },
    { x: 220, y: 190 },
  ];

  const j1Short = [
    { x: 220, y: 190 },
    { x: 380, y: 190 },
  ];

  const j1Long = [
    { x: 220, y: 190 },
    { x: 255, y: 95 },
    { x: 345, y: 95 },
    { x: 380, y: 190 },
  ];

  const blueMid = [
    { x: 380, y: 190 },
    { x: 540, y: 190 },
  ];

  const j2Short = [
    { x: 540, y: 190 },
    { x: 700, y: 190 },
  ];

  const j2Long = [
    { x: 540, y: 190 },
    { x: 575, y: 95 },
    { x: 665, y: 95 },
    { x: 700, y: 190 },
  ];

  const blueExit = [
    { x: 700, y: 190 },
    { x: 900, y: 190 },
  ];

  // Red track (rival)
  const redTrack = [
    { x: 60, y: 370 },
    { x: 260, y: 370 },
    { x: 320, y: 325 },
    { x: 500, y: 325 },
    { x: 560, y: 370 },
    { x: 900, y: 370 },
  ];

  // Train state
  const blueTrain = {
    dist: 0,
    speed: 145, // px/sec
    x: 60,
    y: 190,
    angle: 0,
  };

  const redTrain = {
    dist: 0,
    speed: 129, // px/sec: tuned between Blue's all-short and all-long routes
    x: 60,
    y: 370,
    angle: 0,
  };

  function polylineLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return len;
  }

  function samplePolyline(pts, dist) {
    let remaining = dist;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const segLen = Math.hypot(dx, dy);
      if (remaining <= segLen || i === pts.length - 1) {
        const t = segLen === 0 ? 0 : Math.min(1, Math.max(0, remaining / segLen));
        return {
          x: pts[i - 1].x + dx * t,
          y: pts[i - 1].y + dy * t,
          angle: Math.atan2(dy, dx),
        };
      }
      remaining -= segLen;
    }
    return { x: pts[0].x, y: pts[0].y, angle: 0 };
  }

  function getBluePath() {
    const seg1 = junctions[0].mode === "short" ? j1Short : j1Long;
    const seg2 = junctions[1].mode === "short" ? j2Short : j2Long;
    return [
      ...blueEntry,
      ...seg1.slice(1),
      ...blueMid.slice(1),
      ...seg2.slice(1),
      ...blueExit.slice(1),
    ];
  }

  function updateHudButtons() {
    j1Btn.textContent = `J1: ${junctions[0].mode.toUpperCase()}`;
    j2Btn.textContent = `J2: ${junctions[1].mode.toUpperCase()}`;
    j1Btn.style.borderColor = junctions[0].mode === "short" ? "#38bdf8" : "#475569";
    j2Btn.style.borderColor = junctions[1].mode === "short" ? "#38bdf8" : "#475569";
    continueBtn.disabled = raceState !== "decision";
    continueBtn.style.opacity = raceState === "decision" ? "1" : "0.5";
  }

  function toggleJunction(index) {
    if (raceState !== "racing" && raceState !== "decision") return;
    const j = junctions[index];
    if (j.locked) return;
    j.mode = j.mode === "short" ? "long" : "short";
    updateHudButtons();
  }

  function continueFromDecision() {
    if (raceState !== "decision" || decisionIndex < 0) return;
    junctions[decisionIndex].decided = true;
    junctions[decisionIndex].locked = true;
    decisionIndex = -1;
    raceState = "racing";
    updateHudButtons();
  }

  function resetRace(targetLevel = level) {
    level = targetLevel;
    levelEl.textContent = String(level);
    elapsed = 0;
    raceState = "racing";
    decisionIndex = -1;
    winnerText = "";
    junctions[0].mode = "long";
    junctions[0].locked = false;
    junctions[0].decided = false;
    junctions[1].mode = "long";
    junctions[1].locked = false;
    junctions[1].decided = false;

    blueTrain.dist = 0;
    blueTrain.speed = level === 1 ? 145 : 165;
    blueTrain.x = 60;
    blueTrain.y = 190;
    blueTrain.angle = 0;

    redTrain.dist = 0;
    redTrain.speed = level === 1 ? 129 : 148;
    redTrain.x = 60;
    redTrain.y = 370;
    redTrain.angle = 0;

    timerEl.textContent = "0.0s";
    updateHudButtons();
  }

  // Input handlers
  j1Btn.addEventListener("click", () => toggleJunction(0));
  j2Btn.addEventListener("click", () => toggleJunction(1));
  continueBtn.addEventListener("click", continueFromDecision);
  restartBtn.addEventListener("click", resetRace);

  window.addEventListener("keydown", (e) => {
    if (e.key === "1") toggleJunction(0);
    else if (e.key === "2") toggleJunction(1);
    else if (e.key === " " || e.key === "Enter") {
      if (raceState === "decision") {
        e.preventDefault();
        continueFromDecision();
      }
    } else if (e.key.toLowerCase() === "r") resetRace();
  });

  canvas.addEventListener("click", (e) => {
    if (raceState === "won") {
      resetRace(level === 1 && level2Unlocked ? 2 : level);
      return;
    }
    if (raceState === "lost" || raceState === "tie") {
      resetRace(level);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    for (let i = 0; i < junctions.length; i++) {
      const j = junctions[i];
      if (Math.hypot(mx - j.x, my - j.y) <= 34) {
        toggleJunction(i);
        return;
      }
    }

    if (raceState === "decision") {
      continueFromDecision();
    }
  });

  function update(dt) {
    if (raceState !== "racing") return;

    elapsed += dt;
    timerEl.textContent = `${elapsed.toFixed(1)}s`;

    // Freeze both trains and clock at each junction decision
    const entryLen = polylineLength(blueEntry);
    const j1Len = polylineLength(junctions[0].mode === "short" ? j1Short : j1Long);
    const midLen = polylineLength(blueMid);

    if (!junctions[0].decided && blueTrain.dist >= entryLen) {
      blueTrain.dist = entryLen;
      raceState = "decision";
      decisionIndex = 0;
      updateHudButtons();
      return;
    }
    if (!junctions[1].decided && blueTrain.dist >= entryLen + j1Len + midLen) {
      blueTrain.dist = entryLen + j1Len + midLen;
      raceState = "decision";
      decisionIndex = 1;
      updateHudButtons();
      return;
    }

    // Move trains
    blueTrain.dist += blueTrain.speed * dt;
    redTrain.dist += redTrain.speed * dt;

    const bluePath = getBluePath();
    const bluePos = samplePolyline(bluePath, blueTrain.dist);
    blueTrain.x = bluePos.x;
    blueTrain.y = bluePos.y;
    blueTrain.angle = bluePos.angle;

    const redPos = samplePolyline(redTrack, redTrain.dist);
    redTrain.x = redPos.x;
    redTrain.y = redPos.y;
    redTrain.angle = redPos.angle;

    // Check shared finish stripe using train nose position
    const blueNose = blueTrain.x + 20 * Math.cos(blueTrain.angle);
    const redNose = redTrain.x + 20 * Math.cos(redTrain.angle);
    const blueCrossed = blueNose >= FINISH_X;
    const redCrossed = redNose >= FINISH_X;

    if (blueCrossed && redCrossed) {
      raceState = "tie";
      winnerText = "TIE! Photo finish — replaying...";
      setTimeout(() => {
        if (raceState === "tie") resetRace();
      }, 1200);
    } else if (blueCrossed) {
      raceState = "won";
      const timeBonus = Math.max(10, Math.round(100 - elapsed * 8));
      score += 100 + timeBonus;
      scoreEl.textContent = String(score);
      if (level === 1 && !level2Unlocked) {
        level2Unlocked = true;
        winnerText = `BLUE WINS! Level 2 Unlocked! (+${100 + timeBonus} pts)`;
      } else {
        winnerText = `BLUE WINS! +${100 + timeBonus} pts`;
      }
    } else if (redCrossed) {
      raceState = "lost";
      winnerText = "RED WINS! Two detours—Retry!";
    }
  }

  function drawGrid() {
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  function drawTrack(pts, color, width = 8, dashed = false, glowColor = null) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (dashed) ctx.setLineDash([10, 8]);
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawFinishStripe() {
    const stripeW = 18;
    const topY = 70;
    const botY = 440;
    const cell = 12;
    for (let y = topY; y < botY; y += cell) {
      for (let col = 0; col < 2; col++) {
        const isWhite = (Math.floor((y - topY) / cell) + col) % 2 === 0;
        ctx.fillStyle = isWhite ? "#f8fafc" : "#0f172a";
        ctx.fillRect(FINISH_X - stripeW / 2 + col * (stripeW / 2), y, stripeW / 2, cell);
      }
    }
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FINISH", FINISH_X, topY - 10);
  }

  function drawJunctionSwitch(j) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(j.x, j.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = j.locked ? "#334155" : "#0f172a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = j.mode === "short" ? "#38bdf8" : "#f59e0b";
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`J${j.id}`, j.x, j.y);

    ctx.fillStyle = j.mode === "short" ? "#38bdf8" : "#fbbf24";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(j.mode.toUpperCase(), j.x, j.y + 30);
    ctx.restore();
  }

  function drawTrain(train, bodyColor, accentColor) {
    ctx.save();
    ctx.translate(train.x, train.y);
    ctx.rotate(train.angle);

    // Train body
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -11, 40, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Cab / window
    ctx.fillStyle = accentColor;
    ctx.fillRect(4, -7, 10, 14);

    // Headlight
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(19, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBanner() {
    if (raceState === "decision") {
      const jNum = decisionIndex + 1;
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      ctx.fillRect(W / 2 - 230, H - 92, 460, 72);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 230, H - 92, 460, 72);

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`JUNCTION ${jNum} DECISION — TIMER PAUSED (NO PENALTY)`, W / 2, H - 64);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "13px system-ui, sans-serif";
      ctx.fillText(`Press ${jNum} or click J${jNum} lever to switch • Press Space or click Continue`, W / 2, H - 38);
      ctx.restore();
      return;
    }
    if (raceState === "racing") return;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.fillRect(W / 2 - 220, H / 2 - 55, 440, 110);
    ctx.strokeStyle = raceState === "won" ? "#38bdf8" : raceState === "tie" ? "#fbbf24" : "#f87171";
    ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - 220, H / 2 - 55, 440, 110);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(winnerText, W / 2, H / 2 - 8);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px system-ui, sans-serif";
    const subText =
      raceState === "won" && level === 1 && level2Unlocked
        ? "Click anywhere to start Level 2, or press R to replay Level 1"
        : raceState === "lost"
        ? "Click anywhere or press R to Retry"
        : "Click anywhere or press R to race again";
    ctx.fillText(subText, W / 2, H / 2 + 26);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    drawGrid();

    // Inactive blue branches (dimmed dashed)
    drawTrack(junctions[0].mode === "short" ? j1Long : j1Short, "#1e3a5f", 6, true);
    drawTrack(junctions[1].mode === "short" ? j2Long : j2Short, "#1e3a5f", 6, true);

    // Active blue track (highlighted selected rail)
    drawTrack(getBluePath(), "#38bdf8", 10, false, "#38bdf8");
    drawTrack(getBluePath(), "#e0f2fe", 3, false);

    // Red track
    drawTrack(redTrack, "#ef4444", 8, false);

    // Shared finish stripe
    drawFinishStripe();

    // Junction switches
    drawJunctionSwitch(junctions[0]);
    drawJunctionSwitch(junctions[1]);

    // Trains
    drawTrain(blueTrain, "#0284c7", "#bae6fd");
    drawTrain(redTrain, "#dc2626", "#fecaca");

    // Labels
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("BLUE (YOU)", 20, 165);

    ctx.fillStyle = "#ef4444";
    ctx.fillText("RED (RIVAL)", 20, 345);

    drawBanner();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateHudButtons();
  requestAnimationFrame(loop);
})();
