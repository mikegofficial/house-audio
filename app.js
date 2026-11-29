/* ==========================================================================
   Austin Residence — Downstairs Acoustic Propagation & WiiM Multi-Room Engine
   True-Scale CAD Coordinate Space: 18.0 SVG units = 1'-0"
   Viewport Crop: viewBox="1115 345 1175 875" (~65.3' N-S x 48.6' W-E)
   ========================================================================== */
(function () {
  "use strict";

  const VB = { x: 1115, y: 345, w: 1175, h: 875 };
  const PX_PER_FT = 18.0;

  // Grid resolution for real-time acoustic field rendering (smooth & instant)
  const GRID_W = 196;
  const GRID_H = 146;

  // ---- SPEAKER CONFIGURATIONS (Measured Dispersion & Acoustic Profiles) ----
  const SPEAKERS = {
    ledge_kef: {
      id: "ledge_kef",
      name: "On-Ledge KEF (R3 / Q Concerto Meta)",
      meta: "Coaxial Uni-Q · 10° toe-in · Rear bungs · Protects Bath 1",
      price: 2499,
      altPrice: "$1,200–$2,499",
      lPos: { x: 1750, y: 553 },
      rPos: { x: 1865, y: 553 },
      aimL: Math.PI / 2 - 0.14, // pointing East (+Y), slight toe-in toward sofa
      aimR: Math.PI / 2 + 0.14,
      dispMid: 0.72,  // cos^p off-axis rolloff exponent (lower = wider!)
      dispHigh: 1.55, // KEF Uni-Q smooth controlled dispersion
      subRoll: 0,     // 80Hz HPF to sub
      maxSpl: 105,
      bathLeakDb: 0,
      note: "Balanced sweet spot: keeps Bath 1 wall 100% solid, delivers crisp coaxial vocals to Kitchen Island & Dining."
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
      dispHigh: 2.05, // Flush wall mounting narrows far off-axis highs slightly
      subRoll: 0,
      maxSpl: 104,
      bathLeakDb: 11, // Cutting open-back holes into 6.5" Wall 10 leaks into Bath 1!
      note: "Invisible look, slightly narrower off-axis highs in Kitchen/Dining; requires a decoupled false wall to protect Bath 1."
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
      bathLeakDb: 2,
      note: "Super clean on plaster wall with zero bench depth needed; slightly softer upper-mid projection into Dining Bay."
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
      dispMid: 0.35,  // Legendary ultra-wide horizontal dispersion!
      dispHigh: 0.65,
      subRoll: 0,
      maxSpl: 104,
      bathLeakDb: 0,
      note: "Widest horizontal dispersion in HiFi — Kitchen Island and Curved Dining Bay sound remarkably close to the sofa."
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
      subRoll: -13.5, // Steep rolloff below 48 Hz in 7,800 cu ft open plan!
      maxSpl: 91,
      bathLeakDb: 0,
      note: "360° spread but collapses stereo stage and drops 13+ dB in the 28–48 Hz Tinlicker sub-bass band."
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
      officeNoiseDb: 38,
      desc: "Conversational 68 dB at sofa — tests Fletcher-Munson quiet Tinlicker sub-bass & late-night vibe."
    },
    cooking: {
      name: "Cooking & Prep (Range Hood ON)",
      sofaTargetDb: 74,
      kitchenNoiseDb: 60, // Range hood + pan sizzle ~58-62 dB!
      diningNoiseDb: 51,
      patioNoiseDb: 46,
      officeNoiseDb: 40,
      desc: "74 dB Living Room + 60 dB Kitchen range hood & sizzle — tests if you can comfortably enjoy music while cooking."
    },
    party: {
      name: "Dinner Party / Hosting",
      sofaTargetDb: 79,
      kitchenNoiseDb: 62,
      diningNoiseDb: 60,
      patioNoiseDb: 54,
      officeNoiseDb: 44,
      desc: "79 dB lively hosting across Living, Kitchen, Curved Dining Bay, and Courtyard Pool."
    }
  };

  // ---- PINNED LISTENING STATIONS (Exact SVG coordinates) ----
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
      x: 1899, y: 477,
      zone: "bath1",
      desc: "Directly behind 6.5\" Wall 10 — verifies how well your Rockwool + solid-wall choice blocks bass & voice bleed."
    }
  ];

  // ---- ARCHITECTURAL WALL SEGMENTS FOR RAY-CAST ATTENUATION ----
  // Format: [x1, y1, x2, y2, lossDbClosed, lossDbOpen, tag]
  const WALLS = [
    // West wall Living/Bath1 shared (Wall 10) + Exterior West
    [1385, 534, 1962, 534, 24, 24, "bath1_west"],
    // South Kitchen / Mud Room partition (Wall 15)
    [1382, 534, 1382, 834, 22, 22, "south_kit"],
    // Door 109 (Dining -> Screened Patio)
    [1382, 834, 1382, 888, 22, 1.5, "door109"],
    // Screened Patio East/South screen wall
    [1382, 888, 1382, 922, 22, 22, "patio_wall"],
    // East Living wall piers flanking Door 108
    [1618, 918, 1677, 918, 24, 24, "east_pier_s"],
    // Door 108 (12'x10' Living -> Pool Courtyard)
    [1677, 918, 1893, 918, 26, 0.8, "door108"],
    // East pier north of Door 108 + Powder Room wall
    [1893, 918, 1966, 918, 24, 24, "east_pier_n"],
    [1966, 918, 1966, 1075, 24, 24, "powder_s"],
    // Curved Dining Bay North & East glass perimeter (approximate segments)
    [1618, 918, 1618, 985, 24, 24, "din_n"],
    [1618, 985, 1550, 1068, 24, 24, "din_ne"],
    [1550, 1068, 1435, 1072, 24, 24, "din_e"],
    [1435, 1072, 1382, 1020, 24, 24, "din_se"],
    // Living North wall (West half: solid wall to Entry/Bath1/Office)
    [1962, 534, 1962, 682, 22, 22, "liv_n_w"],
    // Entry arched glass partition (x=1962, y=682..840 -> partial glass/open archway)
    [1962, 682, 1962, 840, 6, 6, "entry_arch"],
    // Living North wall East stub
    [1962, 840, 1962, 918, 22, 22, "liv_n_e"],
    // Office South wall (separates Office from Bath 1)
    [1966, 382, 1966, 534, 24, 24, "off_s"],
    // Office East wall (Entry hallway side) + Arched Door 101
    [1966, 649, 1982, 649, 22, 22, "off_e1"],
    [1982, 649, 2036, 649, 21, 3.0, "door101"],
    [2036, 649, 2158, 649, 22, 22, "off_e2"],
    // Bath 1 West & South exterior
    [1802, 382, 1802, 534, 24, 24, "bath1_s"],
    // Mud room / Patio divider
    [1156, 696, 1382, 696, 22, 22, "mud_patio"]
  ];

  // ---- APPLICATION STATE ----
  const state = {
    speaker: "ledge_kef",
    subMode: "single",       // none | single | dual
    roomfit: true,
    quietShelf: true,
    activity: "cooking",     // quiet | cooking | party
    door108: false,
    door109: false,
    door101: false,
    kitchenZone: "none",     // none | ceiling | soundlite
    patioZone: "none",       // none | patio | patio_pool
    officeZone: "none",      // none | sync | indep
    band: "full",            // full | sub | mid | high
    selectedStation: "island",
    dark: false
  };

  // ---- GEOMETRY HELPERS ----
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
        // Low-frequency sub-bass transmits more readily through walls than highs
        if (isSub) l *= 0.42;
        loss += l;
      }
    }
    // Cap unrealistic double-corner diffraction spikes
    return Math.min(loss, isSub ? 18 : 34);
  }

  function getActiveSources() {
    const spk = SPEAKERS[state.speaker];
    const act = ACTIVITIES[state.activity];
    // Calibrate source reference SPL (at 1m / 3.28ft) so East Sofa hits act.sofaTargetDb
    // Sofa is ~13.5 ft from mains -> ~10 dB indoor semi-reverberant drop
    const base1m = act.sofaTargetDb + 10.2;
    const sources = [];

    // Living Room Mains
    if (spk.rPos) {
      sources.push({
        kind: "main", zone: "living", label: "L",
        x: spk.lPos.x, y: spk.lPos.y, aim: spk.aimL,
        spl1m: base1m - 3.0, // two speakers sum +3 dB
        dispMid: spk.dispMid, dispHigh: spk.dispHigh,
        subRoll: spk.subRoll
      });
      sources.push({
        kind: "main", zone: "living", label: "R",
        x: spk.rPos.x, y: spk.rPos.y, aim: spk.aimR,
        spl1m: base1m - 3.0,
        dispMid: spk.dispMid, dispHigh: spk.dispHigh,
        subRoll: spk.subRoll
      });
    } else {
      // Single HomePod baseline
      sources.push({
        kind: "main", zone: "living", label: "HP",
        x: spk.lPos.x, y: spk.lPos.y, aim: spk.aimL,
        spl1m: Math.min(base1m, spk.maxSpl - 4),
        dispMid: spk.dispMid, dispHigh: spk.dispHigh,
        subRoll: spk.subRoll
      });
    }

    // Living Room Subwoofers (disabled on HomePod baseline unless toggled)
    if (state.speaker !== "homepod" && state.subMode !== "none") {
      const shelfBoost = (state.quietShelf && state.activity === "quiet") ? 4.5 : (state.quietShelf ? 1.8 : 0);
      const subBase = base1m + 2.5 + shelfBoost - (state.subMode === "dual" ? 2.5 : 0);
      sources.push({
        kind: "sub", zone: "living", label: "SUB 1",
        x: 1922, y: 551, aim: Math.PI / 2,
        spl1m: subBase
      });
      if (state.subMode === "dual") {
        sources.push({
          kind: "sub", zone: "living", label: "SUB 2",
          x: 1800, y: 814, aim: -Math.PI / 2,
          spl1m: subBase
        });
      }
    }

    // Kitchen / Dining Fill Zone
    if (state.kitchenZone === "ceiling") {
      // Gently balanced -4 dB below mains so Living Room imaging stays intact
      const fillSpl = base1m - 5.0;
      sources.push({
        kind: "fill", zone: "kitchen", label: "K1",
        x: 1593, y: 729, aim: 0, omni: true, spl1m: fillSpl, dispMid: 0.2, dispHigh: 0.4, subRoll: -7
      });
      sources.push({
        kind: "fill", zone: "kitchen", label: "K2",
        x: 1593, y: 855, aim: 0, omni: true, spl1m: fillSpl, dispMid: 0.2, dispHigh: 0.4, subRoll: -7
      });
    } else if (state.kitchenZone === "soundlite") {
      sources.push({
        kind: "fill", zone: "kitchen", label: "WSL",
        x: 1593, y: 909, aim: Math.PI * 0.8, omni: true, spl1m: base1m - 3.5, dispMid: 0.3, dispHigh: 0.8, subRoll: -6
      });
    }

    // Screened Patio & Pool Zone
    if (state.patioZone === "patio" || state.patioZone === "patio_pool") {
      const patSpl = base1m - 2.5;
      sources.push({
        kind: "outdoor", zone: "patio", label: "P1",
        x: 1238, y: 760, aim: 0, spl1m: patSpl, dispMid: 0.6, dispHigh: 1.2, subRoll: -6
      });
      sources.push({
        kind: "outdoor", zone: "patio", label: "P2",
        x: 1238, y: 842, aim: 0, spl1m: patSpl, dispMid: 0.6, dispHigh: 1.2, subRoll: -6
      });
    }
    if (state.patioZone === "patio_pool") {
      sources.push({
        kind: "outdoor", zone: "pool", label: "POOL",
        x: 1647, y: 940, aim: 0.5, omni: false, spl1m: base1m - 1.5, dispMid: 0.5, dispHigh: 1.0, subRoll: -5
      });
    }

    // Downstairs Office Zone
    if (state.officeZone === "sync" || state.officeZone === "indep") {
      const offSpl = (state.officeZone === "indep" ? 73 : base1m - 5.5);
      sources.push({
        kind: "office", zone: "office", label: state.officeZone === "indep" ? "OFF-L*" : "OFF-L",
        x: 2061, y: 616, aim: -Math.PI / 2, spl1m: offSpl, dispMid: 0.45, dispHigh: 0.9, subRoll: -5,
        independent: state.officeZone === "indep"
      });
      sources.push({
        kind: "office", zone: "office", label: state.officeZone === "indep" ? "OFF-R*" : "OFF-R",
        x: 2142, y: 616, aim: -Math.PI / 2, spl1m: offSpl, dispMid: 0.45, dispHigh: 0.9, subRoll: -5,
        independent: state.officeZone === "indep"
      });
    }

    return sources;
  }

  // ---- EVALUATE ACOUSTIC FIELD AT ANY POINT (x, y) IN SVG COORDS ----
  function evalPoint(px, py, sources) {
    const spkCfg = SPEAKERS[state.speaker];
    let eFull = 0, eSub = 0, eMid = 0, eHigh = 0;

    // 2D Standing-Wave Room Mode Factor inside Living + Kitchen open volume (1385..1962, 534..920)
    // Modes: W-E (21 ft -> 27/54 Hz), N-S (32 ft -> 35/53 Hz)
    const inOpenPlan = (px >= 1380 && px <= 1970 && py >= 530 && py <= 1075);
    let modalDb = 0;
    if (inOpenPlan) {
      const uX = (px - 1382) / (1962 - 1382); // 0..1 South->North (32 ft)
      const uY = (py - 534) / (918 - 534);    // 0..1 West->East (21 ft)
      // 54 Hz triple-stacked mode (2nd W-E & 3rd N-S) + 27 Hz 1st W-E
      const m54 = Math.cos(2 * Math.PI * uY) * 0.65 + Math.cos(3 * Math.PI * uX) * 0.35;
      const m27 = Math.cos(Math.PI * uY);
      let rawMode = m54 * 5.8 + m27 * 3.2; // up to +9 dB peaks / -9 dB nulls!
      if (state.subMode === "dual") {
        // Opposing Sub 2 at East Sofa cancels odd/even W-E modes dramatically!
        rawMode *= 0.26;
      }
      if (state.roomfit && rawMode > 0) {
        // RoomFit cuts positive modal peaks cleanly by ~70%, cannot boost deep nulls
        rawMode *= 0.28;
      }
      modalDb = rawMode;
    }

    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      const dx = px - s.x;
      const dy = py - s.y;
      const distFt = Math.max(2.2, Math.hypot(dx, dy) / PX_PER_FT);
      const isSub = s.kind === "sub";

      // Semi-reverberant indoor distance falloff (~4.2 dB per doubling indoors, 5.5 dB outdoors)
      const isOut = (px < 1382 && py > 696) || (py > 918 && px > 1620);
      const spreadFactor = isOut ? 17.5 : (isSub ? 11.5 : 13.8);
      const distLoss = spreadFactor * Math.log10(distFt / 3.28);

      // Wall attenuation
      const wLoss = wallLoss(s.x, s.y, px, py, isSub, spkCfg);

      // Off-axis directivity (Mid vs High)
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

  // ---- COLORMAP (Warm Acoustic Palette: Deep Slate -> Teal -> Emerald -> Amber -> Terracotta) ----
  function dbToColor(val, minV, maxV, isSubBand) {
    const t = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)));
    const stops = isSubBand
      ? [
          [0.00, [30, 41, 82, 40]],
          [0.30, [37, 99, 235, 115]],
          [0.58, [16, 185, 129, 155]],
          [0.82, [245, 158, 11, 185]],
          [1.00, [220, 38, 38, 210]]
        ]
      : [
          [0.00, [51, 65, 85, 35]],
          [0.28, [14, 116, 144, 110]],
          [0.56, [31, 157, 118, 155]],
          [0.80, [229, 149, 0, 180]],
          [1.00, [194, 65, 12, 205]]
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

  // ---- RENDER HEATMAP CANVAS ----
  function renderHeatmap(sources) {
    const canvas = document.getElementById("acoustic-canvas");
    if (canvas.width !== GRID_W || canvas.height !== GRID_H) {
      canvas.width = GRID_W;
      canvas.height = GRID_H;
    }
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(GRID_W, GRID_H);
    const data = img.data;

    const minV = state.band === "sub" ? 48 : 46;
    const maxV = state.band === "sub" ? 86 : 82;
    const isSub = state.band === "sub";

    for (let gy = 0; gy < GRID_H; gy++) {
      const py = VB.y + ((gy + 0.5) / GRID_H) * VB.h;
      for (let gx = 0; gx < GRID_W; gx++) {
        const px = VB.x + ((gx + 0.5) / GRID_W) * VB.w;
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
    ctx.putImageData(img, 0, 0);

    // Update legend
    document.getElementById("legend-min").textContent = `${minV} dB`;
    document.getElementById("legend-max").textContent = `${maxV} dB`;
    document.getElementById("legend-ramp").style.background = isSub
      ? "linear-gradient(90deg, rgba(30,41,82,0.35), #2563eb, #10b981, #f59e0b, #dc2626)"
      : "linear-gradient(90deg, rgba(51,65,85,0.35), #0e7490, #1f9d76, #e59500, #c2410c)";
    const notes = {
      full: "Overall Music Loudness (dBA)",
      sub: "28–60 Hz Sub-Bass & 54 Hz Standing-Wave Modes (Toggle Sub 2 & RoomFit to watch nulls flatten!)",
      mid: "300 Hz–3 kHz Vocal & Guitar Clarity",
      high: "4–12 kHz Treble Dispersion (Compare In-Wall vs. On-Ledge KEF vs. Philharmonic BMR!)"
    };
    document.getElementById("legend-note").textContent = notes[state.band];
  }

  // ---- RENDER SVG OVERLAY (Doors, Speakers, Subs, Station Pins) ----
  function renderOverlay(sources) {
    const svg = document.getElementById("overlay-svg");
    const parts = [];

    // Dynamic Door Highlights (Green = Open, Amber/Muted = Closed)
    const doors = [
      { id: "Door 108", x1: 1677, y1: 918, x2: 1893, y2: 918, open: state.door108, lx: 1785, ly: 938 },
      { id: "Door 109", x1: 1382, y1: 834, x2: 1382, y2: 888, open: state.door109, lx: 1365, ly: 862 },
      { id: "Door 101", x1: 1982, y1: 649, x2: 2036, y2: 649, open: state.door101, lx: 2009, ly: 670 }
    ];
    doors.forEach(d => {
      const col = d.open ? "#16a34a" : "#64748b";
      const dash = d.open ? "10 8" : "none";
      parts.push(`<line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="${col}" stroke-width="8" stroke-dasharray="${dash}" stroke-linecap="round" opacity="0.9"/>`);
      parts.push(`<text x="${d.lx}" y="${d.ly}" text-anchor="middle" font-size="16" font-weight="700" fill="${col}">${d.id} ${d.open ? "OPEN" : ""}</text>`);
    });

    // Speaker & Sub Icons
    sources.forEach(s => {
      const fill = s.kind === "sub" ? "#2563eb"
        : s.kind === "fill" ? "#0d9488"
        : s.kind === "outdoor" ? "#16a34a"
        : s.kind === "office" ? "#9333ea"
        : "#b85d19";

      if (s.kind === "sub") {
        parts.push(`<rect x="${s.x - 16}" y="${s.y - 16}" width="32" height="32" rx="5" fill="${fill}" stroke="#fff" stroke-width="3"/>`);
        parts.push(`<text x="${s.x}" y="${s.y - 22}" text-anchor="middle" font-size="16" font-weight="800" fill="${fill}" stroke="#fff" stroke-width="3" paint-order="stroke">${s.label}</text>`);
      } else {
        parts.push(`<circle cx="${s.x}" cy="${s.y}" r="14" fill="${fill}" stroke="#fff" stroke-width="3"/>`);
        parts.push(`<text x="${s.x}" y="${s.y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${s.label}</text>`);
      }
    });

    // Clickable Listening Station Pins
    STATIONS.forEach(st => {
      const active = st.id === state.selectedStation;
      const r = active ? 18 : 13;
      const stroke = active ? "#b85d19" : "#1b1917";
      const fill = active ? "#ffffff" : "rgba(255,255,255,0.92)";
      const res = evalPoint(st.x, st.y, sources);
      const dbTxt = Math.round(res[state.band]);
      parts.push(`
        <g class="st-pin" data-st="${st.id}" style="cursor:pointer">
          <circle cx="${st.x}" cy="${st.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 4.5 : 2.5}"/>
          <text x="${st.x}" y="${st.y + 5}" text-anchor="middle" font-size="${active ? 14 : 12}" font-weight="800" fill="#1b1917">${dbTxt}</text>
          <text x="${st.x}" y="${st.y + r + 17}" text-anchor="middle" font-size="15" font-weight="700" fill="#1b1917" stroke="#ffffff" stroke-width="4" paint-order="stroke">${st.short}</text>
        </g>
      `);
    });

    svg.innerHTML = parts.join("");
    svg.querySelectorAll(".st-pin").forEach(el => {
      el.addEventListener("click", (e) => {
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
      ? `<div class="callout danger"><strong>Bath 1 Isolation Alert:</strong> Cutting flush in-wall speakers directly into 6.5" Wall 10 increases audio leak into Bath 1 by ~11 dB. Frame a decoupled false wall or switch to On-Ledge KEF.</div>`
      : (st.id === "range" && state.activity === "cooking" && snr < 7)
      ? `<div class="callout"><strong>Range Hood Tip:</strong> At ${Math.round(res.mid)} dB vocals vs. 60 dB hood noise, music is audible as background but loses sparkle. Try <strong>Philharmonic BMR</strong> or toggle <strong>Kitchen Ceiling Fill</strong> to lift clarity by +6 dB without blasting the Living Room.</div>`
      : (st.id === "office" && state.officeZone === "indep")
      ? `<div class="callout emerald"><strong>Spotify Family Win:</strong> Your profile plays Tinlicker on the Office WiiM pair while Kelsey casts her own Spotify profile to the Living Room simultaneously!</div>`
      : "";

    document.getElementById("station-card").innerHTML = `
      <div class="card-title">
        <span>Station Inspector</span>
        <span class="station-badge ${badgeCls}">${badgeTxt}</span>
      </div>
      <div style="font-size:15px; font-weight:700;">${st.name}</div>
      <div style="font-size:12px; color:var(--ink-secondary); margin-top:2px;">${st.desc}</div>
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

    // Live Cooking & Entertaining Verdict Card
    const rIsland = evalPoint(1516, 722, sources);
    const rRange  = evalPoint(1413, 733, sources);
    const rDining = evalPoint(1481, 988, sources);
    const rPool   = evalPoint(1782, 1035, sources);
    const rPatio  = evalPoint(1271, 844, sources);

    const scoreBar = (label, db, target, note) => {
      const pct = Math.max(12, Math.min(100, Math.round(((db - 44) / 36) * 100)));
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
      ? "At the Island Sink it's enjoyable, but under a 60 dB range hood you'll lose vocal detail unless you raise Living Room volume or add gentle Kitchen ceiling fill."
      : "Great open-plan coverage across Kitchen & Dining — toggle Door 108 or Patio Zone to carry the vibe outdoors.";

    document.getElementById("cooking-summary-card").innerHTML = `
      <div class="card-title"><span>Cooking, Dining &amp; Outdoor Vibe</span></div>
      <div style="font-size:12px; color:var(--ink); margin-bottom:8px;">${cookAnswer}</div>
      ${scoreBar("Island Sink", rIsland.full, 66, rIsland.highDrop < 4 ? "Crisp highs" : "Slight warm tilt")}
      ${scoreBar("Range / Hood", rRange.full, 66, `SNR ${(rRange.mid - act.kitchenNoiseDb) >= 0 ? '+' : ''}${(rRange.mid - act.kitchenNoiseDb).toFixed(0)} dB`)}
      ${scoreBar("Dining Bay", rDining.full, 64, state.subMode === "dual" ? "Even sub-bass" : "Warm open fill")}
      ${scoreBar("Plunge Pool", rPool.full, 60, state.patioZone === "patio_pool" ? "Dedicated pool spk" : state.door108 ? "Door 108 spill" : "Door 108 closed")}
      ${scoreBar("Screened Patio", rPatio.full, 60, state.patioZone !== "none" ? "PAT-TV1 synced" : state.door109 ? "Door 109 spill" : "Door 109 closed")}
    `;

    // Live WiiM Hardware & Budget Tally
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
        All WiiM zones stream native <strong>Spotify Family Lossless (24-bit/44.1 kHz FLAC)</strong> with sample-accurate multi-room grouping or independent room streams.
      </div>
    `;
  }

  // ---- UI CONTROLS & INITIALIZATION ----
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

    // Live cursor acoustic probe
    const frame = document.getElementById("map-frame");
    const probe = document.getElementById("cursor-probe");
    frame.addEventListener("mousemove", e => {
      const rect = frame.getBoundingClientRect();
      const fx = (e.clientX - rect.left) / rect.width;
      const fy = (e.clientY - rect.top) / rect.height;
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
      const sx = VB.x + fx * VB.w;
      const sy = VB.y + fy * VB.h;
      const res = evalPoint(sx, sy, cachedSources);
      probe.style.display = "block";
      const leftPx = Math.min(rect.width - 175, Math.max(8, e.clientX - rect.left + 14));
      const topPx = Math.max(8, e.clientY - rect.top - 48);
      probe.style.left = `${leftPx}px`;
      probe.style.top = `${topPx}px`;
      probe.innerHTML = `
        <div><span class="probe-db">${res.full.toFixed(1)} dB</span> Full · <strong>${res.sub.toFixed(1)} dB</strong> Sub</div>
        <div style="opacity:0.82">Mid ${res.mid.toFixed(0)} dB · High -${res.highDrop.toFixed(1)} dB</div>
      `;
    });
    frame.addEventListener("mouseleave", () => { probe.style.display = "none"; });

    // Theme toggle
    document.getElementById("theme-toggle").addEventListener("click", () => {
      state.dark = !state.dark;
      document.documentElement.classList.toggle("dark", state.dark);
      document.getElementById("theme-toggle").textContent = state.dark ? "Light Mode" : "Dark Mode";
    });
  }

  // Load exact first.svg architectural blueprint cropped to Main Residence + Pool + Patio
  fetch("layers/first.svg")
    .then(r => r.text())
    .then(svgText => {
      const wrap = document.getElementById("blueprint-wrap");
      wrap.innerHTML = svgText;
      const svgEl = wrap.querySelector("svg");
      if (svgEl) {
        svgEl.setAttribute("viewBox", `${VB.x} ${VB.y} ${VB.w} ${VB.h}`);
        svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
      }
      renderControls();
      wireEvents();
      updateAll();
    })
    .catch(err => {
      console.error("Failed to load layers/first.svg", err);
      renderControls();
      wireEvents();
      updateAll();
    });
})();
