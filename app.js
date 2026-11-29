/* ==========================================================================
   Austin Residence — Downstairs Acoustic Propagation & WiiM Multi-Room Engine
   Uses the exact pure-vector SVG sheets from house-floorplan (18.0 units = 1'-0")
   ========================================================================== */
(function () {
  "use strict";

  const PX_PER_FT = 18.0;

  // Acoustic computation domain covering Main Residence + Office + Screened Patio + Pool Courtyard
  const FIELD_BOX = { x: 1120, y: 365, w: 1150, h: 830 };
  const GRID_W = 230;
  const GRID_H = 166;

  // Default camera views (in SVG architectural coordinates)
  const VIEW_MAIN = { x: 1110, y: 355, w: 1185, h: 805 };
  const VIEW_ALL  = { x: 120,  y: 260, w: 2220, h: 960 };

  // Offscreen canvas used to synthesize smooth PNG data URL for <image id="audio-field-img">
  const offCanvas = document.createElement("canvas");
  offCanvas.width = GRID_W;
  offCanvas.height = GRID_H;
  const offCtx = offCanvas.getContext("2d");

  // ---- SPEAKER CONFIGURATIONS ----
  const SPEAKERS = {
    ledge_kef: {
      id: "ledge_kef",
      name: "On-Ledge KEF (R3 / Q Concerto Meta)",
      meta: "Coaxial Uni-Q · 10° toe-in · Rear bungs · Protects Bath 1",
      price: 2499,
      altPrice: "$1,200–$2,499",
      lPos: { x: 1750, y: 553 },
      rPos: { x: 1865, y: 553 },
      aimL: Math.PI / 2 - 0.14,
      aimR: Math.PI / 2 + 0.14,
      dispMid: 0.72,
      dispHigh: 1.55,
      subRoll: 0,
      maxSpl: 105,
      bathLeakDb: 0
    },
    inwall_kef: {
      id: "inwall_kef",
      name: "Flush In-Wall KEF (Ci4100QL / Ci3160RLM)",
      meta: "0° flush baffle · Narrower 6'-6\" spread · Needs decoupled wall",
      price: 1400,
      altPrice: "$1,400–$4,600",
      lPos: { x: 1760, y: 537 },
      rPos: { x: 1854, y: 537 },
      aimL: Math.PI / 2,
      aimR: Math.PI / 2,
      dispMid: 0.90,
      dispHigh: 2.05,
      subRoll: 0,
      maxSpl: 104,
      bathLeakDb: 11
    },
    onwall_q4: {
      id: "onwall_q4",
      name: "Slim On-Wall KEF Q4 Meta",
      meta: "5.6\" deep · 0° flush · Zero floor/bench footprint",
      price: 900,
      altPrice: "$900/pr",
      lPos: { x: 1760, y: 541 },
      rPos: { x: 1854, y: 541 },
      aimL: Math.PI / 2,
      aimR: Math.PI / 2,
      dispMid: 0.92,
      dispHigh: 2.15,
      subRoll: -1.5,
      maxSpl: 100,
      bathLeakDb: 2
    },
    bmr: {
      id: "bmr",
      name: "Philharmonic BMR Monitor (Ultra-Wide)",
      meta: "160°+ BMR/RAAL dispersion · Best Kitchen & Dining fill",
      price: 2150,
      altPrice: "$2,150/pr",
      lPos: { x: 1745, y: 556 },
      rPos: { x: 1870, y: 556 },
      aimL: Math.PI / 2 - 0.08,
      aimR: Math.PI / 2 + 0.08,
      dispMid: 0.35,
      dispHigh: 0.65,
      subRoll: 0,
      maxSpl: 104,
      bathLeakDb: 0
    },
    homepod: {
      id: "homepod",
      name: "Current Baseline (HomePod / iPod HiFi)",
      meta: "Single-point on credenza · DSP bass limit <50 Hz",
      price: 0,
      altPrice: "Owned ($0)",
      lPos: { x: 1807, y: 548 },
      rPos: null,
      aimL: Math.PI / 2,
      aimR: Math.PI / 2,
      dispMid: 0.3,
      dispHigh: 1.2,
      subRoll: -13.5,
      maxSpl: 91,
      bathLeakDb: 0
    }
  };

  // ---- ACTIVITY PRESETS ----
  const ACTIVITIES = {
    quiet: {
      name: "Quiet Venue Evening",
      sofaTargetDb: 68,
      kitchenNoiseDb: 42,
      diningNoiseDb: 46,
      patioNoiseDb: 44,
      officeNoiseDb: 38
    },
    cooking: {
      name: "Cooking & Prep (Range Hood ON)",
      sofaTargetDb: 74,
      kitchenNoiseDb: 60,
      diningNoiseDb: 51,
      patioNoiseDb: 46,
      officeNoiseDb: 40
    },
    party: {
      name: "Dinner Party / Hosting",
      sofaTargetDb: 79,
      kitchenNoiseDb: 62,
      diningNoiseDb: 60,
      patioNoiseDb: 54,
      officeNoiseDb: 44
    }
  };

  // ---- PINNED LISTENING STATIONS ----
  const STATIONS = [
    {
      id: "sofa",
      name: "East Sofa Sweet Spot",
      short: "East Sofa",
      x: 1791, y: 796,
      zone: "living",
      desc: "Primary critical listening seat facing West TV wall (~13'-6\" from ledge; ~12' if nudged forward)."
    },
    {
      id: "island",
      name: "Kitchen Island Sink",
      short: "Island Sink",
      x: 1516, y: 722,
      zone: "kitchen",
      desc: "17' diagonally from Living Room speakers — main prep & hangout spot during cooking and hosting."
    },
    {
      id: "range",
      name: "Kitchen Range (Hood Zone)",
      short: "Range / Hood",
      x: 1413, y: 733,
      zone: "kitchen",
      desc: "22' from Living Room speakers right under the range hood (~60 dB noise floor while searing/boiling)."
    },
    {
      id: "dining",
      name: "Curved Dining Banquette",
      short: "Dining Bay",
      x: 1481, y: 988,
      zone: "dining",
      desc: "27' diagonally across the open plan inside the glass-wrapped curved dining bay."
    },
    {
      id: "patio",
      name: "Screened Patio Lounge",
      short: "Screened Patio",
      x: 1271, y: 844,
      zone: "patio",
      desc: "Covered 154 SF outdoor lounge separated by Door 109 (pre-wired at PAT-TV1)."
    },
    {
      id: "pool",
      name: "East Courtyard Plunge Pool",
      short: "Plunge Pool",
      x: 1782, y: 1035,
      zone: "pool",
      desc: "Directly outside the 12'×10' arched courtyard doors (Door 108) — prime weekend hosting vibe."
    },
    {
      id: "office",
      name: "Downstairs Office Desk",
      short: "Office",
      x: 2092, y: 558,
      zone: "office",
      desc: "10'-6\" × 11'-11\" study behind Arched Door 101 — supports synced party mode OR independent Spotify Family stream."
    },
    {
      id: "bath1",
      name: "Bath 1 (Acoustic Isolation)",
      short: "Bath 1 Check",
      x: 1899, y: 465,
      zone: "bath1",
      desc: "Directly behind 6.5\" Wall 10 — verifies how well your Rockwool + solid-wall choice blocks bass & voice bleed."
    }
  ];

  // ---- ARCHITECTURAL WALL SEGMENTS FOR RAY-CAST ATTENUATION ----
  const WALLS = [
    [1385, 534, 1968, 534, 24, 24, "bath1_west"],
    [1382, 534, 1382, 834, 22, 22, "south_kit"],
    [1382, 834, 1382, 888, 22, 1.5, "door109"],
    [1382, 888, 1382, 948, 22, 22, "patio_wall"],
    [1612, 918, 1677, 918, 24, 24, "east_pier_s"],
    [1677, 918, 1893, 918, 26, 0.8, "door108"],
    [1893, 918, 1966, 918, 24, 24, "east_pier_n"],
    [1966, 918, 1966, 1075, 24, 24, "powder_s"],
    [1612, 918, 1612, 1073, 24, 24, "din_n"],
    [1505, 1074, 1612, 1073, 24, 24, "din_e"],
    [1379, 948, 1505, 1074, 24, 24, "din_arc"],
    [1968, 534, 1968, 682, 22, 22, "liv_n_w"],
    [1968, 682, 1968, 840, 6,  6,  "entry_arch"],
    [1968, 840, 1968, 918, 22, 22, "liv_n_e"],
    [1974, 381, 1974, 534, 24, 24, "off_s"],
    [1968, 624, 1982, 624, 22, 22, "off_e1"],
    [1982, 624, 2036, 624, 21, 3.0, "door101"],
    [2036, 624, 2197, 624, 22, 22, "off_e2"],
    [1805, 381, 1805, 534, 24, 24, "bath1_s"],
    [1156, 688, 1382, 688, 22, 22, "mud_patio"]
  ];

  // ---- STATE ----
  const state = {
    speaker: "ledge_kef",
    subMode: "single",
    roomfit: true,
    quietShelf: true,
    activity: "cooking",
    door108: false,
    door109: false,
    door101: false,
    kitchenZone: "none",
    patioZone: "none",
    officeZone: "none",
    band: "full",
    selectedStation: "island",
    opacity: 0.68,
    showSite: true,
    showElec: false,
    showGhost: false,
    vb: { ...VIEW_MAIN }
  };

  // ---- MOUNT PURE VECTOR LAYERS FROM HOUSE-FLOORPLAN ----
  function mountVectorLayers() {
    const data = window.FLOORPLAN_LAYERS;
    const defsEl = document.getElementById("plan-defs");
    const audioDefsEl = document.getElementById("audio-defs");

    if (data) {
      let allDefs = "";
      ["site", "first", "second", "elec1"].forEach(k => {
        if (data[k]) {
          allDefs += data[k].defs;
          const slot = document.getElementById(`slot-${k}`);
          if (slot) slot.innerHTML = data[k].body;
        }
      });
      defsEl.innerHTML = allDefs;
    }

    // Build exact clipPath so the acoustic heatmap fills Main Residence + Screened Patio + Courtyard Pool cleanly
    // without tinting exterior street / driveway margins
    const ws = window.WINDOWS_AND_SOLAR_DATA;
    const polyParts = [];
    if (ws && ws.clipZones) {
      ["clip-main-open", "clip-mud-room", "clip-office", "clip-bath-1", "clip-powder", "clip-reading-nook"].forEach(cid => {
        const pts = ws.clipZones[cid];
        if (pts) {
          polyParts.push("M " + pts.map(p => `${p[0]} ${p[1]}`).join(" L ") + " Z");
        }
      });
    }
    // Add Screened Patio (1156..1382, 688..922) + East Pool Courtyard (1612..1966, 918..1165)
    polyParts.push("M 1156 688 L 1382 688 L 1382 922 L 1156 922 Z");
    polyParts.push("M 1612 918 L 1966 918 L 1966 1165 L 1612 1165 Z");

    audioDefsEl.innerHTML = `<clipPath id="clip-audio-footprint"><path d="${polyParts.join(" ")}" /></clipPath>`;

    const imgEl = document.getElementById("audio-field-img");
    imgEl.setAttribute("x", FIELD_BOX.x);
    imgEl.setAttribute("y", FIELD_BOX.y);
    imgEl.setAttribute("width", FIELD_BOX.w);
    imgEl.setAttribute("height", FIELD_BOX.h);
  }

  function applyViewBox() {
    const svg = document.getElementById("plan-svg");
    svg.setAttribute("viewBox", `${state.vb.x.toFixed(1)} ${state.vb.y.toFixed(1)} ${state.vb.w.toFixed(1)} ${state.vb.h.toFixed(1)}`);
    const zoomPct = Math.round((VIEW_MAIN.w / state.vb.w) * 100);
    document.getElementById("zoom-readout").textContent = `${zoomPct}%`;
  }

  // ---- ACOUSTIC RAY-CAST & ROOM MODE PHYSICS ----
  function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax, rY = by - ay;
    const sX = dx - cx, sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return false;
    const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
    const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
    return t > 0.01 && t < 0.99 && u >= 0 && u <= 1;
  }

  function wallLoss(x1, y1, x2, y2, isSub, spkCfg) {
    let loss = 0;
    for (let i = 0; i < WALLS.length; i++) {
      const w = WALLS[i];
      if (segIntersect(x1, y1, x2, y2, w[0], w[1], w[2], w[3])) {
        let l = w[4];
        if (w[6] === "door108" && state.door108) l = w[5];
        if (w[6] === "door109" && state.door109) l = w[5];
        if (w[6] === "door101" && state.door101) l = w[5];
        if (w[6] === "bath1_west" && spkCfg && spkCfg.bathLeakDb) {
          l = Math.max(8, l - spkCfg.bathLeakDb);
        }
        if (isSub) l *= 0.42;
        loss += l;
      }
    }
    return Math.min(loss, isSub ? 18 : 34);
  }

  function getActiveSources() {
    const spk = SPEAKERS[state.speaker];
    const act = ACTIVITIES[state.activity];
    const base1m = act.sofaTargetDb + 10.2;
    const sources = [];

    if (spk.rPos) {
      sources.push({
        kind: "main", zone: "living", label: "L",
        x: spk.lPos.x, y: spk.lPos.y, aim: spk.aimL,
        spl1m: base1m - 3.0, dispMid: spk.dispMid, dispHigh: spk.dispHigh, subRoll: spk.subRoll
      });
      sources.push({
        kind: "main", zone: "living", label: "R",
        x: spk.rPos.x, y: spk.rPos.y, aim: spk.aimR,
        spl1m: base1m - 3.0, dispMid: spk.dispMid, dispHigh: spk.dispHigh, subRoll: spk.subRoll
      });
    } else {
      sources.push({
        kind: "main", zone: "living", label: "HP",
        x: spk.lPos.x, y: spk.lPos.y, aim: spk.aimL,
        spl1m: Math.min(base1m, spk.maxSpl - 4), dispMid: spk.dispMid, dispHigh: spk.dispHigh, subRoll: spk.subRoll
      });
    }

    if (state.speaker !== "homepod" && state.subMode !== "none") {
      const shelfBoost = (state.quietShelf && state.activity === "quiet") ? 4.5 : (state.quietShelf ? 1.8 : 0);
      const subBase = base1m + 2.5 + shelfBoost - (state.subMode === "dual" ? 2.5 : 0);
      sources.push({ kind: "sub", zone: "living", label: "SUB 1", x: 1922, y: 551, aim: Math.PI / 2, spl1m: subBase });
      if (state.subMode === "dual") {
        sources.push({ kind: "sub", zone: "living", label: "SUB 2", x: 1800, y: 814, aim: -Math.PI / 2, spl1m: subBase });
      }
    }

    if (state.kitchenZone === "ceiling") {
      const fillSpl = base1m - 5.0;
      sources.push({ kind: "fill", zone: "kitchen", label: "K1", x: 1593, y: 729, aim: 0, omni: true, spl1m: fillSpl, dispMid: 0.2, dispHigh: 0.4, subRoll: -7 });
      sources.push({ kind: "fill", zone: "kitchen", label: "K2", x: 1593, y: 855, aim: 0, omni: true, spl1m: fillSpl, dispMid: 0.2, dispHigh: 0.4, subRoll: -7 });
    } else if (state.kitchenZone === "soundlite") {
      sources.push({ kind: "fill", zone: "kitchen", label: "WSL", x: 1593, y: 909, aim: Math.PI * 0.8, omni: true, spl1m: base1m - 3.5, dispMid: 0.3, dispHigh: 0.8, subRoll: -6 });
    }

    if (state.patioZone === "patio" || state.patioZone === "patio_pool") {
      const patSpl = base1m - 2.5;
      sources.push({ kind: "outdoor", zone: "patio", label: "P1", x: 1238, y: 760, aim: 0, spl1m: patSpl, dispMid: 0.6, dispHigh: 1.2, subRoll: -6 });
      sources.push({ kind: "outdoor", zone: "patio", label: "P2", x: 1238, y: 842, aim: 0, spl1m: patSpl, dispMid: 0.6, dispHigh: 1.2, subRoll: -6 });
    }
    if (state.patioZone === "patio_pool") {
      sources.push({ kind: "outdoor", zone: "pool", label: "POOL", x: 1647, y: 940, aim: 0.5, spl1m: base1m - 1.5, dispMid: 0.5, dispHigh: 1.0, subRoll: -5 });
    }

    if (state.officeZone === "sync" || state.officeZone === "indep") {
      const offSpl = (state.officeZone === "indep" ? 73 : base1m - 5.5);
      const pfx = state.officeZone === "indep" ? "OFF*" : "OFF";
      sources.push({ kind: "office", zone: "office", label: pfx, x: 2061, y: 608, aim: -Math.PI / 2, spl1m: offSpl, dispMid: 0.45, dispHigh: 0.9, subRoll: -5 });
      sources.push({ kind: "office", zone: "office", label: pfx, x: 2142, y: 608, aim: -Math.PI / 2, spl1m: offSpl, dispMid: 0.45, dispHigh: 0.9, subRoll: -5 });
    }

    return sources;
  }

  function evalPoint(px, py, sources) {
    const spkCfg = SPEAKERS[state.speaker];
    let eFull = 0, eSub = 0, eMid = 0, eHigh = 0;

    const inOpenPlan = (px >= 1380 && px <= 1970 && py >= 530 && py <= 1075);
    let modalDb = 0;
    if (inOpenPlan) {
      const uX = (px - 1382) / (1962 - 1382);
      const uY = (py - 534) / (918 - 534);
      const m54 = Math.cos(2 * Math.PI * uY) * 0.65 + Math.cos(3 * Math.PI * uX) * 0.35;
      const m27 = Math.cos(Math.PI * uY);
      let rawMode = m54 * 5.8 + m27 * 3.2;
      if (state.subMode === "dual") rawMode *= 0.26;
      if (state.roomfit && rawMode > 0) rawMode *= 0.28;
      modalDb = rawMode;
    }

    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      const dx = px - s.x;
      const dy = py - s.y;
      const distFt = Math.max(2.2, Math.hypot(dx, dy) / PX_PER_FT);
      const isSub = s.kind === "sub";
      const isOut = (px < 1382 && py > 688) || (py > 918 && px > 1612);
      const spreadFactor = isOut ? 17.5 : (isSub ? 11.5 : 13.8);
      const distLoss = spreadFactor * Math.log10(distFt / 3.28);
      const wLoss = wallLoss(s.x, s.y, px, py, isSub, spkCfg);

      let angLossMid = 0, angLossHigh = 0;
      if (!isSub && !s.omni) {
        const ang = Math.atan2(dy, dx);
        let diff = Math.abs(ang - s.aim);
        if (diff > Math.PI) diff = 2 * Math.PI - diff;
        const cosA = Math.max(0.18, Math.cos(diff * 0.85));
        angLossMid = -8.5 * s.dispMid * Math.log10(cosA);
        angLossHigh = -12.5 * s.dispHigh * Math.log10(cosA);
      }

      if (isSub) {
        const subDb = s.spl1m - distLoss - wLoss + modalDb;
        eSub += Math.pow(10, subDb / 10);
        eFull += Math.pow(10, (subDb - 3.0) / 10);
      } else {
        const midDb = s.spl1m - distLoss - wLoss - angLossMid;
        const highDb = s.spl1m - distLoss - wLoss - angLossHigh;
        const subContrib = s.spl1m + (s.subRoll || -4) - distLoss - wLoss * 0.5 + modalDb * 0.4;
        eMid += Math.pow(10, midDb / 10);
        eHigh += Math.pow(10, highDb / 10);
        if (state.subMode === "none" || state.speaker === "homepod" || s.kind !== "main") {
          eSub += Math.pow(10, subContrib / 10);
        }
        eFull += Math.pow(10, (0.55 * midDb + 0.45 * highDb) / 10);
      }
    }

    const toDb = e => (e > 1e-6 ? 10 * Math.log10(e) : 20);
    const full = toDb(eFull);
    const sub = toDb(eSub);
    const mid = toDb(eMid);
    const high = toDb(eHigh);
    return { full, sub, mid, high, modalDb, highDrop: Math.max(0, mid - high) };
  }

  // ---- COLORMAP (Transparent below 46 dB so un-energized zones show clean CAD paper!) ----
  function dbToColor(val, minV, maxV, isSubBand) {
    if (val < minV - 2) return [0, 0, 0, 0];
    const t = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)));
    const stops = isSubBand
      ? [
          [0.00, [59, 130, 246, 35]],
          [0.30, [37, 99, 235, 135]],
          [0.58, [16, 185, 129, 175]],
          [0.82, [245, 158, 11, 205]],
          [1.00, [220, 38, 38, 225]]
        ]
      : [
          [0.00, [56, 189, 248, 30]],
          [0.30, [14, 148, 136, 130]],
          [0.58, [34, 197, 94, 170]],
          [0.82, [245, 158, 11, 205]],
          [1.00, [217, 72, 15, 228]]
        ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (t <= t1) {
        const f = (t - t0) / (t1 - t0);
        return [
          Math.round(c0[0] + (c1[0] - c0[0]) * f),
          Math.round(c0[1] + (c1[1] - c0[1]) * f),
          Math.round(c0[2] + (c1[2] - c0[2]) * f),
          Math.round(c0[3] + (c1[3] - c0[3]) * f)
        ];
      }
    }
    return stops[stops.length - 1][1];
  }

  function renderHeatmap(sources) {
    const img = offCtx.createImageData(GRID_W, GRID_H);
    const data = img.data;
    const minV = state.band === "sub" ? 48 : 46;
    const maxV = state.band === "sub" ? 86 : 82;
    const isSub = state.band === "sub";

    for (let gy = 0; gy < GRID_H; gy++) {
      const py = FIELD_BOX.y + ((gy + 0.5) / GRID_H) * FIELD_BOX.h;
      for (let gx = 0; gx < GRID_W; gx++) {
        const px = FIELD_BOX.x + ((gx + 0.5) / GRID_W) * FIELD_BOX.w;
        const res = evalPoint(px, py, sources);
        const val = res[state.band];
        const [r, g, b, a] = dbToColor(val, minV, maxV, isSub);
        const idx = (gy * GRID_W + gx) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = a;
      }
    }
    offCtx.putImageData(img, 0, 0);
    const imgEl = document.getElementById("audio-field-img");
    imgEl.setAttribute("href", offCanvas.toDataURL("image/png"));
    imgEl.style.opacity = String(state.opacity);

    document.getElementById("legend-min").textContent = `${minV} dB`;
    document.getElementById("legend-max").textContent = `${maxV} dB`;
    document.getElementById("legend-ramp").style.background = isSub
      ? "linear-gradient(90deg, rgba(59,130,246,0.25), #2563eb, #10b981, #f59e0b, #dc2626)"
      : "linear-gradient(90deg, rgba(56,189,248,0.25), #0d9488, #22c55e, #f59e0b, #d9480f)";

    const notes = {
      full: "Overall Music Loudness (dBA) — Crisp CAD walls, furniture & room labels sit directly on top of the sound field",
      sub: "28–60 Hz Sub-Bass & 54 Hz Standing-Wave Modes — Toggle Sub 2 & RoomFit™ to watch room peaks/nulls flatten!",
      mid: "300 Hz–3 kHz Vocal & Guitar Clarity — Shows voice intelligibility over 60 dB Kitchen range hood noise",
      high: "4–12 kHz Treble Dispersion — Compare Flush In-Wall vs. On-Ledge KEF vs. Ultra-Wide Philharmonic BMR!"
    };
    document.getElementById("legend-note").textContent = notes[state.band];
  }

  // ---- RENDER VECTOR SPEAKERS, DOORS & CLICKABLE STATION PINS ----
  function renderOverlay(sources) {
    const g = document.getElementById("slot-audio-overlay");
    const parts = [];

    const doors = [
      { id: "Door 108", x1: 1677, y1: 918, x2: 1893, y2: 918, open: state.door108, lx: 1785, ly: 938 },
      { id: "Door 109", x1: 1382, y1: 834, x2: 1382, y2: 888, open: state.door109, lx: 1354, ly: 862 },
      { id: "Door 101", x1: 1982, y1: 624, x2: 2036, y2: 624, open: state.door101, lx: 2009, ly: 644 }
    ];
    doors.forEach(d => {
      if (d.open) {
        parts.push(`<line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="#16a34a" stroke-width="7" stroke-dasharray="10 7" stroke-linecap="round"/>`);
        parts.push(`<text x="${d.lx}" y="${d.ly}" text-anchor="middle" font-size="14" font-weight="800" fill="#16a34a" stroke="#ffffff" stroke-width="3" paint-order="stroke">${d.id} OPEN</text>`);
      }
    });

    sources.forEach(s => {
      const fill = s.kind === "sub" ? "#1d4ed8"
        : s.kind === "fill" ? "#0d9488"
        : s.kind === "outdoor" ? "#16a34a"
        : s.kind === "office" ? "#7c3aed"
        : "#c2410c";

      if (s.kind === "sub") {
        parts.push(`<rect x="${s.x - 15}" y="${s.y - 15}" width="30" height="30" rx="5" fill="${fill}" stroke="#ffffff" stroke-width="3"/>`);
        parts.push(`<text x="${s.x}" y="${s.y - 20}" text-anchor="middle" font-size="13.5" font-weight="800" fill="${fill}" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${s.label}</text>`);
      } else {
        parts.push(`<circle cx="${s.x}" cy="${s.y}" r="13" fill="${fill}" stroke="#ffffff" stroke-width="2.8"/>`);
        parts.push(`<text x="${s.x}" y="${s.y + 4.5}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">${s.label}</text>`);
      }
    });

    STATIONS.forEach(st => {
      const active = st.id === state.selectedStation;
      const r = active ? 17 : 13;
      const stroke = active ? "#c2410c" : "#181a1d";
      const res = evalPoint(st.x, st.y, sources);
      const dbTxt = Math.round(res[state.band]);
      parts.push(`
        <g class="st-pin" data-st="${st.id}" style="cursor:pointer">
          <circle cx="${st.x}" cy="${st.y}" r="${r}" fill="#ffffff" stroke="${stroke}" stroke-width="${active ? 4 : 2.2}"/>
          <text x="${st.x}" y="${st.y + 4.5}" text-anchor="middle" font-size="${active ? 13 : 11.5}" font-weight="800" fill="#181a1d">${dbTxt}</text>
          <text x="${st.x}" y="${st.y + r + 14}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#181a1d" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${st.short}</text>
        </g>
      `);
    });

    g.innerHTML = parts.join("");
    g.querySelectorAll(".st-pin").forEach(el => {
      el.addEventListener("click", e => {
        e.stopPropagation();
        state.selectedStation = el.dataset.st;
        updateAll();
      });
    });
  }

  // ---- INSPECTOR & VERDICT CARDS ----
  function renderInspector(sources) {
    const st = STATIONS.find(s => s.id === state.selectedStation) || STATIONS[0];
    const res = evalPoint(st.x, st.y, sources);
    const act = ACTIVITIES[state.activity];
    const noiseFloor = st.zone === "kitchen" ? act.kitchenNoiseDb
      : st.zone === "dining" ? act.diningNoiseDb
      : st.zone === "patio" || st.zone === "pool" ? act.patioNoiseDb
      : st.zone === "office" ? act.officeNoiseDb
      : 38;
    const snr = res.mid - noiseFloor;

    let badgeCls = "badge-good", badgeTxt = "Lush & Effortless";
    if (st.id === "bath1") {
      if (res.full < 52) { badgeCls = "badge-good"; badgeTxt = "Well Isolated"; }
      else if (res.full < 60) { badgeCls = "badge-warn"; badgeTxt = "Audible Bass Bleed"; }
      else { badgeCls = "badge-bad"; badgeTxt = "Wall Compromised!"; }
    } else if (st.id === "office" && state.officeZone === "indep") {
      badgeCls = "badge-info"; badgeTxt = "Independent Spotify Stream";
    } else if (snr >= 12 && res.highDrop < 5.5) {
      badgeCls = "badge-good"; badgeTxt = "Club-Grade Clarity";
    } else if (snr >= 6) {
      badgeCls = "badge-good"; badgeTxt = "Comfortable Enjoyment";
    } else if (snr >= 1) {
      badgeCls = "badge-warn"; badgeTxt = "Soft Over Noise / Needs Fill";
    } else {
      badgeCls = "badge-bad"; badgeTxt = "Buried / Add Zone or Open Door";
    }

    const subQual = (state.speaker === "homepod" || state.subMode === "none")
      ? "Thin (<50 Hz missing)"
      : Math.abs(res.modalDb) <= 2.2 ? "Silky Even (±2 dB)"
      : res.modalDb > 2.2 ? `+${res.modalDb.toFixed(1)} dB Mode Peak`
      : `${res.modalDb.toFixed(1)} dB Mode Dip`;

    const extraCallout = (st.id === "bath1" && state.speaker === "inwall_kef")
      ? `<div class="callout danger"><strong>Bath 1 Isolation Alert:</strong> Cutting flush in-wall speakers directly into 6.5" Wall 10 increases audio leak into Bath 1 by ~11 dB. Frame a decoupled false wall or stick with On-Ledge KEF.</div>`
      : (st.id === "range" && state.activity === "cooking" && snr < 7)
      ? `<div class="callout"><strong>Range Hood Tip:</strong> At ${Math.round(res.mid)} dB vocals vs. 60 dB hood noise, music is background-soft. Try <strong>Philharmonic BMR</strong> or toggle <strong>Kitchen Ceiling Fill</strong> (+6 dB local lift without blasting the sofa).</div>`
      : (st.id === "office" && state.officeZone === "indep")
      ? `<div class="callout emerald"><strong>Spotify Family Win:</strong> Your profile plays Tinlicker on the Office WiiM pair while Kelsey casts her own Spotify profile to the Living Room simultaneously!</div>`
      : "";

    document.getElementById("station-card").innerHTML = `
      <div class="card-title">
        <span>Station Inspector</span>
        <span class="station-badge ${badgeCls}">${badgeTxt}</span>
      </div>
      <div style="font-size:14.5px; font-weight:700;">${st.name}</div>
      <div style="font-size:11.5px; color:var(--ink-secondary); margin-top:2px;">${st.desc}</div>
      <div class="metric-grid">
        <div class="metric-box">
          <div class="metric-lbl">Overall Level</div>
          <div class="metric-val">${res.full.toFixed(1)} dB</div>
        </div>
        <div class="metric-box">
          <div class="metric-lbl">Sub-Bass (28–60 Hz)</div>
          <div class="metric-val">${res.sub.toFixed(1)} dB</div>
        </div>
        <div class="metric-box">
          <div class="metric-lbl">Clarity vs. Noise (${noiseFloor} dB)</div>
          <div class="metric-val" style="color:${snr >= 6 ? 'var(--emerald)' : snr >= 1 ? 'var(--amber)' : 'var(--danger)'}">${snr >= 0 ? '+' : ''}${snr.toFixed(1)} dB</div>
        </div>
        <div class="metric-box">
          <div class="metric-lbl">Treble Roll-Off</div>
          <div class="metric-val">-${res.highDrop.toFixed(1)} dB</div>
        </div>
      </div>
      <div style="font-size:11.5px; color:var(--ink-secondary);">
        <strong>Room Mode Balance:</strong> ${subQual}
      </div>
      ${extraCallout}
    `;

    const rIsland = evalPoint(1516, 722, sources);
    const rRange  = evalPoint(1413, 733, sources);
    const rDining = evalPoint(1481, 988, sources);
    const rPool   = evalPoint(1782, 1035, sources);
    const rPatio  = evalPoint(1271, 844, sources);

    const scoreBar = (label, db, target, note) => {
      const pct = Math.max(10, Math.min(100, Math.round(((db - 44) / 36) * 100)));
      const col = db >= target ? "var(--emerald)" : db >= target - 5 ? "var(--amber)" : "var(--danger)";
      return `
        <div class="meter-row">
          <div class="meter-head">
            <span><strong>${label}</strong> · <span style="color:var(--ink-secondary)">${note}</span></span>
            <span style="font-family:var(--font-mono); font-weight:700;">${db.toFixed(0)} dB</span>
          </div>
          <div class="meter-track"><div class="meter-fill" style="width:${pct}%; background:${col};"></div></div>
        </div>
      `;
    };

    const cookAnswer = (rIsland.mid - act.kitchenNoiseDb >= 7 && rDining.full >= 64)
      ? "Yes — you can comfortably enjoy crisp, full music while cooking at the island and dining without adding Kitchen speakers."
      : (state.activity === "cooking" && state.kitchenZone === "none")
      ? "At the Island Sink it's enjoyable, though right under a 60 dB range hood vocal sparkle softens unless you nudge Living Room volume up or add gentle Kitchen ceiling fill."
      : "Rich open-plan coverage across Kitchen & Dining — toggle Door 108 or Patio Zone to carry the vibe outdoors.";

    document.getElementById("cooking-summary-card").innerHTML = `
      <div class="card-title"><span>Cooking, Dining &amp; Outdoor Vibe</span></div>
      <div style="font-size:11.5px; color:var(--ink); margin-bottom:7px;">${cookAnswer}</div>
      ${scoreBar("Island Sink", rIsland.full, 66, rIsland.highDrop < 4 ? "Crisp highs" : "Warm tilt")}
      ${scoreBar("Range / Hood", rRange.full, 66, `SNR ${(rRange.mid - act.kitchenNoiseDb) >= 0 ? '+' : ''}${(rRange.mid - act.kitchenNoiseDb).toFixed(0)} dB`)}
      ${scoreBar("Dining Bay", rDining.full, 64, state.subMode === "dual" ? "Even sub-bass" : "Open fill")}
      ${scoreBar("Plunge Pool", rPool.full, 60, state.patioZone === "patio_pool" ? "Pool speaker" : state.door108 ? "Door 108 spill" : "Door closed")}
      ${scoreBar("Screened Patio", rPatio.full, 60, state.patioZone !== "none" ? "PAT-TV1 synced" : state.door109 ? "Door 109 spill" : "Door closed")}
    `;

    const spk = SPEAKERS[state.speaker];
    const items = [];
    let wiimCount = 0;
    let total = 0;

    if (state.speaker === "homepod") {
      items.push(["Current HomePod / iPod HiFi", 0]);
    } else {
      items.push(["Living: WiiM Amp Ultra", 549]); wiimCount++; total += 549;
      items.push([`Living: ${spk.name.split(" (")[0]}`, spk.price]); total += spk.price;
      if (state.subMode === "single") {
        items.push(["Sub 1: SVS 3000 Micro / SB-2000 Pro", 950]); total += 950;
      } else if (state.subMode === "dual") {
        items.push(["Dual Subs (+ SoundPath Wireless)", 1920]); total += 1920;
      }
    }
    if (state.kitchenZone === "ceiling") {
      items.push(["Kitchen: WiiM Amp Pro + 2× In-Ceiling", 800]); wiimCount++; total += 800;
    } else if (state.kitchenZone === "soundlite") {
      items.push(["Dining: 1× WiiM Sound Lite", 229]); wiimCount++; total += 229;
    }
    if (state.patioZone === "patio") {
      items.push(["Patio: WiiM Amp Pro + Outdoor Pair", 750]); wiimCount++; total += 750;
    } else if (state.patioZone === "patio_pool") {
      items.push(["Patio+Pool: WiiM Amp Pro + 2 Pairs", 1100]); wiimCount++; total += 1100;
    }
    if (state.officeZone !== "none") {
      items.push(["Office: 2× WiiM Sound Lite (Stereo)", 458]); wiimCount += 2; total += 458;
    }

    document.getElementById("top-wiim-count").textContent = wiimCount;
    document.getElementById("top-budget").textContent = `$${total.toLocaleString()}`;

    document.getElementById("bom-card").innerHTML = `
      <div class="card-title">
        <span>Active WiiM Ecosystem</span>
        <span style="font-family:var(--font-mono); color:var(--emerald);">${wiimCount} WiiM ${wiimCount === 1 ? "Node" : "Nodes"}</span>
      </div>
      ${items.map(([k, v]) => `<div class="bom-row"><span>${k}</span><span style="font-family:var(--font-mono)">$${v.toLocaleString()}</span></div>`).join("")}
      <div class="bom-total"><span>Estimated Total</span><strong>$${total.toLocaleString()}</strong></div>
      <div style="font-size:11px; color:var(--ink-muted); margin-top:6px;">
        Streams native <strong>Spotify Family Lossless (24-bit/44.1 kHz FLAC)</strong> with 1-tap room grouping or independent room streams.
      </div>
    `;
  }

  // ---- CONTROLS, PAN/ZOOM & THEME ----
  function renderControls() {
    document.getElementById("speaker-options").innerHTML = Object.values(SPEAKERS).map(s => `
      <button class="opt-btn" data-spk="${s.id}" data-active="${state.speaker === s.id}">
        <div class="opt-head"><span>${s.name}</span><span class="opt-price">${s.altPrice}</span></div>
        <div class="opt-meta">${s.meta}</div>
      </button>
    `).join("");

    document.querySelectorAll("#speaker-options .opt-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.speaker = btn.dataset.spk;
        renderControls();
        updateAll();
      });
    });

    document.getElementById("station-chips").innerHTML = STATIONS.map(st => `
      <button class="station-chip" data-st="${st.id}" data-active="${st.id === state.selectedStation}">${st.short}</button>
    `).join("");
    document.querySelectorAll(".station-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        state.selectedStation = btn.dataset.st;
        updateAll();
      });
    });
  }

  let cachedSources = [];
  function updateAll() {
    cachedSources = getActiveSources();
    renderHeatmap(cachedSources);
    renderOverlay(cachedSources);
    renderInspector(cachedSources);
    document.querySelectorAll(".station-chip").forEach(b => {
      b.dataset.active = String(b.dataset.st === state.selectedStation);
    });
  }

  function svgPointFromClient(clientX, clientY) {
    const svg = document.getElementById("plan-svg");
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 1600, y: 750 };
  }

  function wireEvents() {
    document.querySelectorAll("#sub-mode-row .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.subMode = btn.dataset.sub;
        document.querySelectorAll("#sub-mode-row .seg-btn").forEach(b => b.dataset.active = String(b === btn));
        updateAll();
      });
    });
    document.querySelectorAll("#activity-row .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.activity = btn.dataset.act;
        document.querySelectorAll("#activity-row .seg-btn").forEach(b => b.dataset.active = String(b === btn));
        updateAll();
      });
    });
    document.querySelectorAll("#band-tabs .band-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.band = btn.dataset.band;
        document.querySelectorAll("#band-tabs .band-btn").forEach(b => b.dataset.active = String(b === btn));
        updateAll();
      });
    });

    const bindChk = (id, key) => {
      document.getElementById(id).addEventListener("change", e => {
        state[key] = e.target.checked;
        updateAll();
      });
    };
    bindChk("chk-roomfit", "roomfit");
    bindChk("chk-quiet-shelf", "quietShelf");
    bindChk("chk-door108", "door108");
    bindChk("chk-door109", "door109");
    bindChk("chk-door101", "door101");

    const bindSel = (id, key) => {
      document.getElementById(id).addEventListener("change", e => {
        state[key] = e.target.value;
        updateAll();
      });
    };
    bindSel("sel-kitchen", "kitchenZone");
    bindSel("sel-patio", "patioZone");
    bindSel("sel-office", "officeZone");

    // Heatmap opacity slider
    const opSlider = document.getElementById("opacity-slider");
    const opVal = document.getElementById("opacity-val");
    opSlider.addEventListener("input", () => {
      state.opacity = Number(opSlider.value) / 100;
      opVal.textContent = `${opSlider.value}%`;
      document.getElementById("audio-field-img").style.opacity = String(state.opacity);
      document.getElementById("slot-first").classList.toggle("audio-under", state.opacity > 0.05);
    });

    // Vector Theme Picker (Paper / White / Blueprint / Dark)
    document.querySelectorAll(".theme-swatch").forEach(sw => {
      sw.addEventListener("click", () => {
        document.documentElement.setAttribute("data-theme", sw.dataset.theme);
        document.querySelectorAll(".theme-swatch").forEach(b => b.classList.toggle("active", b === sw));
      });
    });

    // Bottom Dock: Zoom & Layer Toggles
    const zoomBy = factor => {
      const cx = state.vb.x + state.vb.w / 2;
      const cy = state.vb.y + state.vb.h / 2;
      state.vb.w = Math.max(360, Math.min(2800, state.vb.w * factor));
      state.vb.h = state.vb.w * (VIEW_MAIN.h / VIEW_MAIN.w);
      state.vb.x = cx - state.vb.w / 2;
      state.vb.y = cy - state.vb.h / 2;
      applyViewBox();
    };
    document.getElementById("btn-zoom-in").addEventListener("click", () => zoomBy(0.8));
    document.getElementById("btn-zoom-out").addEventListener("click", () => zoomBy(1.25));
    document.getElementById("btn-fit-main").addEventListener("click", () => { state.vb = { ...VIEW_MAIN }; applyViewBox(); });
    document.getElementById("btn-fit-all").addEventListener("click", () => { state.vb = { ...VIEW_ALL }; applyViewBox(); });

    const toggleLayer = (btnId, slotId) => {
      const btn = document.getElementById(btnId);
      const slot = document.getElementById(slotId);
      btn.addEventListener("click", () => {
        const on = !slot.classList.contains("visible");
        slot.classList.toggle("visible", on);
        btn.classList.toggle("active", on);
      });
    };
    toggleLayer("btn-layer-site", "slot-site");
    toggleLayer("btn-layer-elec", "slot-elec1");
    toggleLayer("btn-layer-ghost", "slot-second");

    // Pan & Scroll-Wheel Zoom on Map Frame + Live Acoustic Cursor Probe
    const frame = document.getElementById("map-frame");
    const probe = document.getElementById("cursor-probe");
    let dragging = false;
    let startClient = null;
    let startVb = null;

    frame.addEventListener("mousedown", e => {
      if (e.target.closest(".bottom-dock") || e.target.closest(".st-pin")) return;
      dragging = true;
      frame.classList.add("panning");
      startClient = { x: e.clientX, y: e.clientY };
      startVb = { ...state.vb };
    });
    window.addEventListener("mousemove", e => {
      if (!dragging) return;
      const rect = frame.getBoundingClientRect();
      const dx = ((e.clientX - startClient.x) / rect.width) * startVb.w;
      const dy = ((e.clientY - startClient.y) / rect.height) * startVb.h;
      state.vb.x = startVb.x - dx;
      state.vb.y = startVb.y - dy;
      applyViewBox();
    });
    window.addEventListener("mouseup", () => {
      dragging = false;
      frame.classList.remove("panning");
    });

    frame.addEventListener("wheel", e => {
      e.preventDefault();
      const p = svgPointFromClient(e.clientX, e.clientY);
      const factor = e.deltaY < 0 ? 0.86 : 1.16;
      const nw = Math.max(360, Math.min(2800, state.vb.w * factor));
      const nh = nw * (VIEW_MAIN.h / VIEW_MAIN.w);
      const rx = (p.x - state.vb.x) / state.vb.w;
      const ry = (p.y - state.vb.y) / state.vb.h;
      state.vb.w = nw;
      state.vb.h = nh;
      state.vb.x = p.x - rx * nw;
      state.vb.y = p.y - ry * nh;
      applyViewBox();
    }, { passive: false });

    frame.addEventListener("mousemove", e => {
      if (dragging || e.target.closest(".bottom-dock")) {
        probe.style.display = "none";
        return;
      }
      const p = svgPointFromClient(e.clientX, e.clientY);
      if (p.x < FIELD_BOX.x || p.x > FIELD_BOX.x + FIELD_BOX.w || p.y < FIELD_BOX.y || p.y > FIELD_BOX.y + FIELD_BOX.h) {
        probe.style.display = "none";
        return;
      }
      const res = evalPoint(p.x, p.y, cachedSources);
      const rect = frame.getBoundingClientRect();
      probe.style.display = "block";
      probe.style.left = `${Math.min(rect.width - 180, Math.max(8, e.clientX - rect.left + 14))}px`;
      probe.style.top = `${Math.max(8, e.clientY - rect.top - 48)}px`;
      probe.innerHTML = `
        <div><span class="probe-db">${res.full.toFixed(1)} dB</span> Full · <strong>${res.sub.toFixed(1)} dB</strong> Sub</div>
        <div style="opacity:0.84">Mid ${res.mid.toFixed(0)} dB · High -${res.highDrop.toFixed(1)} dB</div>
      `;
    });
    frame.addEventListener("mouseleave", () => { probe.style.display = "none"; });
  }

  mountVectorLayers();
  applyViewBox();
  renderControls();
  wireEvents();
  updateAll();
})();
