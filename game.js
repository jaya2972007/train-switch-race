(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const levelEl = document.getElementById("levelVal");
  const scoreEl = document.getElementById("scoreVal");
  const timerEl = document.getElementById("timerVal");
  const l1Btn = document.getElementById("l1Btn");
  const l2Btn = document.getElementById("l2Btn");
  const l3Btn = document.getElementById("l3Btn");
  const l4Btn = document.getElementById("l4Btn");
  const l5Btn = document.getElementById("l5Btn");
  const j1Btn = document.getElementById("j1Btn");
  const j2Btn = document.getElementById("j2Btn");
  const j3Btn = document.getElementById("j3Btn");
  const j4Btn = document.getElementById("j4Btn");
  const continueBtn = document.getElementById("continueBtn");
  const restartBtn = document.getElementById("restartBtn");

  const W = canvas.width;
  const H = canvas.height;
  const FINISH_X = 860;

  // Game state
  let level = 1;
  let level2Unlocked = false;
  let level3Unlocked = false;
  let level4Unlocked = false;
  let level5Unlocked = false;
  let score = 0;
  let elapsed = 0;
  let raceState = "racing"; // "racing" | "decision" | "won" | "lost" | "tie"
  let decisionIndex = -1; // 0 for J1, 1 for J2
  let boostUsed = false;
  let boostTimer = 0;
  let wasDelayed = false;
  let winnerText = "";
  let lastTime = performance.now();

  // Level definitions: L1 has 2 turnouts + decision pauses; L2 has 3 turnouts + live movement
  const LEVEL_CONFIG = {
    1: {
      pauses: true,
      blueSpeed: 145,
      redSpeed: 129,
      junctions: [
        { id: 1, x: 220, y: 190 },
        { id: 2, x: 540, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 220, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 220, y: 190 }, { x: 380, y: 190 }],
          long: [{ x: 220, y: 190 }, { x: 255, y: 95 }, { x: 345, y: 95 }, { x: 380, y: 190 }],
        },
        { type: "straight", pts: [{ x: 380, y: 190 }, { x: 540, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 540, y: 190 }, { x: 700, y: 190 }],
          long: [{ x: 540, y: 190 }, { x: 575, y: 95 }, { x: 665, y: 95 }, { x: 700, y: 190 }],
        },
        { type: "straight", pts: [{ x: 700, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    2: {
      pauses: false,
      blueSpeed: 165,
      redSpeed: 148,
      junctions: [
        { id: 1, x: 160, y: 190 },
        { id: 2, x: 400, y: 190 },
        { id: 3, x: 640, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 160, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 160, y: 190 }, { x: 290, y: 190 }],
          long: [{ x: 160, y: 190 }, { x: 190, y: 95 }, { x: 260, y: 95 }, { x: 290, y: 190 }],
        },
        { type: "straight", pts: [{ x: 290, y: 190 }, { x: 400, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 400, y: 190 }, { x: 530, y: 190 }],
          long: [{ x: 400, y: 190 }, { x: 430, y: 95 }, { x: 500, y: 95 }, { x: 530, y: 190 }],
        },
        { type: "straight", pts: [{ x: 530, y: 190 }, { x: 640, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 640, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 640, y: 190 }, { x: 670, y: 95 }, { x: 740, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    3: {
      pauses: false,
      blueSpeed: 185,
      redSpeed: 168,
      junctions: [
        { id: 1, x: 160, y: 190 },
        { id: 2, x: 400, y: 190 },
        { id: 3, x: 640, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 160, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 160, y: 190 }, { x: 290, y: 190 }],
          long: [{ x: 160, y: 190 }, { x: 190, y: 95 }, { x: 260, y: 95 }, { x: 290, y: 190 }],
        },
        { type: "straight", pts: [{ x: 290, y: 190 }, { x: 400, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 400, y: 190 }, { x: 530, y: 190 }],
          long: [{ x: 400, y: 190 }, { x: 430, y: 95 }, { x: 500, y: 95 }, { x: 530, y: 190 }],
        },
        { type: "straight", pts: [{ x: 530, y: 190 }, { x: 640, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 640, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 640, y: 190 }, { x: 670, y: 95 }, { x: 740, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    4: {
      pauses: false,
      blueSpeed: 195,
      redSpeed: 178,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    5: {
      pauses: false,
      blueSpeed: 210,
      redSpeed: 196,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
  };

  let junctions = [];

  function initJunctions(lvl) {
    junctions = LEVEL_CONFIG[lvl].junctions.map((j, idx) => ({
      id: j.id,
      mode: (lvl === 4 || lvl === 5) && idx === 3 ? "short" : "long",
      locked: false,
      decided: false,
      x: j.x,
      y: j.y,
    }));
  }
  initJunctions(1);

  // Red track (rival)
  const redTrack = [
    { x: 60, y: 370 },
    { x: 260, y: 370 },
    { x: 320, y: 325 },
    { x: 500, y: 325 },
    { x: 560, y: 370 },
    { x: 900, y: 370 },
  ];

  // Maintenance carts for Level 3: two carts on separate shortcuts (J1 and J3) with staggered cycles.
  // Longer rails are always clear, and taking one detour (+0.68s) is faster than waiting (~1.5-2.8s).
  const maintenanceCarts = [
    { jIndex: 0, x1: 185, x2: 265, y: 190, speed: 1.1, phase: 0, x: 225 },
    { jIndex: 2, x1: 665, x2: 745, y: 190, speed: 1.1, phase: Math.PI, x: 705 },
  ];

  // Train state
  const blueTrain = {
    dist: 0,
    speed: 145, // px/sec
    x: 60,
    y: 190,
    angle: 0,
    3: {
      pauses: false,
      blueSpeed: 185,
      redSpeed: 168,
      junctions: [
        { id: 1, x: 160, y: 190 },
        { id: 2, x: 400, y: 190 },
        { id: 3, x: 640, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 160, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 160, y: 190 }, { x: 290, y: 190 }],
          long: [{ x: 160, y: 190 }, { x: 190, y: 95 }, { x: 260, y: 95 }, { x: 290, y: 190 }],
        },
        { type: "straight", pts: [{ x: 290, y: 190 }, { x: 400, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 400, y: 190 }, { x: 530, y: 190 }],
          long: [{ x: 400, y: 190 }, { x: 430, y: 95 }, { x: 500, y: 95 }, { x: 530, y: 190 }],
        },
        { type: "straight", pts: [{ x: 530, y: 190 }, { x: 640, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 640, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 640, y: 190 }, { x: 670, y: 95 }, { x: 740, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    4: {
      pauses: false,
      blueSpeed: 195,
      redSpeed: 178,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    5: {
      pauses: false,
      blueSpeed: 210,
      redSpeed: 196,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
  };

  const redTrain = {
    dist: 0,
    speed: 129, // px/sec: tuned between Blue's all-short and all-long routes
    x: 60,
    y: 370,
    angle: 0,
    3: {
      pauses: false,
      blueSpeed: 185,
      redSpeed: 168,
      junctions: [
        { id: 1, x: 160, y: 190 },
        { id: 2, x: 400, y: 190 },
        { id: 3, x: 640, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 160, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 160, y: 190 }, { x: 290, y: 190 }],
          long: [{ x: 160, y: 190 }, { x: 190, y: 95 }, { x: 260, y: 95 }, { x: 290, y: 190 }],
        },
        { type: "straight", pts: [{ x: 290, y: 190 }, { x: 400, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 400, y: 190 }, { x: 530, y: 190 }],
          long: [{ x: 400, y: 190 }, { x: 430, y: 95 }, { x: 500, y: 95 }, { x: 530, y: 190 }],
        },
        { type: "straight", pts: [{ x: 530, y: 190 }, { x: 640, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 640, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 640, y: 190 }, { x: 670, y: 95 }, { x: 740, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    4: {
      pauses: false,
      blueSpeed: 195,
      redSpeed: 178,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    5: {
      pauses: false,
      blueSpeed: 210,
      redSpeed: 196,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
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
          3: {
      pauses: false,
      blueSpeed: 185,
      redSpeed: 168,
      junctions: [
        { id: 1, x: 160, y: 190 },
        { id: 2, x: 400, y: 190 },
        { id: 3, x: 640, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 160, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 160, y: 190 }, { x: 290, y: 190 }],
          long: [{ x: 160, y: 190 }, { x: 190, y: 95 }, { x: 260, y: 95 }, { x: 290, y: 190 }],
        },
        { type: "straight", pts: [{ x: 290, y: 190 }, { x: 400, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 400, y: 190 }, { x: 530, y: 190 }],
          long: [{ x: 400, y: 190 }, { x: 430, y: 95 }, { x: 500, y: 95 }, { x: 530, y: 190 }],
        },
        { type: "straight", pts: [{ x: 530, y: 190 }, { x: 640, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 640, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 640, y: 190 }, { x: 670, y: 95 }, { x: 740, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    4: {
      pauses: false,
      blueSpeed: 195,
      redSpeed: 178,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
    5: {
      pauses: false,
      blueSpeed: 210,
      redSpeed: 196,
      junctions: [
        { id: 1, x: 130, y: 190 },
        { id: 2, x: 310, y: 190 },
        { id: 3, x: 490, y: 190 },
        { id: 4, x: 670, y: 190 },
      ],
      segments: [
        { type: "straight", pts: [{ x: 60, y: 190 }, { x: 130, y: 190 }] },
        {
          type: "turnout",
          jIndex: 0,
          short: [{ x: 130, y: 190 }, { x: 230, y: 190 }],
          long: [{ x: 130, y: 190 }, { x: 155, y: 95 }, { x: 205, y: 95 }, { x: 230, y: 190 }],
        },
        { type: "straight", pts: [{ x: 230, y: 190 }, { x: 310, y: 190 }] },
        {
          type: "turnout",
          jIndex: 1,
          short: [{ x: 310, y: 190 }, { x: 410, y: 190 }],
          long: [{ x: 310, y: 190 }, { x: 335, y: 95 }, { x: 385, y: 95 }, { x: 410, y: 190 }],
        },
        { type: "straight", pts: [{ x: 410, y: 190 }, { x: 490, y: 190 }] },
        {
          type: "turnout",
          jIndex: 2,
          short: [{ x: 490, y: 190 }, { x: 590, y: 190 }],
          long: [{ x: 490, y: 190 }, { x: 515, y: 95 }, { x: 565, y: 95 }, { x: 590, y: 190 }],
        },
        { type: "straight", pts: [{ x: 590, y: 190 }, { x: 670, y: 190 }] },
        {
          type: "turnout",
          jIndex: 3,
          short: [{ x: 670, y: 190 }, { x: 770, y: 190 }],
          long: [{ x: 670, y: 190 }, { x: 695, y: 95 }, { x: 745, y: 95 }, { x: 770, y: 190 }],
        },
        { type: "straight", pts: [{ x: 770, y: 190 }, { x: 900, y: 190 }] },
      ],
    },
  };
      }
      remaining -= segLen;
    }
    return { x: pts[0].x, y: pts[0].y, angle: 0 };
  }

  function getBluePath() {
    const segs = LEVEL_CONFIG[level].segments;
    const pts = [...segs[0].pts];
    for (let i = 1; i < segs.length; i++) {
      const s = segs[i];
      const branch = s.type === "turnout" ? (junctions[s.jIndex].mode === "short" ? s.short : s.long) : s.pts;
      pts.push(...branch.slice(1));
    }
    return pts;
  }

  function updateHudButtons() {
    l1Btn.style.borderColor = level === 1 ? "#38bdf8" : "#475569";
    l2Btn.disabled = !level2Unlocked;
    l2Btn.style.opacity = level2Unlocked ? "1" : "0.5";
    l2Btn.style.borderColor = level === 2 ? "#38bdf8" : "#475569";
    l3Btn.disabled = !level3Unlocked;
    l3Btn.style.opacity = level3Unlocked ? "1" : "0.5";
    l3Btn.style.borderColor = level === 3 ? "#38bdf8" : "#475569";
    l4Btn.disabled = !level4Unlocked;
    l4Btn.style.opacity = level4Unlocked ? "1" : "0.5";
    l4Btn.style.borderColor = level === 4 ? "#38bdf8" : "#475569";
    l5Btn.disabled = !level5Unlocked;
    l5Btn.style.opacity = level5Unlocked ? "1" : "0.5";
    l5Btn.style.borderColor = level === 5 ? "#38bdf8" : "#475569";

    const jBtns = [j1Btn, j2Btn, j3Btn, j4Btn];
    for (let i = 0; i < jBtns.length; i++) {
      if (i < junctions.length) {
        jBtns[i].style.display = "inline-block";
        jBtns[i].textContent = `J${i + 1}: ${junctions[i].mode.toUpperCase()}`;
        jBtns[i].style.borderColor = junctions[i].mode === "short" ? "#38bdf8" : "#475569";
      } else {
        jBtns[i].style.display = "none";
      }
    }

    const showContinue = LEVEL_CONFIG[level].pauses;
    continueBtn.style.display = showContinue ? "inline-block" : "none";
    continueBtn.disabled = raceState !== "decision";
    continueBtn.style.opacity = raceState === "decision" ? "1" : "0.5";
  }

  function toggleJunction(index) {
    if (index < 0 || index >= junctions.length) return;
    if (raceState !== "racing" && raceState !== "decision") return;
    const j = junctions[index];
    if (j.locked) return;
    j.mode = j.mode === "short" ? "long" : "short";

    // Level 4 & 5: switches 2 (index 1) and 4 (index 3) are linked in opposite directions.
    // Locking an already-occupied route (e.g. J2) does not freeze the future point (J4).
    if ((level === 4 || level === 5) && (index === 1 || index === 3)) {
      const partnerIndex = index === 1 ? 3 : 1;
      const partner = junctions[partnerIndex];
      if (!partner.locked) {
        partner.mode = j.mode === "short" ? "long" : "short";
      }
    }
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

  function activateBoost() {
    if (raceState !== "racing" || boostUsed) return;
    boostUsed = true;
    boostTimer = 3.0;
  }

  function resetRace(targetLevel = level) {
    level = targetLevel;
    levelEl.textContent = String(level);
    elapsed = 0;
    raceState = "racing";
    decisionIndex = -1;
    boostUsed = false;
    boostTimer = 0;
    wasDelayed = false;
    winnerText = "";
    initJunctions(level);

    const cfg = LEVEL_CONFIG[level];
    blueTrain.dist = 0;
    blueTrain.speed = cfg.blueSpeed;
    blueTrain.x = 60;
    blueTrain.y = 190;
    blueTrain.angle = 0;

    redTrain.dist = 0;
    redTrain.speed = cfg.redSpeed;
    redTrain.x = 60;
    redTrain.y = 370;
    redTrain.angle = 0;

    timerEl.textContent = "0.0s";
    updateHudButtons();
  }

  // Input handlers
  l1Btn.addEventListener("click", () => resetRace(1));
  l2Btn.addEventListener("click", () => {
    if (level2Unlocked) resetRace(2);
  });
  l3Btn.addEventListener("click", () => {
    if (level3Unlocked) resetRace(3);
  });
  l4Btn.addEventListener("click", () => {
    if (level4Unlocked) resetRace(4);
  });
  l5Btn.addEventListener("click", () => {
    if (level5Unlocked) resetRace(5);
  });
  j1Btn.addEventListener("click", () => toggleJunction(0));
  j2Btn.addEventListener("click", () => toggleJunction(1));
  j3Btn.addEventListener("click", () => toggleJunction(2));
  j4Btn.addEventListener("click", () => toggleJunction(3));
  continueBtn.addEventListener("click", continueFromDecision);
  restartBtn.addEventListener("click", () => resetRace(level));

  window.addEventListener("keydown", (e) => {
    if (e.key === "1") toggleJunction(0);
    else if (e.key === "2") toggleJunction(1);
    else if (e.key === "3") toggleJunction(2);
    else if (e.key === "4") toggleJunction(3);
    else if (e.key === " " || e.key === "Enter") {
      if (raceState === "decision") {
        e.preventDefault();
        continueFromDecision();
      } else if (e.key === " " && raceState === "racing") {
        e.preventDefault();
        activateBoost();
      }
    } else if (e.key.toLowerCase() === "r") resetRace(level);
  });

  canvas.addEventListener("click", (e) => {
    if (raceState === "won") {
      if (level === 1 && level2Unlocked) resetRace(2);
      else if (level === 2 && level3Unlocked) resetRace(3);
      else if (level === 3 && level4Unlocked) resetRace(4);
      else if (level === 4 && level5Unlocked) resetRace(5);
      else if (level === 5) resetRace(1);
      else resetRace(level);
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
    } else if (raceState === "racing") {
      activateBoost();
    }
  });

  function update(dt) {
    if (raceState !== "racing") return;

    elapsed += dt;
    timerEl.textContent = `${elapsed.toFixed(1)}s`;
    if (boostTimer > 0) {
      boostTimer = Math.max(0, boostTimer - dt);
    }

    // Handle turnout entry: lock branch as engine nose (+20px) enters junction;
    // L1 pauses at junction while preserving remaining travel distance across rail joins
    const segs = LEVEL_CONFIG[level].segments;
    const engineNoseDist = blueTrain.dist + 20;
    let accumDist = 0;
    for (const s of segs) {
      if (s.type === "turnout") {
        const j = junctions[s.jIndex];
        if (!j.locked && engineNoseDist >= accumDist) {
          j.locked = true;
        }
        if (LEVEL_CONFIG[level].pauses && !j.decided && blueTrain.dist >= accumDist) {
          raceState = "decision";
          decisionIndex = s.jIndex;
          updateHudButtons();
          return;
        }
        const activePts = j.mode === "short" ? s.short : s.long;
        accumDist += polylineLength(activePts);
      } else {
        accumDist += polylineLength(s.pts);
      }
    }

    // Level 3, 4 & 5: update staggered maintenance carts on shortcuts;
    // stop Blue engine on sprite overlap until cart clears, while Rival keeps moving
    let blueBlocked = false;
    if (level === 3 || level === 4 || level === 5) {
      const cartRanges =
        level === 3
          ? [
              { x1: 185, x2: 265 },
              { x1: 665, x2: 745 },
            ]
          : [
              { x1: 150, x2: 210 },
              { x1: 510, x2: 570 },
            ];
      for (let i = 0; i < maintenanceCarts.length; i++) {
        const cart = maintenanceCarts[i];
        const range = cartRanges[i];
        const t = 0.5 + 0.5 * Math.sin(elapsed * cart.speed + cart.phase);
        cart.x = range.x1 + (range.x2 - range.x1) * t;
        if (
          junctions[cart.jIndex].mode === "short" &&
          Math.abs(blueTrain.y - cart.y) < 20 &&
          Math.abs(blueTrain.x - cart.x) < 34
        ) {
          blueBlocked = true;
        }
      }
    }

    // Move trains (Rival keeps moving even when Blue is delayed by a cart)
    if (blueBlocked) {
      wasDelayed = true;
    } else {
      const currentBlueSpeed = boostTimer > 0 ? blueTrain.speed * 1.4 : blueTrain.speed;
      blueTrain.dist += currentBlueSpeed * dt;
    }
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
      const shortCount = junctions.filter((j) => j.mode === "short").length;
      const shortcutPts = shortCount * 100;
      const finishBonus = Math.max(20, Math.round(100 - elapsed * 8));
      const cleanBonus = !wasDelayed ? 50 : 0;
      const totalPts = shortcutPts + finishBonus + cleanBonus;
      score += totalPts;
      scoreEl.textContent = String(score);
      const cleanTag = cleanBonus > 0 ? ` + ${cleanBonus} clean` : "";
      if (level === 1 && !level2Unlocked) {
        level2Unlocked = true;
        winnerText = `BLUE WINS! Level 2 Unlocked! (+${shortcutPts} + ${finishBonus}${cleanTag})`;
      } else if (level === 2 && !level3Unlocked) {
        level3Unlocked = true;
        winnerText = `BLUE WINS! Level 3 Unlocked! (+${shortcutPts} + ${finishBonus}${cleanTag})`;
      } else if (level === 3 && !level4Unlocked) {
        level4Unlocked = true;
        winnerText = `BLUE WINS! Level 4 Unlocked! (+${shortcutPts} + ${finishBonus}${cleanTag})`;
      } else if (level === 4 && !level5Unlocked) {
        level5Unlocked = true;
        winnerText = `BLUE WINS! Level 5 Unlocked! (+${shortcutPts} + ${finishBonus}${cleanTag})`;
      } else if (level === 5) {
        winnerText = `ALL 5 LEVELS COMPLETE! Final Score: ${score}`;
      } else {
        winnerText = `BLUE WINS! +${shortcutPts} (${shortCount}x100) + ${finishBonus} finish${cleanTag}`;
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

  function drawJunctionSwitch(j, isApproaching) {
    ctx.save();

    // Approach marker when engine is within 70px of an unlocked junction
    if (isApproaching && !j.locked) {
      ctx.beginPath();
      ctx.arc(j.x, j.y, 25, 0, Math.PI * 2);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("▶", j.x - 28, j.y + 4);
    }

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

    // Lock icon when junction is locked
    if (j.locked) {
      const lx = j.x;
      const ly = j.y - 28;
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly - 3, 4, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(lx - 5, ly - 3, 10, 8);
    }

    ctx.fillStyle = j.mode === "short" ? "#38bdf8" : "#fbbf24";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(j.mode.toUpperCase(), j.x, j.y + 30);
    ctx.restore();
  }

  function drawSegmentArrow(pts, color) {
    if (pts.length < 2) return;
    const midIdx = Math.floor(pts.length / 2);
    const p0 = pts[midIdx - 1];
    const p1 = pts[midIdx];
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2;
    const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMaintenanceCart(cart, isDownstreamRisk) {
    ctx.save();
    ctx.translate(cart.x, cart.y);

    // Hazard cart body
    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -9, 28, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Hazard beacon
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Flashing amber lamp & clearance time before crossing
    const j = junctions[cart.jIndex];
    const flashOn = Math.floor(elapsed * 6) % 2 === 0;
    const phasePos = (elapsed * cart.speed + cart.phase) % (Math.PI * 2);
    const clearIn = ((Math.PI * 2 - phasePos) / cart.speed).toFixed(1);

    ctx.save();
    ctx.beginPath();
    ctx.arc(j.x - 24, j.y - 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = flashOn ? "#fbbf24" : "#78350f";
    ctx.fill();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isDownstreamRisk ? "#f87171" : "#fbbf24";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isDownstreamRisk ? `DELAY RISK (${clearIn}s)` : `CLR ${clearIn}s`, j.x, j.y - 42);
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
        ? "Click anywhere to start Level 2, or press R to Retry Level 1"
        : raceState === "won" && level === 2 && level3Unlocked
        ? "Click anywhere to start Level 3, or press R to Retry Level 2"
        : raceState === "won" && level === 3 && level4Unlocked
        ? "Click anywhere to start Level 4, or press R to Retry Level 3"
        : raceState === "won" && level === 4 && level5Unlocked
        ? "Click anywhere to start Level 5, or press R to Retry Level 4"
        : raceState === "won" && level === 5
        ? "Click anywhere or press R to Replay from Level 1"
        : raceState === "lost"
        ? "Click anywhere or press R to Retry"
        : "Click anywhere or press R to race again";
    ctx.fillText(subText, W / 2, H / 2 + 26);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    if (level === 5) {
      ctx.fillStyle = "#050814";
      ctx.fillRect(0, 0, W, H);
    }
    drawGrid();

    // Inactive blue branches (dimmed dashed)
    for (const s of LEVEL_CONFIG[level].segments) {
      if (s.type === "turnout") {
        const j = junctions[s.jIndex];
        drawTrack(j.mode === "short" ? s.long : s.short, "#1e3a5f", 6, true);
      }
    }

    // Active blue track (highlighted selected rail)
    drawTrack(getBluePath(), "#38bdf8", 10, false, "#38bdf8");
    drawTrack(getBluePath(), "#e0f2fe", 3, false);

    // Red track
    drawTrack(redTrack, "#ef4444", 8, false);

    // Shared finish stripe
    drawFinishStripe();

    // Junction switches with approach marker & lock icon
    const engineNoseDist = blueTrain.dist + 20;
    let accumDist = 0;
    for (const s of LEVEL_CONFIG[level].segments) {
      if (s.type === "turnout") {
        const j = junctions[s.jIndex];
        const isApproaching = !j.locked && engineNoseDist >= accumDist - 70 && engineNoseDist < accumDist;
        drawJunctionSwitch(j, isApproaching);
        accumDist += polylineLength(j.mode === "short" ? s.short : s.long);
      } else {
        accumDist += polylineLength(s.pts);
      }
    }

    // Level 4 & 5: visible cable linking switches 2 and 4 + preview arrows on both affected rails
    if ((level === 4 || level === 5) && junctions.length >= 4) {
      const j2 = junctions[1];
      const j4 = junctions[3];
      const segsL = LEVEL_CONFIG[level].segments;
      const j2Seg = segsL.find((s) => s.type === "turnout" && s.jIndex === 1);
      const j4Seg = segsL.find((s) => s.type === "turnout" && s.jIndex === 3);
      if (j2Seg) drawSegmentArrow(j2.mode === "short" ? j2Seg.short : j2Seg.long, "#c084fc");
      if (j4Seg) drawSegmentArrow(j4.mode === "short" ? j4Seg.short : j4Seg.long, "#c084fc");

      ctx.save();
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(j2.x, j2.y + 18);
      ctx.quadraticCurveTo((j2.x + j4.x) / 2, j2.y + 72, j4.x, j4.y + 18);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#c084fc";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CABLE LINK (J2 ↔ J4)", (j2.x + j4.x) / 2, j2.y + 56);
      ctx.restore();
    }

    // Level 3, 4 & 5 maintenance carts on shortcuts + downstream delay risk indicator
    if (level === 3 || level === 4 || level === 5) {
      for (const cart of maintenanceCarts) {
        const j = junctions[cart.jIndex];
        const isDownstreamRisk = j && j.mode === "short" && blueTrain.x < j.x + 20;
        drawMaintenanceCart(cart, isDownstreamRisk);
      }
    }

    // Trains
    drawTrain(blueTrain, "#0284c7", "#bae6fd");
    drawTrain(redTrain, "#dc2626", "#fecaca");

    // Telemetry: boost charge bar, finish distance, and projected lead
    const blueDistLeft = Math.max(0, Math.round(FINISH_X - (blueTrain.x + 20 * Math.cos(blueTrain.angle))));
    const redDistLeft = Math.max(0, Math.round(FINISH_X - (redTrain.x + 20 * Math.cos(redTrain.angle))));
    const currentBlueSpeed = boostTimer > 0 ? blueTrain.speed * 1.4 : blueTrain.speed;
    const blueETA = blueDistLeft / currentBlueSpeed;
    const redETA = redDistLeft / redTrain.speed;
    const leadSec = redETA - blueETA;

    // Boost charge bar
    const chargeRatio = !boostUsed ? 1 : boostTimer > 0 ? boostTimer / 3.0 : 0;
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(20, 22, 140, 10);
    ctx.fillStyle = boostTimer > 0 ? "#fbbf24" : !boostUsed ? "#38bdf8" : "#475569";
    ctx.fillRect(20, 22, 140 * chargeRatio, 10);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 22, 140, 10);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`FINISH: ${blueDistLeft}px`, 175, 31);

    ctx.fillStyle = leadSec >= 0 ? "#38bdf8" : "#f87171";
    ctx.fillText(`LEAD: ${leadSec >= 0 ? "+" : ""}${leadSec.toFixed(1)}s`, 285, 31);
    ctx.restore();

    // Labels & boost status
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    const boostLabel =
      boostTimer > 0
        ? `BLUE (YOU) ⚡ BOOST ${boostTimer.toFixed(1)}s`
        : boostUsed
        ? "BLUE (YOU) — BOOST USED"
        : "BLUE (YOU) — SPACE/TAP FOR +40% BOOST";
    ctx.fillText(boostLabel, 20, 165);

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
