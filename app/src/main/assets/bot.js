// ==UserScript==
// @name         OpenFront Economy & Nuke Bot (v5.3 Hardened · AggroBot Safety · Smart SEAD & Co-op)
// @namespace    https://openfront.io/
// @version      5.3.1
// @description  Hardened Economy & Nuke Bot with AggroBot-grade safety: shared gold commitment ledger, pending build/upgrade confirmation, safe EventBus rebinding, full-disk nuke collateral protection, ID-tracked SEAD & Co-op verification, independent Warship/Nuke streams, and UI/UX Pro Max HUD.
// @match        https://openfront.io/*
// @match        https://*.openfront.io/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(() => {
  'use strict';

  const FLAG = '__openFrontEconomyBuilderOnly';
  if (window[FLAG]) return;
  window[FLAG] = true;

  const STORAGE_KEY = 'of_builder_pro_settings_v49';
  const STYLE_ID = 'of-builder-pro-ux-styles';

  const TYPES = ['City', 'Factory', 'Port', 'SAM Launcher', 'Missile Silo'];
  const LABELS = {
    'City': 'City',
    'Factory': 'Factory',
    'Port': 'Port',
    'SAM Launcher': 'SAM',
    'Missile Silo': 'Silo'
  };

  const ATOM_BOMB_COST = 750_000;
  const HYDROGEN_BOMB_COST = 5_000_000;
  const MIRV_FALLBACK_COST = 25_000_000;
  const DEFAULT_FALLBACK_COST = 1_000_000;
  const WARSHIP_SPAWN_DELAY_MS = 240;
  const PENDING_ACTION_TTL_MS = 4500;
  const GOLD_COMMIT_TTL_MS = 3500;

  // ==================== Vector SVG Icon System (Compact Sizing) ====================
  const SVG_ICONS = {
    grip: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" stroke="none" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" stroke="none" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
    zap: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
    crosshair: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>',
    flame: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    anchor: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    map: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    coins: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/></svg>',
    minimize: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    expand: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    chevronDown: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    users: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
  };

  const defaultSettings = {
    selected: {
      'City': true,
      'Factory': true,
      'Port': true,
      'SAM Launcher': false,
      'Missile Silo': false
    },
    allowBuild: true,
    allowUpgrade: true,
    safeInterior: true,
    turboMode: false,               // Default: Normal lag-free speed
    reserveGold: 0,
    upgradeMultiplier: 1,           // 1x, 5x, 10x, 50x
    smartExtraNukes: 0,             // Extra 750K Atom Bombs on top of calculated SAM interception
    seadDelayMs: 1500,              // Base delay (ms) before 5M H-Bomb in Smart Strike
    salvoCount: 201,                // Manual Salvo count (in Special Features)
    salvoArc: 'auto',               // 'auto' | 'up' | 'down' | 'mix'
    warshipCount: 10,               // Custom Warship batch count
    regionRadius: 80,               // Radius (in tiles) for Region Lock
    coopRoom: '',                   // Shared room code for Co-op Smart Nuke
    coopEnabled: false,             // Auto-connect to Co-op room
    // Special features (Always OFF by default & reset after each match)
    autoBombStructs: false,
    autoBombStructsType: 'atom',    // 'atom' | 'hydro' | 'both'
    autoBombLand: false,
    autoBombLandType: 'atom',       // 'atom' | 'hydro' | 'mirv'
    autoDefensePost: false,
    regionLockEnabled: false,
    minimized: false,
    posX: null,
    posY: null
  };

  let cfg = { ...defaultSettings };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    cfg = {
      ...defaultSettings,
      ...saved,
      selected: { ...defaultSettings.selected, ...(saved.selected || {}) },
      autoBombStructs: false,
      autoBombLand: false,
      autoDefensePost: false,
      regionLockEnabled: false
    };
  } catch (_) {}

  const saveCfg = () => {
    try {
      const toSave = {
        ...cfg,
        autoBombStructs: false,
        autoBombLand: false,
        autoDefensePost: false,
        regionLockEnabled: false
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (_) {}
  };

  let game = null, bus = null, BuildEvent = null, UpgradeEvent = null, CapturedNukeEvent = null;
  let hookedBus = null, origEmit = null;
  let hookedPlayer = null, origPlayerActions = null;
  let cachedNativeBatchMode = null; // 0 = none, 3 = 3rd arg, 4 = 4th arg
  let cachedBatchCtor = null;

  let active = false, busy = false, autoBombBusy = false, generation = 0;
  let lastActionAt = 0, lastAutoBombAt = 0, lastEmitAt = 0, landScanPhase = 0;
  let extrasOpen = false;
  let buildTurnToggle = false;
  let strikeLock = false;
  let loopTimerId = null;

  // Shared Gold Ledger & Pending Build/Upgrade Confirmation (AggroBot pattern)
  let goldCommitments = []; // { ts, startGold, cost, purpose }
  const PENDING_ACTIONS = new Map(); // key -> { kind, type, tile, requestTile, unitId, prevLevel, ts }

  // Region Lock state
  let pickingRegionCenter = false;
  let regionCenter = null; // { tile, x, y }

  let borderInflight = null;
  let borderCache = {
    tick: -100,
    ts: 0,
    playerId: null,
    hasFronts: false,
    allBorders: [],
    borderSet: new Set(),
    coastalBorders: [],
    bbox: null,
    enemyFronts: [],        // Hostile non-allied players/nations (for Safe Interior)
    enemyFrontsSample: [],  // Compact subsampled fronts for fast distance checks
    defensePostFronts: []   // Enemies + Nations + Alliances (Excludes Same-Team & Tribes)
  };

  // UI Elements
  let panel = null, bodyWrap = null, miniBar = null, extrasWrap = null, extrasToggleBtn = null;
  let miniPlayBtn = null, miniTurboBtn = null, miniSmartBtn = null, miniCoopBtn = null, miniShipBtn = null, miniCountSpan = null;
  let statusEl = null, statusTextEl = null, stateBadgeEl = null, goldValEl = null, nukeValEl = null;
  let smartStrikeBtn = null, coopStrikeBtn = null, coopToggleBtn = null, coopRoomInput = null, coopInfoEl = null, coopDotEl = null, coopTextEl = null;
  let salvoBtn = null, warshipBtn = null, startBtn = null, stopBtn = null, turboBtn = null;
  let multSelect = null, arcSelect = null, regionPickBtn = null;
  let cbAutoStruct = null, cbAutoLand = null, cbAutoDef = null, cbRegionLock = null;
  let structChipEls = {};
  let metricPillEls = {};
  let lastDomState = { status: '', gold: '', nukes: '', counts: '', miniCount: '', badge: '', coopInfo: '', coopDot: '', extrasBtn: '', panelState: '', minimized: null };
  let lastTelemetryAt = 0;
  let resizeRafId = 0;

  let wasDragged = false;
  let statusMessage = 'Ready · Select options and press Start';
  let cursor = 0, coastCursor = 0, unitScanCursor = 0, gridScanPhase = 0;
  let probeCount = 0, actionCount = 0, typeRotation = 0;

  // Interactive Armed States
  let salvoArmed = false;
  let warshipArmed = false;
  let smartStrikeArmed = false;
  let coopStrikeArmed = false;
  let isReplayingAction = false;
  let activeSalvoTimer = null;
  let activeWarshipTimer = null;
  let activeSeadTimeout = null;
  let activeSeadVerifyTimeout = null;
  let activeCoopWaitTimer = null;
  let activeCoopDelayTimeout = null;
  let activeCoopHTimeout = null;
  let salvoRemaining = 0;
  let warshipRemaining = 0;
  let matchWasEnded = false;

  // Co-op Smart Nuke Sync State
  const myCoopPeerId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36).slice(-4);
  let coopWs = null;
  let coopState = 'offline'; // 'offline' | 'connecting' | 'online' | 'error'
  let coopReconnectTimer = null;
  let coopReconnectDelay = 2000;
  let coopHeartbeatTimer = null;
  let coopPeers = new Map(); // pid -> { pid, playerId, name, ready, availGold, tick, mapSig, siloPts, lastSeenAt }
  let seenCoopStrikeIds = new Set();
  let activeCoopStrike = null; // { strikeId, expectedPeers, doneReports, hLaunched, cmd }

  const NEGATIVE = new Map();
  const COOLDOWN = new Map();
  const COAST_CACHE = new Map();
  const AUTO_NUKE_COOLDOWN = new Map();
  const TYPE_BUILD_BACKOFF = new Map();

  // Balanced transport pacing: snappy Normal mode, fast Turbo mode, protected by PENDING_ACTIONS & gold ledger
  const getSpeedParams = () => cfg.turboMode
    ? { loopMs: 30, gapMs: 25, batchSize: 8, maxProbes: 48, maxActions: 4 }
    : { loopMs: 65, gapMs: 65, batchSize: 5, maxProbes: 24, maxActions: 2 };

  const safe = (fn, fallback = null) => {
    try {
      const v = fn();
      return v === undefined ? fallback : v;
    } catch (_) {
      return fallback;
    }
  };

  const num = (fn, fallback = 0) => {
    const n = Number(safe(fn, fallback));
    return Number.isFinite(n) ? n : fallback;
  };

  const tileX = ref => {
    try { return Number(game.x(ref)); } catch (_) { return -1; }
  };
  const tileY = ref => {
    try { return Number(game.y(ref)); } catch (_) { return -1; }
  };

  const withTimeout = (promise, ms = 850) => {
    let tid = 0;
    const timer = new Promise((_, reject) => {
      tid = setTimeout(() => reject(new Error('timeout')), ms);
    });
    return Promise.race([Promise.resolve(promise), timer]).finally(() => {
      if (tid) clearTimeout(tid);
    });
  };

  const myPlayer = () => safe(() => game?.myPlayer?.(), null);
  const tick = () => num(() => game?.ticks?.(), 0);
  const playerID = p => safe(() => p?.id?.(), null);
  const isInfiniteGold = () => safe(() => game?.config?.().infiniteGold?.(), false) === true;

  // Race-free worker query: invokes original unwrapped actions() directly
  const botActionsQuery = (me, tile, types) => {
    if (!me) return Promise.resolve(null);
    try {
      const fn = (hookedPlayer === me && typeof origPlayerActions === 'function')
        ? origPlayerActions
        : (typeof me.actions === 'function' ? me.actions.bind(me) : null);
      if (!fn) return Promise.resolve(null);
      return withTimeout(fn(tile, types), 800).catch(() => null);
    } catch (_) {
      return Promise.resolve(null);
    }
  };

  const gold = p => {
    const v = safe(() => p?.gold?.(), 0);
    if (typeof v === 'bigint') {
      if (v > BigInt(Number.MAX_SAFE_INTEGER))
        return Number.MAX_SAFE_INTEGER;
      if (v < 0n) return 0;
    }
    return Math.max(0, Number(v) || 0);
  };

  // ==================== Shared Gold Commitment Ledger (AggroBot pattern) ====================
  function pendingCommittedGold(me) {
    if (isInfiniteGold() || !me) return 0;
    const now = Date.now();
    const cash = gold(me);
    goldCommitments = goldCommitments.filter(c =>
      (now - c.ts) <= GOLD_COMMIT_TTL_MS && cash > (c.startGold - c.cost + 1)
    );
    let total = 0;
    for (let i = 0; i < goldCommitments.length; i++) {
      total += goldCommitments[i].cost;
    }
    return total;
  }

  function effectiveAvailableGold(me) {
    if (isInfiniteGold()) return Number.MAX_SAFE_INTEGER;
    if (!me) return 0;
    return Math.max(0, gold(me) - pendingCommittedGold(me) - cfg.reserveGold);
  }

  function canAffordGold(me, cost) {
    if (isInfiniteGold()) return true;
    if (!me || !Number.isFinite(cost) || cost < 0) return false;
    return (gold(me) - pendingCommittedGold(me) - cost) >= cfg.reserveGold;
  }

  function commitGoldSpend(me, cost, purpose) {
    if (isInfiniteGold() || !me || !Number.isFinite(cost) || cost <= 0) return;
    goldCommitments.push({
      ts: Date.now(),
      startGold: gold(me),
      cost,
      purpose
    });
    if (goldCommitments.length > 40) goldCommitments.shift();
  }

  // ==================== Pending Build/Upgrade Confirmation Tracker ====================
  function reconcilePendingActions(units) {
    if (!PENDING_ACTIONS.size) return;
    const now = Date.now();
    for (const [key, p] of PENDING_ACTIONS.entries()) {
      let confirmed = false;
      if (p.kind === 'upgrade') {
        confirmed = units.some(u =>
          String(safe(() => u.id?.(), '')) === String(p.unitId) &&
          safe(() => u.type?.(), '') === p.type &&
          num(() => u.level?.(), 0) > p.prevLevel
        );
      } else {
        confirmed = units.some(u =>
          safe(() => u.type?.(), '') === p.type &&
          num(() => u.tile?.(), -9999) === p.tile
        );
      }

      if (confirmed) {
        PENDING_ACTIONS.delete(key);
        continue;
      }

      if (now - p.ts >= PENDING_ACTION_TTL_MS) {
        PENDING_ACTIONS.delete(key);
        // Unconfirmed after TTL -> cool down that site/unit so we don't spam dead tiles
        if (p.kind === 'build') {
          NEGATIVE.set(`B:${p.type}:${p.requestTile}`, now + 22000);
          if (p.tile !== p.requestTile) NEGATIVE.set(`B:${p.type}:${p.tile}`, now + 22000);
        } else if (p.kind === 'upgrade') {
          COOLDOWN.set(`CD_U:${p.unitId}`, now + 3500);
        }
      }
    }
  }

  function emitBotIntent(evObj) {
    if (!bus || !connected()) return false;
    isReplayingAction = true;
    try {
      if (typeof origEmit === 'function') origEmit(evObj);
      else bus.emit(evObj);
      lastEmitAt = Date.now();
      return true;
    } catch (_) {
      return false;
    } finally {
      isReplayingAction = false;
    }
  }

  const formatGold = n => {
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K';
    return String(n);
  };

  // ==================== Player Classification Helpers ====================
  const isRealPlayerEntity = other => {
    return !!other && safe(() => other.isPlayer?.(), false) === true && safe(() => other.isAlive?.(), false) === true;
  };

  const isSameTeamPlayer = (other, me) => {
    if (!other || !me) return false;
    if (playerID(other) === playerID(me)) return true;
    if (safe(() => me.isOnSameTeam?.(other), false) || safe(() => other.isOnSameTeam?.(me), false)) return true;
    const myTeam = safe(() => me.team?.(), null);
    if (myTeam !== null && myTeam !== undefined) {
      const otherTeam = safe(() => other.team?.(), null);
      if (otherTeam === myTeam) return true;
    }
    return false;
  };

  const isFriendlyPlayer = (other, me) => {
    if (!other || !me) return false;
    if (isSameTeamPlayer(other, me)) return true;
    if (safe(() => other.isFriendly?.(me), false) || safe(() => me.isFriendly?.(other), false)) return true;
    if (safe(() => me.isAlliedWith?.(other), false) || safe(() => other.isAlliedWith?.(me), false)) return true;
    return false;
  };

  const isTribeOrBot = other => {
    if (!other) return true;
    const pType = String(safe(() => other.type?.(), '')).toUpperCase();
    if (pType === 'BOT' || pType === 'TRIBE') return true;
    if (safe(() => other.isBot?.(), false)) return true;
    return false;
  };

  const isValidDefensePostBorderOwner = (other, me) => {
    if (!isRealPlayerEntity(other) || !me) return false;
    if (isSameTeamPlayer(other, me)) return false;
    if (isTribeOrBot(other)) return false;
    return true;
  };

  const ALL_OWN_TYPES = [...TYPES, 'Defense Post'];
  const ALL_OWN_TYPES_SET = new Set(ALL_OWN_TYPES);
  const ownUnits = me => {
    const units = safe(() => me?.units?.(), []);
    if (!Array.isArray(units)) return [];
    const res = [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u && safe(() => u.isActive?.(), false) && ALL_OWN_TYPES_SET.has(safe(() => u.type?.(), ''))) {
        res.push(u);
      }
    }
    return res;
  };

  const siloReadyShots = u => {
    if (!u) return 0;
    if (!safe(() => u.isActive?.(), false)) return 0;
    if (safe(() => u.type?.(), '') !== 'Missile Silo') return 0;
    if (safe(() => u.isUnderConstruction?.(), false)) return 0;
    if (safe(() => u.isInCooldown?.(), false)) return 0;
    const lvl = Math.max(0, num(() => u.level?.(), 1));
    const qLen = Math.max(0, num(() => u.missileTimerQueue?.()?.length, 0));
    return Math.max(0, lvl - qLen);
  };

  const readyMissilesCount = me => {
    if (!me) return 0;
    const direct = num(() => me.readyMissileCount?.(), NaN);
    if (Number.isFinite(direct) && direct >= 0) return Math.floor(direct);

    const units = safe(() => me.units?.(), []);
    if (!Array.isArray(units)) return 0;
    let total = 0;
    for (let i = 0; i < units.length; i++) {
      total += siloReadyShots(units[i]);
    }
    return total;
  };

  const ownReadySilos = me => {
    const units = safe(() => me?.units?.(), []);
    if (!Array.isArray(units)) return [];
    const res = [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (siloReadyShots(u) > 0) res.push(u);
    }
    return res;
  };

  const connected = () => {
    if (!game || !bus || typeof bus.emit !== 'function')
      return false;

    if (safe(() => game.config?.().isReplay?.(), false))
      return false;

    const me = myPlayer();

    return !!me &&
      safe(() => me.isAlive?.(), false) &&
      safe(() => me.hasSpawned?.(), false) &&
      !safe(() => game.gameOver?.(), false);
  };

  const isOwned = (ref, me) => {
    if (!Number.isInteger(ref)) return false;
    if (safe(() => game.isValidRef?.(ref), true) === false) return false;
    if (safe(() => game.isLand?.(ref), false) !== true) return false;
    if (safe(() => game.isImpassable?.(ref), false) === true) return false;

    const mine = safe(() => me.smallID?.(), null);
    const ownerID = safe(() => game.ownerID?.(ref), undefined);
    if (ownerID !== undefined && mine !== null) return ownerID === mine;

    const owner = safe(() => game.owner?.(ref), null);
    return !!owner && playerID(owner) === playerID(me);
  };

  const isInsideLockedRegion = ref => {
    if (!cfg.regionLockEnabled || !regionCenter) return true;
    if (!Number.isInteger(ref)) return false;
    const x = tileX(ref);
    const y = tileY(ref);
    if (x < 0 || y < 0) return false;
    const r = Math.max(15, Number(cfg.regionRadius) || 80);
    const dx = x - regionCenter.x;
    const dy = y - regionCenter.y;
    return (dx * dx + dy * dy) <= (r * r);
  };

  const isCoast = ref => {
    if (COAST_CACHE.has(ref)) return COAST_CACHE.get(ref);
    if (typeof game?.isShore !== 'function') return false;

    if (safe(() => game.isShore(ref), false)) {
      COAST_CACHE.set(ref, true);
      return true;
    }

    const x = tileX(ref);
    const y = tileY(ref);
    const w = num(() => game.width(), 0);
    const h = num(() => game.height(), 0);

    let result = false;
    for (const [dx, dy] of [
      [4,0], [-4,0], [0,4], [0,-4],
      [8,0], [-8,0], [0,8], [0,-8],
      [14,0], [-14,0], [0,14], [0,-14]
    ]) {
      if (x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h) continue;
      const r = safe(() => game.ref(x + dx, y + dy), null);
      if (r !== null && safe(() => game.isShore(r), false)) {
        result = true;
        break;
      }
    }

    if (COAST_CACHE.size > 25000) COAST_CACHE.clear();
    COAST_CACHE.set(ref, result);
    return result;
  };

  function resetSpecialFeatures() {
    cfg.autoBombStructs = false;
    cfg.autoBombLand = false;
    cfg.autoDefensePost = false;
    cfg.regionLockEnabled = false;
    pickingRegionCenter = false;
    regionCenter = null;

    salvoArmed = false;
    smartStrikeArmed = false;
    coopStrikeArmed = false;
    warshipArmed = false;

    if (cbAutoStruct) cbAutoStruct.checked = false;
    if (cbAutoLand) cbAutoLand.checked = false;
    if (cbAutoDef) cbAutoDef.checked = false;
    if (cbRegionLock) cbRegionLock.checked = false;

    updateButtonsUI();
  }

  function captureRegionTile(tile) {
    if (!pickingRegionCenter || !Number.isInteger(tile)) return false;
    const x = tileX(tile);
    const y = tileY(tile);
    if (x < 0 || y < 0) return false;

    regionCenter = { tile, x, y };
    pickingRegionCenter = false;
    cfg.regionLockEnabled = true;
    if (cbRegionLock) cbRegionLock.checked = true;
    updateButtonsUI();
    refreshPanel(`Region Locked at (${x}, ${y}) · R:${cfg.regionRadius}`);
    return true;
  }

  function hookPlayerActions(me) {
    if (!me || typeof me.actions !== 'function' || hookedPlayer === me) return;
    origPlayerActions = me.actions.bind(me);
    hookedPlayer = me;

    me.actions = function (tile, ...rest) {
      if (pickingRegionCenter && Number.isInteger(tile)) {
        captureRegionTile(tile);
      }
      return origPlayerActions(tile, ...rest);
    };
  }

  // ==================== Deduplicated Async Border, BBox, Coast & Front Detection ====================
  async function getBordersAndFronts(me, nowTick, needFronts = true) {
    const myId = playerID(me);
    const nowMs = Date.now();
    if (
      borderCache.playerId === myId &&
      borderCache.allBorders.length > 0 &&
      (!needFronts || borderCache.hasFronts) &&
      (nowTick - borderCache.tick < 25 || nowMs - borderCache.ts < 2500)
    ) {
      return borderCache;
    }

    // Deduplicate concurrent borderTiles() worker queries (AggroBot pattern)
    if (
      borderInflight &&
      borderInflight.playerId === myId &&
      borderInflight.generation === generation &&
      (!needFronts || borderInflight.needFronts)
    ) {
      return borderInflight.promise;
    }

    const reqGen = generation;
    const reqGame = game;
    const promise = (async () => {
      let rawTiles = [];
      try {
        const res = await withTimeout(me.borderTiles?.(), 900);
        const tiles = res?.borderTiles || res;
        if (tiles && typeof tiles[Symbol.iterator] === 'function') {
          rawTiles = [...tiles];
        }
      } catch (_) {}

      // Discard stale worker responses if match or player changed during await
      if (reqGen !== generation || reqGame !== game || playerID(myPlayer()) !== myId) {
        return borderCache;
      }

      if (!rawTiles.length && borderCache.playerId === myId && borderCache.allBorders.length > 0 && (!needFronts || borderCache.hasFronts)) {
        borderCache.tick = nowTick;
        borderCache.ts = Date.now();
        return borderCache;
      }

      const w = num(() => game.width(), 0);
      const h = num(() => game.height(), 0);

      if (!rawTiles.length && w > 0 && h > 0) {
        const step = Math.max(10, Math.floor(Math.min(w, h) / 36));
        for (let y = 4; y < h - 4; y += step) {
          for (let x = 4; x < w - 4; x += step) {
            const r = safe(() => game.ref(x, y), -1);
            if (r >= 0 && isOwned(r, me)) {
              for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
                const nr = safe(() => game.ref(x + dx, y + dy), -1);
                if (nr >= 0 && !isOwned(nr, me)) {
                  rawTiles.push(r);
                  break;
                }
              }
            }
          }
        }
      }

      const borderSet = new Set(rawTiles);
      const coastalBorders = [];
      const hasIsShore = typeof game?.isShore === 'function';
      let minX = Infinity, maxX = -1, minY = Infinity, maxY = -1;

      const metaStride = Math.max(1, Math.ceil(rawTiles.length / 1600));
      for (let i = 0; i < rawTiles.length; i += metaStride) {
        const bTile = rawTiles[i];
        if (!Number.isInteger(bTile)) continue;
        const bx = tileX(bTile);
        const by = tileY(bTile);
        if (bx >= 0 && by >= 0) {
          if (bx < minX) minX = bx;
          if (bx > maxX) maxX = bx;
          if (by < minY) minY = by;
          if (by > maxY) maxY = by;
        }
        if (hasIsShore && safe(() => game.isShore(bTile), false)) {
          COAST_CACHE.set(bTile, true);
          coastalBorders.push(bTile);
        }
      }

      if (!coastalBorders.length && rawTiles.length > 0 && hasIsShore) {
        const coastStride = Math.max(1, Math.ceil(rawTiles.length / 500));
        for (let i = 0; i < rawTiles.length; i += coastStride) {
          const bTile = rawTiles[i];
          if (Number.isInteger(bTile) && isCoast(bTile)) {
            coastalBorders.push(bTile);
          }
        }
      }

      const bbox = (maxX >= minX && maxY >= minY)
        ? { minX, maxX, minY, maxY }
        : null;

      const enemyFronts = [];
      const defensePostFronts = [];

      if (needFronts) {
        const stride = Math.max(1, Math.ceil(rawTiles.length / 600));
        const scratch = [];
        const hasNeighbors4 = typeof game?.neighbors4 === 'function';

        for (let i = 0; i < rawTiles.length; i += stride) {
          const bTile = rawTiles[i];
          if (!Number.isInteger(bTile)) continue;

          const bx = tileX(bTile);
          const by = tileY(bTile);
          if (bx < 0 || by < 0) continue;

          let touchesHostileEnemy = false;
          let touchesDefenseTarget = false;

          if (hasNeighbors4) {
            scratch.length = 0;
            const nCount = num(() => game.neighbors4(bTile, scratch), 0);
            for (let j = 0; j < nCount; j++) {
              const nRef = scratch[j];
              const nOwner = safe(() => game.owner?.(nRef), null);
              if (!isRealPlayerEntity(nOwner)) continue;

              if (isValidDefensePostBorderOwner(nOwner, me)) {
                touchesDefenseTarget = true;
              }
              if (!isFriendlyPlayer(nOwner, me) && !isTribeOrBot(nOwner)) {
                touchesHostileEnemy = true;
              }
            }
          }

          if (!touchesDefenseTarget && !touchesHostileEnemy) {
            for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
              if (bx + dx < 0 || by + dy < 0 || bx + dx >= w || by + dy >= h) continue;
              const nRef = safe(() => game.ref(bx + dx, by + dy), -1);
              if (nRef < 0) continue;
              const nOwner = safe(() => game.owner?.(nRef), null);
              if (!isRealPlayerEntity(nOwner)) continue;

              if (isValidDefensePostBorderOwner(nOwner, me)) {
                touchesDefenseTarget = true;
              }
              if (!isFriendlyPlayer(nOwner, me) && !isTribeOrBot(nOwner)) {
                touchesHostileEnemy = true;
              }
              if (touchesDefenseTarget || touchesHostileEnemy) break;
            }
          }

          if (touchesDefenseTarget || touchesHostileEnemy) {
            const pt = { tile: bTile, x: bx, y: by };
            if (touchesDefenseTarget) defensePostFronts.push(pt);
            if (touchesHostileEnemy) enemyFronts.push(pt);
          }
        }
      }

      let enemyFrontsSample = enemyFronts;
      if (enemyFronts.length > 80) {
        enemyFrontsSample = [];
        const fStep = enemyFronts.length / 80;
        for (let i = 0; i < 80; i++) {
          enemyFrontsSample.push(enemyFronts[Math.floor(i * fStep)]);
        }
      }

      borderCache = {
        tick: nowTick,
        ts: Date.now(),
        playerId: myId,
        hasFronts: needFronts,
        allBorders: rawTiles,
        borderSet,
        coastalBorders,
        bbox,
        enemyFronts,
        enemyFrontsSample,
        defensePostFronts
      };
      return borderCache;
    })();

    borderInflight = { playerId: myId, generation: reqGen, needFronts, promise };
    try {
      return await promise;
    } finally {
      if (borderInflight?.promise === promise) borderInflight = null;
    }
  }

  function minFrontDistanceSqXY(x, y, fronts) {
    if (!fronts || !fronts.length || x < 0 || y < 0) return Infinity;
    let minD2 = Infinity;
    for (let i = 0; i < fronts.length; i++) {
      const f = fronts[i];
      const dx = x - f.x;
      const dy = y - f.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minD2) minD2 = d2;
    }
    return minD2;
  }

  function minFrontDistanceSq(tile, fronts) {
    if (!fronts || !fronts.length) return Infinity;
    return minFrontDistanceSqXY(tileX(tile), tileY(tile), fronts);
  }

  function getNukeUnitCost(unitType) {
    if (/mirv/i.test(unitType)) return MIRV_FALLBACK_COST;
    if (/hydrogen/i.test(unitType)) return HYDROGEN_BOMB_COST;
    return ATOM_BOMB_COST;
  }

  function isNukeOrMissileEvent(ev) {
    if (!ev || typeof ev !== 'object') return false;
    const unitType = String(ev.unit || ev.unitType || ev.type || '');
    if (/atom|hydrogen|nuke|mirv|missile|bomb/i.test(unitType)) return true;
    const ctorName = String(ev.constructor?.name || '');
    return /nuke|missile|bomb/i.test(ctorName);
  }

  function isWarshipBuildEvent(ev) {
    if (!ev || typeof ev !== 'object') return false;
    const unitType = String(ev.unit || ev.unitType || ev.type || '');
    return /^warship$/i.test(unitType);
  }

  function resolveArcBoolean(arcMode, index = 0) {
    if (arcMode === 'up') return true;
    if (arcMode === 'down') return false;
    if (arcMode === 'mix') return (index % 2) === 0;
    return undefined;
  }

  function applyArcToEventObject(evObj, dirBool) {
    if (!evObj || typeof evObj !== 'object' || dirBool === undefined) return evObj;
    try {
      for (const k of Object.keys(evObj)) {
        if (/direction|up|arc/i.test(k) && (typeof evObj[k] === 'boolean' || evObj[k] === undefined)) {
          evObj[k] = dirBool;
        }
      }
      if ('rocketDirectionUp' in evObj || Object.keys(evObj).length <= 4) {
        evObj.rocketDirectionUp = dirBool;
      }
    } catch (_) {}
    return evObj;
  }

  function detectNativeBatchMode(templateEv) {
    const rawCtor = templateEv?.constructor;
    const Ctor = (typeof rawCtor === 'function' && rawCtor !== Object)
      ? rawCtor
      : (CapturedNukeEvent || BuildEvent);
    if (typeof Ctor !== 'function' || Ctor === Object) return 0;
    if (cachedNativeBatchMode !== null && cachedBatchCtor === Ctor) return cachedNativeBatchMode;
    try {
      const test4 = new Ctor('Atom Bomb', 4812, undefined, 37);
      if (Object.values(test4 || {}).includes(37)) {
        cachedBatchCtor = Ctor;
        cachedNativeBatchMode = 4;
        return 4;
      }
      const test3 = new Ctor('Atom Bomb', 4812, 37);
      if (Object.values(test3 || {}).includes(37)) {
        cachedBatchCtor = Ctor;
        cachedNativeBatchMode = 3;
        return 3;
      }
      cachedBatchCtor = Ctor;
      cachedNativeBatchMode = 0;
      return 0;
    } catch (_) {
      return 0;
    }
  }

  function createNukeEvent(templateEv, count, dirBool, overrideUnitType = null) {
    try {
      const Ctor = (templateEv && typeof templateEv.constructor === 'function' && templateEv.constructor !== Object)
        ? templateEv.constructor
        : (CapturedNukeEvent || BuildEvent);
      const unit = overrideUnitType || (templateEv.unit ?? templateEv.unitType);
      const tile = templateEv.tile;
      const safeCount = Math.max(1, Math.floor(Number(count) || 1));

      if (typeof Ctor === 'function' && unit !== undefined && Number.isInteger(tile)) {
        const batchMode = detectNativeBatchMode({ constructor: Ctor });
        let ev;
        if (batchMode === 3) {
          ev = new Ctor(unit, tile, safeCount);
        } else if (batchMode === 4) {
          ev = new Ctor(unit, tile, dirBool, safeCount);
        } else if (dirBool !== undefined) {
          ev = new Ctor(unit, tile, dirBool);
        } else {
          ev = new Ctor(unit, tile);
        }
        return applyArcToEventObject(ev, dirBool);
      }
      const cloned = Object.assign(Object.create(Object.getPrototypeOf(templateEv)), templateEv);
      if (overrideUnitType) {
        if ('unit' in cloned) cloned.unit = overrideUnitType;
        if ('unitType' in cloned) cloned.unitType = overrideUnitType;
      }
      return applyArcToEventObject(cloned, dirBool);
    } catch (_) {
      return templateEv;
    }
  }

  const isNukeStrikeRunning = () =>
    strikeLock ||
    activeSalvoTimer !== null ||
    activeSeadTimeout !== null ||
    activeSeadVerifyTimeout !== null ||
    activeCoopWaitTimer !== null ||
    activeCoopDelayTimeout !== null ||
    activeCoopHTimeout !== null ||
    activeCoopStrike !== null;

  // Separate nuke stream termination from warship stream so finishing a salvo never aborts fleet spawning
  function finishNukeStream(msg = null, broadcastCoopCancel = false) {
    if (broadcastCoopCancel && activeCoopStrike && coopState === 'online') {
      coopPublish({
        t: 'COOP_CANCEL',
        pid: myCoopPeerId,
        strikeId: activeCoopStrike.strikeId,
        ts: Date.now()
      }, true);
    }
    if (activeSalvoTimer) { clearInterval(activeSalvoTimer); activeSalvoTimer = null; }
    if (activeSeadTimeout) { clearTimeout(activeSeadTimeout); activeSeadTimeout = null; }
    if (activeSeadVerifyTimeout) { clearTimeout(activeSeadVerifyTimeout); activeSeadVerifyTimeout = null; }
    if (activeCoopWaitTimer) { clearInterval(activeCoopWaitTimer); activeCoopWaitTimer = null; }
    if (activeCoopDelayTimeout) { clearTimeout(activeCoopDelayTimeout); activeCoopDelayTimeout = null; }
    if (activeCoopHTimeout) { clearTimeout(activeCoopHTimeout); activeCoopHTimeout = null; }
    activeCoopStrike = null;
    strikeLock = false;
    salvoRemaining = 0;
    salvoArmed = false;
    smartStrikeArmed = false;
    coopStrikeArmed = false;
    isReplayingAction = false;
    updateButtonsUI();
    if (msg) refreshPanel(msg);
  }

  function finishWarshipStream(msg = null) {
    if (activeWarshipTimer) {
      clearInterval(activeWarshipTimer);
      activeWarshipTimer = null;
    }
    warshipRemaining = 0;
    warshipArmed = false;
    updateButtonsUI();
    if (msg) refreshPanel(msg);
  }

  function cancelAllActiveStreams(msg = 'Stopped.', broadcastCoopCancel = false) {
    finishNukeStream(null, broadcastCoopCancel);
    finishWarshipStream(null);
    pickingRegionCenter = false;
    updateButtonsUI();
    refreshPanel(msg);
  }

  function ownWarshipIds(me) {
    const ids = new Set();
    const all = safe(() => game?.units?.(), []);
    const myId = playerID(me);
    if (!Array.isArray(all)) return ids;
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (!u || !safe(() => u.isActive?.(), false)) continue;
      if (safe(() => u.type?.(), '') !== 'Warship') continue;
      if (playerID(safe(() => u.owner?.(), null)) !== myId) continue;
      const id = safe(() => u.id?.(), null);
      if (id !== null) ids.add(String(id));
    }
    return ids;
  }

  function executeWarshipBatch(ev, restArgs) {
    finishWarshipStream(null);

    const targetTile = ev.tile;
    const totalWanted = Math.max(1, Math.floor(Number(cfg.warshipCount) || 10));
    const extraNeeded = totalWanted - 1;

    warshipArmed = false;

    if (extraNeeded <= 0 || !Number.isInteger(targetTile)) {
      updateButtonsUI();
      refreshPanel('Fleet: Built 1 Warship.');
      return;
    }

    const me = myPlayer();
    const beforeIds = me ? ownWarshipIds(me) : new Set();
    let sentExtra = 0;
    let consecutiveCheckFails = 0;
    let shipBusy = false;

    warshipRemaining = extraNeeded;
    updateButtonsUI();
    refreshPanel(`Spawning ${totalWanted} Warships (1 by 1 · ${warshipRemaining} left)...`);

    const Ctor = ev.constructor || BuildEvent;

    activeWarshipTimer = setInterval(async () => {
      if (shipBusy) return;
      if (!connected() || warshipRemaining <= 0) {
        const curMe = myPlayer();
        const spawnedNow = curMe ? [...ownWarshipIds(curMe)].filter(id => !beforeIds.has(id)).length : sentExtra + 1;
        finishWarshipStream(`Fleet Complete: ${Math.max(1, spawnedNow)} Warships confirmed.`);
        return;
      }

      const curMe = myPlayer();
      if (!curMe) {
        finishWarshipStream('Fleet stopped: Player unavailable.');
        return;
      }

      shipBusy = true;
      try {
        // Verify legality & dynamic scaling cost with worker before emitting
        const legal = await botActionsQuery(curMe, targetTile, ['Warship']);
        const shipOpt = legal?.buildableUnits?.find(u => u.type === 'Warship');

        if (!shipOpt || !Number.isInteger(shipOpt.canBuild)) {
          consecutiveCheckFails++;
          if (consecutiveCheckFails >= 3) {
            finishWarshipStream(`Fleet stopped: No legal Port/water for Warship (${sentExtra + 1} sent).`);
            return;
          }
          return;
        }
        consecutiveCheckFails = 0;

        const rawCost = Number(shipOpt.cost);
        const shipCost = Number.isFinite(rawCost) && rawCost > 0 ? rawCost : 250_000;

        if (!canAffordGold(curMe, shipCost)) {
          finishWarshipStream(`Fleet stopped: Gold reached reserve limit (${sentExtra + 1} sent).`);
          return;
        }

        isReplayingAction = true;
        try {
          const shipEv = typeof Ctor === 'function'
            ? new Ctor('Warship', targetTile)
            : Object.assign(Object.create(Object.getPrototypeOf(ev)), ev);
          origEmit(shipEv, ...restArgs);
          commitGoldSpend(curMe, shipCost, 'Warship');
          actionCount++;
          sentExtra++;
          warshipRemaining--;
        } finally {
          isReplayingAction = false;
        }

        if (warshipRemaining <= 0) {
          finishWarshipStream(`Fleet Complete: ${totalWanted} Warships requested.`);
        } else {
          updateButtonsUI();
          refreshPanel(`Spawning Fleet... (${warshipRemaining} left)`);
        }
      } finally {
        shipBusy = false;
      }
    }, WARSHIP_SPAWN_DELAY_MS);
  }

  // ==================== Bezier Trajectory & Enemy SAM Analysis ====================
  function nukeBezierPointsXY(ax, ay, bx, by, up = true) {
    const dx = bx - ax, dy = by - ay;
    const height = Math.max(Math.hypot(dx, dy) / 3, 50);
    const bound = num(() => game.height(), Math.max(ay, by) + height + 1) - 1;
    const clampY = y => Math.min(bound, Math.max(0, y));
    const sign = up ? -1 : 1;
    return [
      { x: ax, y: ay },
      { x: ax + dx / 4, y: clampY(ay + dy / 4 + sign * height) },
      { x: ax + (dx * 3) / 4, y: clampY(ay + (dy * 3) / 4 + sign * height) },
      { x: bx, y: by }
    ];
  }

  function nukeBezierPoints(spawnTile, targetTile, up = true) {
    return nukeBezierPointsXY(tileX(spawnTile), tileY(spawnTile), tileX(targetTile), tileY(targetTile), up);
  }

  function nukeBezierPoint(pts, t) {
    const q = 1 - t;
    return {
      x: q * q * q * pts[0].x + 3 * q * q * t * pts[1].x + 3 * q * t * t * pts[2].x + t * t * t * pts[3].x,
      y: q * q * q * pts[0].y + 3 * q * q * t * pts[1].y + 3 * q * t * t * pts[2].y + t * t * t * pts[3].y
    };
  }

  function getEnemySAMsList(me, forSmartStrike = false) {
    const allUnits = safe(() => game.units?.(), []);
    const sams = [];
    if (!Array.isArray(allUnits)) return sams;

    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      if (!u || !safe(() => u.isActive?.(), false)) continue;
      if (safe(() => u.type?.(), '') !== 'SAM Launcher') continue;
      if (safe(() => u.isUnderConstruction?.(), false)) continue;

      const owner = safe(() => u.owner?.(), null);
      if (!owner || isFriendlyPlayer(owner, me)) continue;

      const tile = safe(() => u.tile?.(), null);
      if (!Number.isInteger(tile)) continue;

      const x = tileX(tile);
      const y = tileY(tile);
      if (x < 0 || y < 0) continue;

      const lvl = Math.max(1, num(() => u.level?.(), 1));
      const inCooldown = safe(() => u.isInCooldown?.(), false);
      const qLen = Math.max(0, num(() => u.missileTimerQueue?.()?.length, 0));
      // For Smart Strike, assume full SAM capacity since reloading SAMs can recover mid-flight
      const interceptCap = forSmartStrike ? lvl : (inCooldown ? 0 : Math.max(1, lvl - qLen));
      const baseR = num(() => game.config?.().samRange?.(lvl), 0) || num(() => game.config?.().samRange?.(), 70);
      const r = baseR + (forSmartStrike ? 8 : 5);

      sams.push({ u, tile, x, y, lvl, interceptCap, range: r, rangeSq: r * r });
    }
    return sams;
  }

  // ID-tracked missile observation within 15-tile radius (AggroBot inspectNukeLaunch pattern)
  function collectInFlightAtomIds(me, targetTile, friendlyAll = false) {
    const ids = new Set();
    const allUnits = safe(() => game?.units?.(), []);
    if (!Array.isArray(allUnits) || !Number.isInteger(targetTile)) return ids;
    const myId = playerID(me);
    const tx = tileX(targetTile);
    const ty = tileY(targetTile);
    if (tx < 0 || ty < 0) return ids;

    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      if (!u || !safe(() => u.isActive?.(), false)) continue;
      if (safe(() => u.type?.(), '') !== 'Atom Bomb') continue;
      const owner = safe(() => u.owner?.(), null);
      if (!owner) continue;
      if (friendlyAll ? !isFriendlyPlayer(owner, me) : playerID(owner) !== myId) continue;

      const uTarget = safe(() => u.targetTile?.(), null);
      if (!Number.isInteger(uTarget)) continue;
      if (uTarget !== targetTile) {
        const dx = tileX(uTarget) - tx;
        const dy = tileY(uTarget) - ty;
        if (dx * dx + dy * dy > 15 * 15) continue;
      }
      const id = safe(() => u.id?.(), null);
      ids.add(id !== null ? String(id) : `idx:${i}:${uTarget}`);
    }
    return ids;
  }

  function isArcSafeFromSAMs(spawnTile, targetTile, enemySAMs, up) {
    if (!Number.isInteger(spawnTile) || !Number.isInteger(targetTile)) return true;
    const pts = nukeBezierPoints(spawnTile, targetTile, up);
    const dist = Math.hypot(tileX(targetTile) - tileX(spawnTile), tileY(targetTile) - tileY(spawnTile));
    const samples = Math.min(120, Math.max(24, Math.ceil(dist / 8)));

    for (const sam of enemySAMs) {
      for (let i = 0; i <= samples; i++) {
        const p = nukeBezierPoint(pts, i / samples);
        const dx = p.x - sam.x;
        const dy = p.y - sam.y;
        if (dx * dx + dy * dy <= sam.rangeSq) return false;
      }
    }
    return true;
  }

  /**
   * Iterative Closest-Silo Fixed-Point SAM Calculator:
   * OpenFront always launches missiles from the closest ready silos to the target first.
   */
  function computeOptimalSAMCoverage(tx, ty, enemySAMs, sortedSiloEntries, extraAtoms, upBool) {
    const baseMatched = new Map();
    for (let i = 0; i < enemySAMs.length; i++) {
      const sam = enemySAMs[i];
      const dx = tx - sam.x, dy = ty - sam.y;
      if (dx * dx + dy * dy <= sam.rangeSq) {
        baseMatched.set(sam, sam.interceptCap);
      }
    }

    let baseShots = 0;
    for (const cap of baseMatched.values()) baseShots += cap;

    if (!sortedSiloEntries.length) {
      return { samCount: baseMatched.size, atomNeeded: baseShots };
    }

    let requiredMissiles = baseShots + extraAtoms + 1;
    let matched = new Map(baseMatched);
    let totalShots = baseShots;

    for (let iter = 0; iter < 6; iter++) {
      const activeLaunchCells = [];
      const seenGrid = new Set();
      let accShots = 0;

      for (let i = 0; i < sortedSiloEntries.length; i++) {
        const s = sortedSiloEntries[i];
        const cellKey = `${Math.floor(s.x / 16)},${Math.floor(s.y / 16)}`;
        if (!seenGrid.has(cellKey)) {
          seenGrid.add(cellKey);
          activeLaunchCells.push(s);
        }
        accShots += Math.max(1, s.shots || 1);
        if (accShots >= requiredMissiles) break;
      }

      const nextMatched = new Map(baseMatched);
      for (let c = 0; c < activeLaunchCells.length; c++) {
        const s = activeLaunchCells[c];
        const pts = nukeBezierPointsXY(s.x, s.y, tx, ty, upBool);
        const dist = Math.hypot(tx - s.x, ty - s.y);
        const samples = Math.min(100, Math.max(24, Math.ceil(dist / 8)));
        for (let j = 0; j < enemySAMs.length; j++) {
          const sam = enemySAMs[j];
          if (nextMatched.has(sam)) continue;
          for (let k = 0; k <= samples; k++) {
            const p = nukeBezierPoint(pts, k / samples);
            const dx = p.x - sam.x, dy = p.y - sam.y;
            if (dx * dx + dy * dy <= sam.rangeSq) {
              nextMatched.set(sam, sam.interceptCap);
              break;
            }
          }
        }
      }

      let nextTotalShots = 0;
      for (const cap of nextMatched.values()) nextTotalShots += cap;

      matched = nextMatched;
      totalShots = nextTotalShots;

      const nextRequired = nextTotalShots + extraAtoms + 1;
      if (nextRequired <= requiredMissiles) break;
      requiredMissiles = nextRequired;
    }

    return { samCount: matched.size, atomNeeded: totalShots };
  }

  // ==================== Smart SEAD + Iterative Closest-Silo Scan + ID-Tracked Tick-Stabilized Confirmation ====================
  function executeSmartSEADStrike(ev, restArgs) {
    const me = myPlayer();
    if (!me || !connected()) return;

    const targetTile = ev.tile;
    if (!Number.isInteger(targetTile) || safe(() => game.isValidRef?.(targetTile), true) === false) {
      refreshPanel('Smart Strike Error: Invalid target tile.');
      return;
    }

    if (safe(() => game.config?.().isUnitDisabled?.('Hydrogen Bomb'), false)) {
      smartStrikeArmed = false;
      updateButtonsUI();
      refreshPanel('Smart Strike Aborted: Hydrogen Bomb is disabled in this match.');
      return;
    }

    finishNukeStream(null, false);

    const tx = tileX(targetTile);
    const ty = tileY(targetTile);
    const enemySAMs = getEnemySAMsList(me, true);
    const silos = ownReadySilos(me);

    const siloInfos = [];
    for (let i = 0; i < silos.length; i++) {
      const s = silos[i];
      const st = safe(() => s.tile?.(), null);
      if (!Number.isInteger(st)) continue;
      const sx = tileX(st);
      const sy = tileY(st);
      if (sx < 0 || sy < 0) continue;
      const shots = siloReadyShots(s);
      if (shots <= 0) continue;
      siloInfos.push({ tile: st, x: sx, y: sy, shots, dist: Math.hypot(tx - sx, ty - sy) });
    }
    siloInfos.sort((a, b) => a.dist - b.dist);

    const extraAtoms = Math.max(0, Math.floor(Number(cfg.smartExtraNukes) || 0));

    let chosenArc = resolveArcBoolean(cfg.salvoArc, 0);
    let calc;
    if (chosenArc !== undefined) {
      calc = computeOptimalSAMCoverage(tx, ty, enemySAMs, siloInfos, extraAtoms, chosenArc);
    } else {
      const upCalc = computeOptimalSAMCoverage(tx, ty, enemySAMs, siloInfos, extraAtoms, true);
      const downCalc = computeOptimalSAMCoverage(tx, ty, enemySAMs, siloInfos, extraAtoms, false);
      if (upCalc.atomNeeded <= downCalc.atomNeeded) {
        chosenArc = true;
        calc = upCalc;
      } else {
        chosenArc = false;
        calc = downCalc;
      }
    }

    const atomNeeded = calc.atomNeeded + extraAtoms;
    if (atomNeeded > 0 && safe(() => game.config?.().isUnitDisabled?.('Atom Bomb'), false)) {
      smartStrikeArmed = false;
      updateButtonsUI();
      refreshPanel('Smart Strike Aborted: Atom Bomb is disabled in this match.');
      return;
    }

    const samCount = calc.samCount;
    const totalMissilesNeeded = atomNeeded + 1;
    const totalGoldNeeded = (atomNeeded * ATOM_BOMB_COST) + HYDROGEN_BOMB_COST;

    const readyMissiles = readyMissilesCount(me);
    const availableGold = effectiveAvailableGold(me);

    smartStrikeArmed = false;
    updateButtonsUI();

    if (readyMissiles < totalMissilesNeeded) {
      refreshPanel(`Aborted: Need ${totalMissilesNeeded} missiles (${calc.atomNeeded}+${extraAtoms} Atom + 1 H), only ${readyMissiles} ready!`);
      return;
    }

    if (!isInfiniteGold() && availableGold < totalGoldNeeded) {
      refreshPanel(`Aborted: Need ${formatGold(totalGoldNeeded)} gold (${atomNeeded} Atom + 1 H), have ${formatGold(availableGold)}!`);
      return;
    }

    const batchMode = detectNativeBatchMode(ev);
    const baseDelay = Math.max(200, Number(cfg.seadDelayMs) || 1500);
    const strikeStartMs = Date.now();
    const startReadyMissiles = readyMissiles;
    const beforeAtomIds = collectInFlightAtomIds(me, targetTile, false);
    const seenNewAtomIds = new Set();

    // Pause Auto-Builder & Auto-Bomber while firing so gold & silos are preserved
    strikeLock = true;
    updateButtonsUI();

    let peakConfirmed = 0;
    const getConfirmedFired = () => {
      const curMe = myPlayer();
      if (!curMe) return peakConfirmed;
      const byReady = Math.max(0, startReadyMissiles - readyMissilesCount(curMe));
      const liveIds = collectInFlightAtomIds(curMe, targetTile, false);
      for (const id of liveIds) {
        if (!beforeAtomIds.has(id)) seenNewAtomIds.add(id);
      }
      peakConfirmed = Math.max(peakConfirmed, byReady, seenNewAtomIds.size);
      return peakConfirmed;
    };

    const scheduleHBombAfterSEAD = confirmedCount => {
      const sendElapsedMs = Date.now() - strikeStartMs;
      const totalDelayMs = atomNeeded > 0
        ? Math.max(250, baseDelay - Math.floor(sendElapsedMs * 0.45))
        : 0;

      if (totalDelayMs > 0) {
        refreshPanel(`SEAD: ${confirmedCount}/${atomNeeded} Atom (${samCount} SAMs) · H-Bomb in ${(totalDelayMs / 1000).toFixed(1)}s...`);
      }
      if (activeSeadTimeout) clearTimeout(activeSeadTimeout);
      activeSeadTimeout = setTimeout(() => {
        activeSeadTimeout = null;
        if (!connected()) {
          finishNukeStream(null, false);
          return;
        }
        const curMe = myPlayer();
        if (!curMe || readyMissilesCount(curMe) < 1 || (!isInfiniteGold() && gold(curMe) < HYDROGEN_BOMB_COST)) {
          finishNukeStream('H-Bomb skipped: No ready silo or <5M gold left.', false);
          return;
        }
        isReplayingAction = true;
        try {
          origEmit(createNukeEvent(ev, 1, chosenArc, 'Hydrogen Bomb'), ...restArgs);
          commitGoldSpend(curMe, HYDROGEN_BOMB_COST, 'Hydrogen Bomb');
          actionCount += confirmedCount + 1;
          finishNukeStream(`Smart Strike Complete: ${confirmedCount} Atom + 1 H-Bomb launched.`, false);
        } finally {
          isReplayingAction = false;
        }
      }, totalDelayMs);
      updateButtonsUI();
    };

    if (atomNeeded === 0) {
      scheduleHBombAfterSEAD(0);
      return;
    }

    const fireWave = (countToSend, maxChunkSize, intervalMs, onWaveComplete) => {
      const chunks = [];
      let rem = countToSend;
      while (rem > 0) {
        const c = Math.min(maxChunkSize, rem);
        chunks.push(c);
        rem -= c;
      }

      let cIdx = 0;
      let sentSoFar = 0;

      const step = () => {
        if (!connected() || cIdx >= chunks.length) {
          if (activeSalvoTimer) {
            clearInterval(activeSalvoTimer);
            activeSalvoTimer = null;
          }
          onWaveComplete();
          return;
        }

        const c = chunks[cIdx++];
        const curMe = myPlayer();
        isReplayingAction = true;
        try {
          if (batchMode > 0) {
            origEmit(createNukeEvent(ev, c, chosenArc, 'Atom Bomb'), ...restArgs);
          } else {
            for (let i = 0; i < c; i++) {
              origEmit(createNukeEvent(ev, 1, chosenArc, 'Atom Bomb'), ...restArgs);
            }
          }
          if (curMe) commitGoldSpend(curMe, c * ATOM_BOMB_COST, 'Atom Bomb');
          sentSoFar += c;
        } finally {
          isReplayingAction = false;
        }

        refreshPanel(`SEAD Firing: ${sentSoFar}/${countToSend} Atom (${samCount} SAMs)...`);

        if (cIdx >= chunks.length) {
          if (activeSalvoTimer) {
            clearInterval(activeSalvoTimer);
            activeSalvoTimer = null;
          }
          onWaveComplete();
        }
      };

      step();
      if (cIdx < chunks.length) {
        activeSalvoTimer = setInterval(step, intervalMs);
      }
    };

    let recoveryDone = false;

    const waitAndVerifyWave = () => {
      const waveEndMs = Date.now();
      const waveEndTick = tick();
      let lastConfirmed = -1;
      let stableChecks = 0;

      const poll = () => {
        activeSeadVerifyTimeout = null;
        if (!connected()) {
          finishNukeStream(null, false);
          return;
        }

        const elapsed = Date.now() - waveEndMs;
        const tickAdv = tick() - waveEndTick;
        const confirmed = getConfirmedFired();

        if (confirmed >= atomNeeded) {
          scheduleHBombAfterSEAD(confirmed);
          return;
        }

        if (confirmed === lastConfirmed) {
          stableChecks++;
        } else {
          lastConfirmed = confirmed;
          stableChecks = 0;
        }

        const settled = (elapsed >= 1100 && tickAdv >= 6 && stableChecks >= 2) || elapsed >= 2200;
        if (!settled) {
          activeSeadVerifyTimeout = setTimeout(poll, 220);
          return;
        }

        const curMe = myPlayer();
        const shortfall = atomNeeded - confirmed;

        if (!recoveryDone && confirmed > 0 && shortfall >= 5) {
          const curReady = readyMissilesCount(curMe);
          const curAvailGold = isInfiniteGold()
            ? Number.MAX_SAFE_INTEGER
            : Math.max(0, gold(curMe) - cfg.reserveGold - HYDROGEN_BOMB_COST);
          const maxRecoverable = Math.min(
            shortfall,
            Math.max(0, curReady - 1),
            Math.floor(curAvailGold / ATOM_BOMB_COST)
          );

          if (maxRecoverable >= 5) {
            recoveryDone = true;
            refreshPanel(`SEAD Recovery: Refilling ${maxRecoverable} dropped Atom...`);
            const recoveryChunk = batchMode > 0 ? 25 : 4;
            fireWave(maxRecoverable, recoveryChunk, 140, waitAndVerifyWave);
            return;
          }
        }

        if (calc.atomNeeded > 0 && confirmed < Math.floor(calc.atomNeeded * 0.85)) {
          finishNukeStream(`Server cap/drop: only ${confirmed}/${atomNeeded} Atom confirmed (5M H-Bomb saved).`, false);
          return;
        }

        scheduleHBombAfterSEAD(confirmed);
      };

      activeSeadVerifyTimeout = setTimeout(poll, 450);
    };

    const primaryMaxChunk = batchMode > 0 ? 50 : 4;
    const estChunks = Math.ceil(atomNeeded / primaryMaxChunk);
    const primaryIntervalMs = estChunks > 4 ? 115 : 85;
    fireWave(atomNeeded, primaryMaxChunk, primaryIntervalMs, waitAndVerifyWave);
  }

  function executeNativeSalvo(ev, restArgs) {
    if (activeSalvoTimer) {
      clearInterval(activeSalvoTimer);
      activeSalvoTimer = null;
    }

    const unitType = String(ev.unit || ev.unitType || 'Atom Bomb');
    const unitCost = getNukeUnitCost(unitType);
    const me = myPlayer();
    const curGold = isInfiniteGold() ? Number.MAX_SAFE_INTEGER : (me ? gold(me) : Number.MAX_SAFE_INTEGER);

    let initialFired = 1;
    for (const [k, v] of Object.entries(ev)) {
      if (k !== 'tile' && typeof v === 'number' && v >= 1 && v <= 50) {
        initialFired = v;
      }
    }

    const maxByGold = isInfiniteGold()
      ? Number.MAX_SAFE_INTEGER
      : Math.max(0, Math.floor((curGold - cfg.reserveGold - unitCost * initialFired) / unitCost));
    const maxBySilos = me ? Math.max(0, readyMissilesCount(me) - initialFired) : Number.MAX_SAFE_INTEGER;
    const wantedExtra = Math.max(0, cfg.salvoCount - initialFired);
    const totalExtra = Math.min(wantedExtra, maxByGold, maxBySilos);

    if (totalExtra <= 0) {
      salvoArmed = false;
      updateButtonsUI();
      refreshPanel(`Fired ${initialFired} (Insufficient gold/silos for more).`);
      return;
    }

    const batchMode = detectNativeBatchMode(ev);
    salvoArmed = false;
    strikeLock = true;

    if (batchMode > 0) {
      const chunks = [];
      let rem = totalExtra;
      while (rem > 0) {
        const c = Math.min(50, rem);
        chunks.push(c);
        rem -= c;
      }

      salvoRemaining = totalExtra;
      updateButtonsUI();

      let idx = 0;
      const fireNextChunk = () => {
        if (idx >= chunks.length || !connected()) {
          finishNukeStream(`Fired ${initialFired + totalExtra} nukes (${cfg.salvoArc.toUpperCase()}).`, false);
          return;
        }
        const chunkIndex = idx;
        const c = chunks[idx++];
        const dirBool = resolveArcBoolean(cfg.salvoArc, chunkIndex + 1);
        const curMe = myPlayer();
        isReplayingAction = true;
        try {
          origEmit(createNukeEvent(ev, c, dirBool), ...restArgs);
          if (curMe) commitGoldSpend(curMe, c * unitCost, unitType);
          salvoRemaining = Math.max(0, salvoRemaining - c);
          updateButtonsUI();
        } finally {
          isReplayingAction = false;
        }
        if (idx >= chunks.length) {
          finishNukeStream(`Fired ${initialFired + totalExtra} nukes (${cfg.salvoArc.toUpperCase()}).`, false);
        }
      };

      const intervalMs = chunks.length > 6 ? 105 : 60;
      fireNextChunk();
      if (idx < chunks.length) {
        activeSalvoTimer = setInterval(fireNextChunk, intervalMs);
      }
    } else {
      salvoRemaining = totalExtra;
      updateButtonsUI();
      refreshPanel(`Firing salvo (${salvoRemaining} left)...`);

      let shotIdx = 1;
      activeSalvoTimer = setInterval(() => {
        if (!connected() || salvoRemaining <= 0) {
          finishNukeStream(`Fired ${initialFired + totalExtra} nukes.`, false);
          return;
        }

        const batch = Math.min(4, salvoRemaining);
        const curMe = myPlayer();
        isReplayingAction = true;
        try {
          for (let i = 0; i < batch; i++) {
            const dirBool = resolveArcBoolean(cfg.salvoArc, shotIdx++);
            origEmit(createNukeEvent(ev, 1, dirBool), ...restArgs);
          }
          if (curMe) commitGoldSpend(curMe, batch * unitCost, unitType);
          salvoRemaining -= batch;
        } finally {
          isReplayingAction = false;
        }

        if (salvoRemaining <= 0) {
          finishNukeStream(`Fired ${initialFired + totalExtra} nukes.`, false);
        } else {
          updateButtonsUI();
          refreshPanel(`Salvo in progress... (${salvoRemaining} left)`);
        }
      }, 95);
    }
  }

  // ==================== Co-op Smart Nuke Room Sync & Coordinated Strike Engine ====================
  function getCoopTopic(roomCode) {
    const clean = String(roomCode || '').trim().toLowerCase();
    if (!clean) return '';
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < clean.length; i++) {
      const c = clean.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (c + i * 31);
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    const slug = clean.replace(/[^a-z0-9]/g, '').slice(0, 8) || 'rm';
    return `of_coop5_${slug}_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
  }

  function getMapSignature() {
    const w = num(() => game?.width?.(), 0);
    const h = num(() => game?.height?.(), 0);
    return `${w}x${h}`;
  }

  function getSampledSiloCoords(me, maxPts = 40) {
    const silos = ownReadySilos(me);
    const cellMap = new Map();
    for (let i = 0; i < silos.length; i++) {
      const s = silos[i];
      const st = safe(() => s.tile?.(), null);
      if (!Number.isInteger(st)) continue;
      const sx = tileX(st);
      const sy = tileY(st);
      if (sx < 0 || sy < 0) continue;
      const shots = siloReadyShots(s);
      if (shots <= 0) continue;
      const key = `${Math.floor(sx / 16)},${Math.floor(sy / 16)}`;
      const existing = cellMap.get(key);
      if (existing) {
        existing[2] += shots;
      } else if (cellMap.size < maxPts) {
        cellMap.set(key, [sx, sy, shots]);
      }
    }
    return [...cellMap.values()];
  }

  function coopPublish(payload, critical = false, attempt = 0) {
    const topic = getCoopTopic(cfg.coopRoom);
    if (!topic || !cfg.coopEnabled) return;
    try {
      fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: JSON.stringify(payload)
      })
        .then(res => {
          if (!res.ok && critical && attempt < 3) {
            const backoff = res.status === 429 ? (1200 + attempt * 1000) : (450 + attempt * 400);
            setTimeout(() => coopPublish(payload, true, attempt + 1), backoff);
          }
        })
        .catch(() => {
          if (critical && attempt < 3) {
            setTimeout(() => coopPublish(payload, true, attempt + 1), 500 + attempt * 500);
          }
        });
    } catch (_) {}
  }

  function sendCoopHeartbeat() {
    if (!cfg.coopEnabled || coopState !== 'online' || !connected()) return;
    const me = myPlayer();
    if (!me) return;

    const availGold = effectiveAvailableGold(me);
    const ready = readyMissilesCount(me);

    coopPublish({
      t: 'STATUS',
      pid: myCoopPeerId,
      playerId: String(playerID(me) || ''),
      name: String(safe(() => me.displayName?.() || me.name?.(), 'Ally')).slice(0, 16),
      ready,
      availGold: Number.isFinite(availGold) ? Math.min(availGold, 1e14) : 1e14,
      tick: tick(),
      mapSig: getMapSignature(),
      siloPts: getSampledSiloCoords(me, 36),
      ts: Date.now()
    }, false);
  }

  function getOnlineCoopPeers() {
    const now = Date.now();
    const mySig = getMapSignature();
    const myTick = tick();
    const me = myPlayer();
    const myPidStr = me ? String(playerID(me) || '') : '';
    const list = [];

    for (const [pid, peer] of coopPeers.entries()) {
      if (now - peer.lastSeenAt > 22000) {
        coopPeers.delete(pid);
        continue;
      }
      if (mySig !== '0x0' && peer.mapSig && peer.mapSig !== mySig) continue;
      if (myTick > 0 && Number.isFinite(peer.tick) && Math.abs(peer.tick - myTick) > 250) continue;
      if (myPidStr && peer.playerId && peer.playerId === myPidStr) continue;
      list.push(peer);
    }
    return list;
  }

  function disconnectCoop(silent = false) {
    if (coopReconnectTimer) {
      clearTimeout(coopReconnectTimer);
      coopReconnectTimer = null;
    }
    if (coopHeartbeatTimer) {
      clearInterval(coopHeartbeatTimer);
      coopHeartbeatTimer = null;
    }
    if (coopWs) {
      try {
        coopWs.onopen = null;
        coopWs.onmessage = null;
        coopWs.onerror = null;
        coopWs.onclose = null;
        coopWs.close();
      } catch (_) {}
      coopWs = null;
    }
    coopPeers.clear();
    coopState = 'offline';
    coopStrikeArmed = false;
    updateButtonsUI();
    if (!silent) refreshPanel('Co-op Room disconnected.');
  }

  function connectCoop() {
    const topic = getCoopTopic(cfg.coopRoom);
    if (!topic) {
      cfg.coopEnabled = false;
      saveCfg();
      disconnectCoop(true);
      refreshPanel('Enter a Co-op Room code first.');
      return;
    }

    disconnectCoop(true);
    coopState = 'connecting';
    updateButtonsUI();
    refreshPanel(`Co-op: Connecting to "${cfg.coopRoom.trim()}"...`);

    try {
      const ws = new WebSocket(`wss://ntfy.sh/${encodeURIComponent(topic)}/ws?since=10s`);
      coopWs = ws;

      ws.onopen = () => {
        if (coopWs !== ws) return;
        coopState = 'online';
        coopReconnectDelay = 2000;
        updateButtonsUI();
        refreshPanel(`Co-op Online: Room "${cfg.coopRoom.trim()}"`);
        sendCoopHeartbeat();
        if (coopHeartbeatTimer) clearInterval(coopHeartbeatTimer);
        coopHeartbeatTimer = setInterval(sendCoopHeartbeat, 6000);
      };

      ws.onmessage = event => {
        if (coopWs !== ws) return;
        try {
          const outer = JSON.parse(event.data);
          if (!outer || outer.event !== 'message' || typeof outer.message !== 'string') return;
          const msg = JSON.parse(outer.message);
          if (!msg || typeof msg !== 'object' || msg.pid === myCoopPeerId) return;
          const serverTimeSec = Number.isFinite(outer.time) ? Number(outer.time) : null;
          handleCoopMessage(msg, serverTimeSec);
        } catch (_) {}
      };

      ws.onerror = () => {
        if (coopWs !== ws) return;
        coopState = 'error';
        updateButtonsUI();
      };

      ws.onclose = () => {
        if (coopWs !== ws) return;
        coopWs = null;
        if (coopHeartbeatTimer) {
          clearInterval(coopHeartbeatTimer);
          coopHeartbeatTimer = null;
        }
        if (cfg.coopEnabled) {
          coopState = 'connecting';
          updateButtonsUI();
          coopReconnectTimer = setTimeout(() => {
            coopReconnectTimer = null;
            if (cfg.coopEnabled) connectCoop();
          }, coopReconnectDelay);
          coopReconnectDelay = Math.min(10000, Math.round(coopReconnectDelay * 1.5));
        } else {
          coopState = 'offline';
          updateButtonsUI();
        }
      };
    } catch (_) {
      coopState = 'error';
      updateButtonsUI();
      refreshPanel('Co-op Error: WebSocket blocked or unavailable.');
    }
  }

  function handleCoopMessage(msg, serverTimeSec = null) {
    const now = Date.now();
    if (serverTimeSec !== null) {
      const ageSec = (now / 1000) - serverTimeSec;
      if (ageSec > 40 || ageSec < -40) return;
    } else if (!Number.isFinite(msg.ts) || Math.abs(now - msg.ts) > 120000) {
      return;
    }

    if (msg.t === 'STATUS') {
      if (typeof msg.pid !== 'string' || msg.pid.length > 32) return;
      const incomingPlayerId = String(msg.playerId || '');
      const isNewPeer = !coopPeers.has(msg.pid);

      if (incomingPlayerId) {
        for (const [oldPid, oldPeer] of coopPeers.entries()) {
          if (oldPid !== msg.pid && oldPeer.playerId === incomingPlayerId) {
            coopPeers.delete(oldPid);
          }
        }
      }

      const siloPts = Array.isArray(msg.siloPts)
        ? msg.siloPts
            .filter(p => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))
            .slice(0, 50)
            .map(p => [Math.round(p[0]), Math.round(p[1]), Math.max(1, Math.floor(Number(p[2]) || 1))])
        : [];

      coopPeers.set(msg.pid, {
        pid: msg.pid,
        playerId: incomingPlayerId,
        name: String(msg.name || 'Ally').slice(0, 16),
        ready: Math.max(0, Math.floor(Number(msg.ready) || 0)),
        availGold: Math.max(0, Number(msg.availGold) || 0),
        tick: Math.max(0, Math.floor(Number(msg.tick) || 0)),
        mapSig: String(msg.mapSig || ''),
        siloPts,
        lastSeenAt: now
      });

      if (isNewPeer) {
        setTimeout(sendCoopHeartbeat, 350);
      }

      updateButtonsUI();
      refreshPanel();
      return;
    }

    if (msg.t === 'COOP_CANCEL') {
      if (activeCoopStrike && msg.strikeId === activeCoopStrike.strikeId) {
        finishNukeStream('Co-op Strike cancelled by ally.', false);
      }
      return;
    }

    if (msg.t === 'COOP_DONE') {
      if (!activeCoopStrike || msg.strikeId !== activeCoopStrike.strikeId) return;
      if (typeof msg.pid !== 'string') return;
      const reportKey = (typeof msg.playerId === 'string' && msg.playerId) ? msg.playerId : msg.pid;
      activeCoopStrike.doneReports.set(reportKey, {
        confirmed: Math.max(0, Math.floor(Number(msg.confirmed) || 0)),
        planned: Math.max(0, Math.floor(Number(msg.planned) || 0))
      });
      checkCoopHBombTrigger();
      return;
    }

    if (msg.t === 'COOP_EXECUTE') {
      if (typeof msg.strikeId !== 'string' || seenCoopStrikeIds.has(msg.strikeId)) return;
      if (!connected()) {
        discover();
        if (!connected()) {
          refreshPanel('Co-op Skipped: Not connected to live match.');
          return;
        }
      }
      if (!BuildEvent && !CapturedNukeEvent) {
        discover();
      }
      if (!BuildEvent && !CapturedNukeEvent) {
        refreshPanel('Co-op Error: BuildEvent not ready yet (click map once).');
        return;
      }
      if (msg.mapSig && getMapSignature() !== '0x0' && msg.mapSig !== getMapSignature()) {
        refreshPanel('Co-op Skipped: Different map size.');
        return;
      }
      if (!msg.allocations || typeof msg.allocations !== 'object') return;

      const me = myPlayer();
      const myPlayerIdStr = me ? String(playerID(me) || '') : '';
      let myAlloc = Math.max(0, Math.floor(Number(msg.allocations[myCoopPeerId]) || 0));
      let isHShooter = msg.hBombPeerId === myCoopPeerId;

      if (myAlloc === 0 && !isHShooter && myPlayerIdStr && msg.playerAllocs && typeof msg.playerAllocs === 'object') {
        myAlloc = Math.max(0, Math.floor(Number(msg.playerAllocs[myPlayerIdStr]) || 0));
        isHShooter = msg.hBombPlayerId === myPlayerIdStr;
      }

      if (myAlloc <= 0 && !isHShooter) {
        refreshPanel('Co-op: Ally launched strike (0 Atom needed from you).');
        return;
      }

      handleCoopExecute(msg, null, [], myAlloc, isHShooter);
    }
  }

  function estimateSeadWaveMs(atomCount, batchMode) {
    if (atomCount <= 0) return 0;
    const maxChunk = batchMode > 0 ? 50 : 4;
    const chunks = Math.ceil(atomCount / maxChunk);
    const interval = chunks > 4 ? 115 : 85;
    return Math.max(0, chunks - 1) * interval;
  }

  function checkCoopHBombTrigger() {
    if (!activeCoopStrike || activeCoopStrike.hLaunched) return;
    const { isHShooter, expectedPeers, doneReports, evTemplate, restArgs } = activeCoopStrike;
    if (!isHShooter) return;

    for (const pid of expectedPeers) {
      if (!doneReports.has(pid)) return;
    }

    launchCoopHBombNow(evTemplate, restArgs);
  }

  function launchCoopHBombNow(evTemplate, restArgs) {
    if (!activeCoopStrike || activeCoopStrike.hLaunched) return;
    activeCoopStrike.hLaunched = true;

    if (activeCoopHTimeout) {
      clearTimeout(activeCoopHTimeout);
      activeCoopHTimeout = null;
    }

    const { cmd, doneReports, localTargetTile, beforeTeamAtomIds, seenTeamAtomIds } = activeCoopStrike;
    let reportedConfirmed = 0;
    for (const rep of doneReports.values()) {
      reportedConfirmed += rep.confirmed;
    }
    const me = myPlayer();
    if (me && Number.isInteger(localTargetTile)) {
      const liveTeamIds = collectInFlightAtomIds(me, localTargetTile, true);
      for (const id of liveTeamIds) {
        if (!beforeTeamAtomIds.has(id)) seenTeamAtomIds.add(id);
      }
    }
    const totalConfirmed = Math.max(reportedConfirmed, seenTeamAtomIds.size);

    if (cmd.calcAtomNeeded > 0 && totalConfirmed < Math.floor(cmd.calcAtomNeeded * 0.8)) {
      finishNukeStream(`Co-op Cap/Drop: only ${totalConfirmed}/${cmd.totalAtomsNeeded} Atom fired (5M H-Bomb saved).`, false);
      return;
    }

    const hDelay = cmd.totalAtomsNeeded > 0
      ? Math.max(250, Math.min(1000, Math.floor((Number(cmd.baseDelayMs) || 1200) * 0.6)))
      : 0;

    refreshPanel(`Co-op SEAD Done (${totalConfirmed}/${cmd.totalAtomsNeeded}) · H-Bomb in ${(hDelay / 1000).toFixed(1)}s...`);

    if (activeSeadTimeout) clearTimeout(activeSeadTimeout);
    activeSeadTimeout = setTimeout(() => {
      activeSeadTimeout = null;
      if (!connected()) {
        finishNukeStream(null, false);
        return;
      }
      const curMe = myPlayer();
      if (!curMe || readyMissilesCount(curMe) < 1 || (!isInfiniteGold() && gold(curMe) < HYDROGEN_BOMB_COST)) {
        finishNukeStream('Co-op H-Bomb skipped: No ready silo or <5M gold left.', false);
        return;
      }
      isReplayingAction = true;
      try {
        const hEv = createNukeEvent(evTemplate, 1, cmd.arc, 'Hydrogen Bomb');
        origEmit ? origEmit(hEv, ...restArgs) : bus.emit(hEv);
        commitGoldSpend(curMe, HYDROGEN_BOMB_COST, 'Hydrogen Bomb');
        actionCount += totalConfirmed + 1;
      } finally {
        isReplayingAction = false;
        finishNukeStream(`Co-op Strike Complete: ${totalConfirmed} Atom + 1 H-Bomb launched!`, false);
        setTimeout(sendCoopHeartbeat, 600);
      }
    }, hDelay);
    updateButtonsUI();
  }

  function handleCoopExecute(cmd, sourceEv, sourceRestArgs, overrideMyAlloc = null, overrideIsH = null) {
    const me = myPlayer();
    const NukeCtor = sourceEv?.constructor || CapturedNukeEvent || BuildEvent;
    if (!me || !connected() || !NukeCtor) {
      refreshPanel('Co-op Error: Game or BuildEvent not ready.');
      return;
    }

    seenCoopStrikeIds.add(cmd.strikeId);
    if (seenCoopStrikeIds.size > 40) {
      const first = seenCoopStrikeIds.values().next().value;
      seenCoopStrikeIds.delete(first);
    }

    const tx = Math.round(Number(cmd.tx));
    const ty = Math.round(Number(cmd.ty));
    const localTargetTile = (Number.isInteger(tx) && Number.isInteger(ty) && tx >= 0 && ty >= 0)
      ? safe(() => game.ref(tx, ty), cmd.targetTile)
      : cmd.targetTile;

    if (!Number.isInteger(localTargetTile)) {
      refreshPanel('Co-op Error: Invalid target coordinates.');
      return;
    }

    finishNukeStream(null, false);

    const plannedMyAtoms = overrideMyAlloc !== null
      ? Math.max(0, Math.floor(Number(overrideMyAlloc) || 0))
      : Math.max(0, Math.floor(Number(cmd.allocations?.[myCoopPeerId]) || 0));
    const isHShooter = overrideIsH !== null ? !!overrideIsH : (cmd.hBombPeerId === myCoopPeerId);
    const myPlayerIdStr = String(playerID(me) || '');
    const rawDelay = cmd.startDelays?.[myCoopPeerId] ?? (myPlayerIdStr ? cmd.playerStartDelays?.[myPlayerIdStr] : 0);
    const myStartDelayMs = Math.max(0, Math.min(12000, Math.floor(Number(rawDelay) || 0)));

    const curReady = readyMissilesCount(me);
    const curAvailGold = effectiveAvailableGold(me);
    const reserveForH = isHShooter ? HYDROGEN_BOMB_COST : 0;
    const reserveMissileForH = isHShooter ? 1 : 0;
    const myAtoms = Math.min(
      plannedMyAtoms,
      Math.max(0, curReady - reserveMissileForH),
      isInfiniteGold() ? plannedMyAtoms : Math.max(0, Math.floor((curAvailGold - reserveForH) / ATOM_BOMB_COST))
    );

    const evTemplate = sourceEv || { constructor: NukeCtor, unit: 'Atom Bomb', tile: localTargetTile };
    const restArgs = sourceRestArgs || [];
    const batchMode = detectNativeBatchMode(evTemplate);
    const expectedPeers = Array.isArray(cmd.expectedKeys) && cmd.expectedKeys.length > 0
      ? cmd.expectedKeys
      : Object.keys(cmd.allocations || {}).filter(pid => Number(cmd.allocations[pid]) > 0);

    const beforeTeamAtomIds = collectInFlightAtomIds(me, localTargetTile, true);
    const seenTeamAtomIds = new Set();

    strikeLock = true;
    coopStrikeArmed = false;
    smartStrikeArmed = false;
    activeCoopStrike = {
      strikeId: cmd.strikeId,
      cmd,
      isHShooter,
      localTargetTile,
      expectedPeers,
      doneReports: new Map(),
      beforeTeamAtomIds,
      seenTeamAtomIds,
      hLaunched: false,
      evTemplate,
      restArgs
    };
    updateButtonsUI();

    const startReadyMissiles = curReady;
    const beforeOwnAtomIds = collectInFlightAtomIds(me, localTargetTile, false);
    const seenOwnAtomIds = new Set();
    let peakConfirmed = 0;

    const getConfirmedFired = () => {
      const curMe = myPlayer();
      if (!curMe) return peakConfirmed;
      const byReady = Math.max(0, startReadyMissiles - readyMissilesCount(curMe));
      const liveOwn = collectInFlightAtomIds(curMe, localTargetTile, false);
      for (const id of liveOwn) {
        if (!beforeOwnAtomIds.has(id)) seenOwnAtomIds.add(id);
      }
      const liveTeam = collectInFlightAtomIds(curMe, localTargetTile, true);
      for (const id of liveTeam) {
        if (!beforeTeamAtomIds.has(id)) seenTeamAtomIds.add(id);
      }
      peakConfirmed = Math.max(peakConfirmed, byReady, seenOwnAtomIds.size);
      return peakConfirmed;
    };

    const finishMyWave = confirmed => {
      const myReportKey = myPlayerIdStr || myCoopPeerId;
      const report = {
        t: 'COOP_DONE',
        pid: myCoopPeerId,
        playerId: myPlayerIdStr,
        strikeId: cmd.strikeId,
        confirmed,
        planned: myAtoms,
        ts: Date.now()
      };
      coopPublish(report, true);
      if (activeCoopStrike && activeCoopStrike.strikeId === cmd.strikeId) {
        activeCoopStrike.doneReports.set(myReportKey, { confirmed, planned: myAtoms });
      }

      if (isHShooter) {
        refreshPanel(`Co-op: My wave done (${confirmed}/${myAtoms}), syncing ally...`);
        checkCoopHBombTrigger();
        if (activeCoopStrike && !activeCoopStrike.hLaunched) {
          const fallbackWaitMs = Math.max(4500, Math.min(20000, (Number(cmd.maxWaveMs) || 0) + 4500));
          activeCoopHTimeout = setTimeout(() => {
            activeCoopHTimeout = null;
            launchCoopHBombNow(evTemplate, restArgs);
          }, fallbackWaitMs);
        }
      } else {
        actionCount += confirmed;
        finishNukeStream(`Co-op Support Complete: Fired ${confirmed}/${myAtoms} Atom!`, false);
        setTimeout(sendCoopHeartbeat, 600);
      }
    };

    const beginFiringNow = () => {
      if (!connected() || !activeCoopStrike || activeCoopStrike.strikeId !== cmd.strikeId) return;

      if (myAtoms <= 0) {
        refreshPanel(`Co-op: 0 Atom available locally (need ${plannedMyAtoms}), reporting...`);
        finishMyWave(0);
        return;
      }

      const fireWave = (countToSend, maxChunkSize, intervalMs, onWaveComplete) => {
        const chunks = [];
        let rem = countToSend;
        while (rem > 0) {
          const c = Math.min(maxChunkSize, rem);
          chunks.push(c);
          rem -= c;
        }

        let cIdx = 0;
        let sentSoFar = 0;

        const step = () => {
          if (!connected() || !activeCoopStrike || activeCoopStrike.strikeId !== cmd.strikeId || cIdx >= chunks.length) {
            if (activeSalvoTimer) {
              clearInterval(activeSalvoTimer);
              activeSalvoTimer = null;
            }
            if (activeCoopStrike && activeCoopStrike.strikeId === cmd.strikeId) onWaveComplete();
            return;
          }

          const c = chunks[cIdx++];
          const curMe = myPlayer();
          isReplayingAction = true;
          try {
            if (batchMode > 0) {
              const evObj = createNukeEvent(evTemplate, c, cmd.arc, 'Atom Bomb');
              origEmit ? origEmit(evObj, ...restArgs) : bus.emit(evObj);
            } else {
              for (let i = 0; i < c; i++) {
                const evObj = createNukeEvent(evTemplate, 1, cmd.arc, 'Atom Bomb');
                origEmit ? origEmit(evObj, ...restArgs) : bus.emit(evObj);
              }
            }
            if (curMe) commitGoldSpend(curMe, c * ATOM_BOMB_COST, 'Atom Bomb');
            sentSoFar += c;
          } finally {
            isReplayingAction = false;
          }

          refreshPanel(`Co-op Firing: ${sentSoFar}/${countToSend} Atom (Team: ${cmd.totalAtomsNeeded})...`);

          if (cIdx >= chunks.length) {
            if (activeSalvoTimer) {
              clearInterval(activeSalvoTimer);
              activeSalvoTimer = null;
            }
            onWaveComplete();
          }
        };

        step();
        if (cIdx < chunks.length) {
          activeSalvoTimer = setInterval(step, intervalMs);
        }
      };

      let recoveryDone = false;

      const waitAndReport = () => {
        const waveEndMs = Date.now();
        const waveEndTick = tick();
        let lastConfirmed = -1;
        let stableChecks = 0;

        const poll = () => {
          activeSeadVerifyTimeout = null;
          if (!connected() || !activeCoopStrike || activeCoopStrike.strikeId !== cmd.strikeId) {
            finishNukeStream(null, false);
            return;
          }

          const elapsed = Date.now() - waveEndMs;
          const tickAdv = tick() - waveEndTick;
          const confirmed = getConfirmedFired();

          if (confirmed >= myAtoms) {
            finishMyWave(confirmed);
            return;
          }

          if (confirmed === lastConfirmed) {
            stableChecks++;
          } else {
            lastConfirmed = confirmed;
            stableChecks = 0;
          }

          const settled = (elapsed >= 1100 && tickAdv >= 6 && stableChecks >= 2) || elapsed >= 2200;
          if (!settled) {
            activeSeadVerifyTimeout = setTimeout(poll, 220);
            return;
          }

          const curMe = myPlayer();
          const shortfall = myAtoms - confirmed;

          if (!recoveryDone && confirmed > 0 && shortfall >= 5) {
            const remReady = readyMissilesCount(curMe);
            const remAvailGold = isInfiniteGold()
              ? Number.MAX_SAFE_INTEGER
              : Math.max(0, gold(curMe) - cfg.reserveGold - reserveForH);
            const maxRec = Math.min(
              shortfall,
              Math.max(0, remReady - reserveMissileForH),
              Math.floor(remAvailGold / ATOM_BOMB_COST)
            );
            if (maxRec >= 5) {
              recoveryDone = true;
              refreshPanel(`Co-op Recovery: Refilling ${maxRec} dropped Atom...`);
              fireWave(maxRec, batchMode > 0 ? 25 : 4, 140, waitAndReport);
              return;
            }
          }

          finishMyWave(confirmed);
        };

        activeSeadVerifyTimeout = setTimeout(poll, 450);
      };

      const primaryMaxChunk = batchMode > 0 ? 50 : 4;
      const estChunks = Math.ceil(myAtoms / primaryMaxChunk);
      const primaryIntervalMs = estChunks > 4 ? 115 : 85;
      fireWave(myAtoms, primaryMaxChunk, primaryIntervalMs, waitAndReport);
    };

    const waitStartedAt = Date.now();
    const targetTick = Number(cmd.fireAtTick) || 0;
    refreshPanel(`Co-op Synced (${myAtoms} Atom${isHShooter ? ' + H' : ''}) · Launching in sync...`);

    const triggerWithAlignment = () => {
      if (activeCoopWaitTimer) {
        clearInterval(activeCoopWaitTimer);
        activeCoopWaitTimer = null;
      }
      if (myStartDelayMs > 0) {
        refreshPanel(`Co-op Aligned: Waiting ${(myStartDelayMs / 1000).toFixed(1)}s to finish with ally...`);
        activeCoopDelayTimeout = setTimeout(() => {
          activeCoopDelayTimeout = null;
          beginFiringNow();
        }, myStartDelayMs);
      } else {
        beginFiringNow();
      }
    };

    if (tick() >= targetTick) {
      triggerWithAlignment();
    } else {
      activeCoopWaitTimer = setInterval(() => {
        if (!connected() || !activeCoopStrike || activeCoopStrike.strikeId !== cmd.strikeId) {
          if (activeCoopWaitTimer) { clearInterval(activeCoopWaitTimer); activeCoopWaitTimer = null; }
          return;
        }
        if (tick() >= targetTick || (Date.now() - waitStartedAt) >= 2200) {
          triggerWithAlignment();
        }
      }, 25);
    }
  }

  function executeCoopSmartStrike(ev, restArgs) {
    const me = myPlayer();
    if (!me || !connected()) return;

    const targetTile = ev.tile;
    if (!Number.isInteger(targetTile) || safe(() => game.isValidRef?.(targetTile), true) === false) {
      refreshPanel('Co-op Strike Error: Invalid target tile.');
      return;
    }

    coopStrikeArmed = false;
    updateButtonsUI();

    if (!cfg.coopEnabled || coopState !== 'online') {
      refreshPanel('Co-op Aborted: Connect to a Co-op Room first!');
      return;
    }

    const onlinePeers = getOnlineCoopPeers();
    if (!onlinePeers.length) {
      refreshPanel('Co-op Aborted: No ally online in this match!');
      return;
    }

    const tx = tileX(targetTile);
    const ty = tileY(targetTile);
    const enemySAMs = getEnemySAMsList(me, true);

    const combinedSiloEntries = [];
    for (const pt of getSampledSiloCoords(me, 50)) {
      combinedSiloEntries.push({ x: pt[0], y: pt[1], shots: pt[2] || 1, dist: Math.hypot(tx - pt[0], ty - pt[1]) });
    }
    for (const peer of onlinePeers) {
      for (const pt of (peer.siloPts || [])) {
        combinedSiloEntries.push({ x: pt[0], y: pt[1], shots: pt[2] || 1, dist: Math.hypot(tx - pt[0], ty - pt[1]) });
      }
    }
    combinedSiloEntries.sort((a, b) => a.dist - b.dist);

    const extraAtoms = Math.max(0, Math.floor(Number(cfg.smartExtraNukes) || 0));

    let chosenArc = resolveArcBoolean(cfg.salvoArc, 0);
    let calc;
    if (chosenArc !== undefined) {
      calc = computeOptimalSAMCoverage(tx, ty, enemySAMs, combinedSiloEntries, extraAtoms, chosenArc);
    } else {
      const upCalc = computeOptimalSAMCoverage(tx, ty, enemySAMs, combinedSiloEntries, extraAtoms, true);
      const downCalc = computeOptimalSAMCoverage(tx, ty, enemySAMs, combinedSiloEntries, extraAtoms, false);
      if (upCalc.atomNeeded <= downCalc.atomNeeded) {
        chosenArc = true;
        calc = upCalc;
      } else {
        chosenArc = false;
        calc = downCalc;
      }
    }

    const totalAtomsNeeded = calc.atomNeeded + extraAtoms;

    const myReady = readyMissilesCount(me);
    const myAvailGold = effectiveAvailableGold(me);

    const participants = [
      { pid: myCoopPeerId, playerId: String(playerID(me) || ''), name: 'You', ready: myReady, availGold: myAvailGold, isMe: true },
      ...onlinePeers.map(p => ({ pid: p.pid, playerId: p.playerId || '', name: p.name, ready: p.ready, availGold: p.availGold, isMe: false }))
    ];

    let hBombShooter = null;
    let bestScoreAfterH = -1;
    for (const p of participants) {
      if (p.ready < 1 || p.availGold < HYDROGEN_BOMB_COST) continue;
      const capAfterH = Math.min(p.ready - 1, Math.floor((p.availGold - HYDROGEN_BOMB_COST) / ATOM_BOMB_COST));
      if (capAfterH > bestScoreAfterH || (capAfterH === bestScoreAfterH && p.isMe)) {
        bestScoreAfterH = capAfterH;
        hBombShooter = p;
      }
    }

    if (!hBombShooter) {
      refreshPanel('Co-op Aborted: Nobody has 1 missile + 5M gold for H-Bomb!');
      return;
    }

    let combinedMaxAtoms = 0;
    for (const p of participants) {
      if (p === hBombShooter) {
        p.maxAtoms = Math.max(0, Math.min(p.ready - 1, Math.floor((p.availGold - HYDROGEN_BOMB_COST) / ATOM_BOMB_COST)));
      } else {
        p.maxAtoms = Math.max(0, Math.min(p.ready, Math.floor(p.availGold / ATOM_BOMB_COST)));
      }
      combinedMaxAtoms += p.maxAtoms;
    }

    if (combinedMaxAtoms < totalAtomsNeeded) {
      const breakdown = participants.map(p => `${p.name}:${p.maxAtoms}`).join(' + ');
      refreshPanel(`Co-op Aborted: Need ${totalAtomsNeeded} Atom + 1 H (${calc.samCount} SAMs). Team max ${combinedMaxAtoms} (${breakdown})`);
      return;
    }

    const sorted = [...participants].sort((a, b) => a.maxAtoms - b.maxAtoms);
    const allocations = {};
    const playerAllocs = {};
    let remAtoms = totalAtomsNeeded;
    let remPlayers = sorted.length;

    for (const p of sorted) {
      const share = remPlayers > 0 ? Math.min(p.maxAtoms, Math.ceil(remAtoms / remPlayers)) : 0;
      allocations[p.pid] = share;
      if (p.playerId) playerAllocs[p.playerId] = share;
      remAtoms -= share;
      remPlayers--;
    }

    const batchMode = detectNativeBatchMode(ev);
    let maxWaveMs = 0;
    const waveDurations = {};
    for (const p of participants) {
      const dur = estimateSeadWaveMs(allocations[p.pid] || 0, batchMode);
      waveDurations[p.pid] = dur;
      if (dur > maxWaveMs) maxWaveMs = dur;
    }

    const startDelays = {};
    const playerStartDelays = {};
    for (const p of participants) {
      const alloc = allocations[p.pid] || 0;
      const dMs = alloc > 0 ? Math.max(0, maxWaveMs - waveDurations[p.pid]) : 0;
      startDelays[p.pid] = dMs;
      if (p.playerId) playerStartDelays[p.playerId] = dMs;
    }

    const expectedKeys = participants
      .filter(p => (allocations[p.pid] || 0) > 0)
      .map(p => p.playerId || p.pid);

    const cmd = {
      t: 'COOP_EXECUTE',
      pid: myCoopPeerId,
      strikeId: `${myCoopPeerId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mapSig: getMapSignature(),
      targetTile,
      tx,
      ty,
      arc: chosenArc,
      fireAtTick: tick() + 14,
      baseDelayMs: Math.max(200, Number(cfg.seadDelayMs) || 1500),
      maxWaveMs,
      totalAtomsNeeded,
      calcAtomNeeded: calc.atomNeeded,
      samCount: calc.samCount,
      hBombPeerId: hBombShooter.pid,
      hBombPlayerId: hBombShooter.playerId || '',
      allocations,
      playerAllocs,
      expectedKeys,
      startDelays,
      playerStartDelays,
      ts: Date.now()
    };

    const splitSummary = participants.map(p => `${p.name}:${allocations[p.pid]}`).join(' + ');
    refreshPanel(`Co-op Launching ${totalAtomsNeeded} Atom (${splitSummary}) + 1 H...`);

    coopPublish(cmd, true);
    handleCoopExecute(cmd, ev, restArgs);
  }

  function hookEventBus(b) {
    if (!b || typeof b.emit !== 'function' || hookedBus === b)
      return;

    origEmit = b.emit.bind(b);
    hookedBus = b;

    b.emit = function (ev, ...rest) {
      if (!isReplayingAction) {
        if (pickingRegionCenter && ev && typeof ev === 'object' && Number.isInteger(ev.tile)) {
          captureRegionTile(ev.tile);
        }

        if (isNukeOrMissileEvent(ev) && typeof ev.constructor === 'function' && ev.constructor !== Object) {
          CapturedNukeEvent = ev.constructor;
        }

        if (coopStrikeArmed && isNukeOrMissileEvent(ev)) {
          executeCoopSmartStrike(ev, rest);
          return;
        }

        if (smartStrikeArmed && isNukeOrMissileEvent(ev)) {
          executeSmartSEADStrike(ev, rest);
          return;
        }

        if (salvoArmed && isNukeOrMissileEvent(ev)) {
          const firstDir = resolveArcBoolean(cfg.salvoArc, 0);
          if (firstDir !== undefined) {
            applyArcToEventObject(ev, firstDir);
          }
        }
      }

      const result = origEmit(ev, ...rest);

      if (!isReplayingAction) {
        if (salvoArmed && isNukeOrMissileEvent(ev)) {
          executeNativeSalvo(ev, rest);
        } else if (warshipArmed && isWarshipBuildEvent(ev)) {
          executeWarshipBatch(ev, rest);
        }
      }

      return result;
    };
  }

  // ==================== Auto-Bomb Unprotected Structures & Enemy Land (Full-Disk Collateral Safe) ====================
  function gatherMapIntel(me) {
    const allUnits = safe(() => game.units?.(), []);
    const enemySAMs = getEnemySAMsList(me);
    const enemyStructures = [];
    const friendlyStructures = [];
    const activeNukeTargets = [];

    const TARGET_WEIGHTS = {
      'Missile Silo': 8,
      'City': 5,
      'Factory': 5,
      'Port': 4,
      'Defense Post': 2
    };

    if (Array.isArray(allUnits)) {
      for (let i = 0; i < allUnits.length; i++) {
        const u = allUnits[i];
        if (!u || !safe(() => u.isActive?.(), false)) continue;

        const type = safe(() => u.type?.(), '');
        const owner = safe(() => u.owner?.(), null);

        if (['Atom Bomb', 'Hydrogen Bomb', 'MIRV'].includes(type) && isFriendlyPlayer(owner, me)) {
          const tTile = safe(() => u.targetTile?.(), null);
          if (Number.isInteger(tTile)) {
            activeNukeTargets.push({ x: tileX(tTile), y: tileY(tTile) });
          }
          continue;
        }

        const tile = safe(() => u.tile?.(), null);
        if (!Number.isInteger(tile)) continue;
        const x = tileX(tile);
        const y = tileY(tile);
        if (x < 0 || y < 0) continue;

        if (isFriendlyPlayer(owner, me)) {
          if (TARGET_WEIGHTS[type] || type === 'SAM Launcher') {
            friendlyStructures.push({ x, y });
          }
          continue;
        }

        if (!isRealPlayerEntity(owner)) continue;

        if (TARGET_WEIGHTS[type] && !safe(() => u.isUnderConstruction?.(), false)) {
          enemyStructures.push({
            u,
            type,
            tile,
            x,
            y,
            owner,
            weight: TARGET_WEIGHTS[type] * Math.max(1, num(() => u.level?.(), 1))
          });
        }
      }
    }

    return { enemySAMs, enemyStructures, friendlyStructures, activeNukeTargets };
  }

  // Fast pre-filter (rings + SAM + friendly structures)
  function isTileSafeToBomb(tx, ty, blastRadius, me, intel, w, h) {
    const safeMarginSq = (blastRadius + 6) * (blastRadius + 6);

    for (let j = 0; j < intel.enemySAMs.length; j++) {
      const sam = intel.enemySAMs[j];
      const dx = tx - sam.x, dy = ty - sam.y;
      if (dx * dx + dy * dy <= sam.rangeSq) return false;
    }

    for (let j = 0; j < intel.activeNukeTargets.length; j++) {
      const nt = intel.activeNukeTargets[j];
      const dx = tx - nt.x, dy = ty - nt.y;
      if (dx * dx + dy * dy <= blastRadius * blastRadius) return false;
    }

    for (let j = 0; j < intel.friendlyStructures.length; j++) {
      const fs = intel.friendlyStructures[j];
      const dx = tx - fs.x, dy = ty - fs.y;
      if (dx * dx + dy * dy <= safeMarginSq) return false;
    }

    for (const rMul of [0.5, 0.95]) {
      for (let a = 0; a < 8; a++) {
        const rx = Math.round(tx + Math.cos((a * Math.PI) / 4) * (blastRadius * rMul));
        const ry = Math.round(ty + Math.sin((a * Math.PI) / 4) * (blastRadius * rMul));
        if (rx >= 0 && ry >= 0 && rx < w && ry < h) {
          const rTile = safe(() => game.ref(rx, ry), null);
          const rOwner = rTile !== null ? safe(() => game.owner(rTile), null) : null;
          if (rOwner && isFriendlyPlayer(rOwner, me)) return false;
        }
      }
    }

    return true;
  }

  // Authoritative post-await full-disk collateral check (AggroBot nukeCollateralSafe pattern)
  function nukeCollateralSafe(me, tile, kind) {
    try {
      const owner = game.owner?.(tile);
      if (!isRealPlayerEntity(owner) || isFriendlyPlayer(owner, me)) return false;

      const isBig = kind === 'Hydrogen Bomb' || kind === 'MIRV';
      const radius = num(() => game.config?.().nukeMagnitudes?.(kind)?.outer, isBig ? 100 : 30) + 5;
      const tx = tileX(tile);
      const ty = tileY(tile);
      const w = num(() => game.width(), 0);
      const h = num(() => game.height(), 0);
      if (w <= 0 || h <= 0 || tx < 0 || ty < 0) return false;
      const r2 = radius * radius;

      const allUnits = safe(() => game.units?.(), []);
      if (Array.isArray(allUnits)) {
        for (let i = 0; i < allUnits.length; i++) {
          const u = allUnits[i];
          if (!u || !safe(() => u.isActive?.(), false)) continue;
          if (!ALL_OWN_TYPES_SET.has(safe(() => u.type?.(), ''))) continue;
          const p = safe(() => u.owner?.(), null);
          if (!p || !isFriendlyPlayer(p, me)) continue;
          const ut = safe(() => u.tile?.(), null);
          if (!Number.isInteger(ut)) continue;
          const dx = tx - tileX(ut);
          const dy = ty - tileY(ut);
          if (dx * dx + dy * dy <= r2) return false;
        }
      }

      // Full-disk territory scan (step=2 for huge H-bomb radii keeps <1ms while guaranteeing zero gaps)
      const step = radius > 60 ? 2 : 1;
      const yMin = Math.max(0, Math.ceil(ty - radius));
      const yMax = Math.min(h - 1, Math.floor(ty + radius));
      const xMin = Math.max(0, Math.ceil(tx - radius));
      const xMax = Math.min(w - 1, Math.floor(tx + radius));

      for (let y = yMin; y <= yMax; y += step) {
        for (let x = xMin; x <= xMax; x += step) {
          const dx = x - tx;
          const dy = y - ty;
          if (dx * dx + dy * dy > r2) continue;
          const ref = game.ref(x, y);
          const p = game.owner?.(ref);
          if (p && isFriendlyPlayer(p, me)) return false;
        }
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  async function launchVerifiedAutoBomb(me, cand, bombType, intel, labelPrefix) {
    const minCost = getNukeUnitCost(bombType);
    if (!canAffordGold(me, minCost)) return false;

    const reqGen = generation;
    const legal = await botActionsQuery(me, cand.tile, [bombType]);
    if (reqGen !== generation || !connected() || isNukeStrikeRunning()) return false;

    const built = legal?.buildableUnits?.find(b => b.type === bombType);
    if (!built || built.canBuild === false || !Number.isInteger(built.canBuild)) {
      const quoted = Number(built?.cost);
      if (isInfiniteGold() || !Number.isFinite(quoted) || quoted <= gold(me)) {
        AUTO_NUKE_COOLDOWN.set(cand.tile, Date.now() + 9000);
      }
      return false;
    }

    const actualCost = Number.isFinite(Number(built.cost)) && Number(built.cost) > 0
      ? Number(built.cost)
      : minCost;

    if (!canAffordGold(me, actualCost)) return false;

    // Re-check live target ownership & full-disk friendly safety after async worker await
    if (!nukeCollateralSafe(me, cand.tile, bombType)) {
      AUTO_NUKE_COOLDOWN.set(cand.tile, Date.now() + 14000);
      return false;
    }

    const siloTile = built.canBuild;
    const preferredUp = cfg.salvoArc === 'down' ? false : true;
    let chosenArc = undefined;

    if (isArcSafeFromSAMs(siloTile, cand.tile, intel.enemySAMs, preferredUp)) {
      chosenArc = preferredUp;
    } else if (isArcSafeFromSAMs(siloTile, cand.tile, intel.enemySAMs, !preferredUp)) {
      chosenArc = !preferredUp;
    } else {
      AUTO_NUKE_COOLDOWN.set(cand.tile, Date.now() + 10000);
      return false;
    }

    const ev = createNukeEvent({ constructor: CapturedNukeEvent || BuildEvent, unit: bombType, tile: cand.tile }, 1, chosenArc);
    if (!emitBotIntent(ev)) return false;

    commitGoldSpend(me, actualCost, bombType);
    lastAutoBombAt = Date.now();
    actionCount++;
    AUTO_NUKE_COOLDOWN.set(cand.tile, Date.now() + 24000);

    const liveOwner = safe(() => game.owner?.(cand.tile), cand.owner);
    const enemyName = safe(() => liveOwner.displayName?.() || liveOwner.name?.(), 'Enemy');
    refreshPanel(`${labelPrefix} (${bombType.split(' ')[0]}) -> ${enemyName}`);
    return true;
  }

  async function tryAutoBombStructures(me, intel, bombType) {
    if (safe(() => game.config?.().isUnitDisabled?.(bombType), false)) return false;
    const minCost = getNukeUnitCost(bombType);
    if (!canAffordGold(me, minCost)) return false;
    if (!intel.enemyStructures.length) return false;

    const isHydro = bombType === 'Hydrogen Bomb';
    const blastRadius = num(() => game.config?.().nukeMagnitudes?.(bombType)?.outer, isHydro ? 100 : 30);
    const w = num(() => game.width(), 0);
    const h = num(() => game.height(), 0);
    const now = Date.now();

    const unprotected = [];
    for (let i = 0; i < intel.enemyStructures.length; i++) {
      const st = intel.enemyStructures[i];
      if ((AUTO_NUKE_COOLDOWN.get(st.tile) || 0) > now) continue;
      if (!isTileSafeToBomb(st.x, st.y, blastRadius, me, intel, w, h)) continue;
      unprotected.push(st);
    }

    if (!unprotected.length) return false;

    const blastSq = (blastRadius * 0.85) * (blastRadius * 0.85);
    for (let i = 0; i < unprotected.length; i++) {
      const cand = unprotected[i];
      let clusterScore = 0;
      for (let j = 0; j < unprotected.length; j++) {
        const other = unprotected[j];
        const dx = cand.x - other.x, dy = cand.y - other.y;
        if (dx * dx + dy * dy <= blastSq) clusterScore += other.weight;
      }
      cand.score = clusterScore;
    }

    unprotected.sort((a, b) => b.score - a.score);

    for (const cand of unprotected.slice(0, 4)) {
      if (await launchVerifiedAutoBomb(me, cand, bombType, intel, 'Auto-Strike Struct')) {
        for (const other of unprotected) {
          const dx = cand.x - other.x, dy = cand.y - other.y;
          if (dx * dx + dy * dy <= blastSq) {
            AUTO_NUKE_COOLDOWN.set(other.tile, Date.now() + 24000);
          }
        }
        return true;
      }
    }
    return false;
  }

  async function tryAutoBombEnemyLand(me, intel, bombType) {
    if (safe(() => game.config?.().isUnitDisabled?.(bombType), false)) return false;
    const minCost = getNukeUnitCost(bombType);
    if (!canAffordGold(me, minCost)) return false;

    const w = num(() => game.width(), 0);
    const h = num(() => game.height(), 0);
    if (w <= 0 || h <= 0) return false;

    const isBigBomb = bombType === 'Hydrogen Bomb' || bombType === 'MIRV';
    const blastRadius = num(() => game.config?.().nukeMagnitudes?.(bombType)?.outer, isBigBomb ? 100 : 30);
    const blastSq = blastRadius * blastRadius;
    const now = Date.now();

    const step = Math.max(14, Math.floor(Math.min(w, h) / 26));
    const phaseX = (landScanPhase % 3) * Math.floor(step / 3);
    const phaseY = (Math.floor(landScanPhase / 3) % 3) * Math.floor(step / 3);
    landScanPhase = (landScanPhase + 1) % 9;

    const candidates = [];

    for (let y = 8 + phaseY; y < h - 8 && candidates.length < 90; y += step) {
      for (let x = 8 + phaseX; x < w - 8 && candidates.length < 90; x += step) {
        const tile = safe(() => game.ref(x, y), -1);
        if (tile < 0 || (AUTO_NUKE_COOLDOWN.get(tile) || 0) > now) continue;
        if (!safe(() => game.isLand?.(tile), false) || safe(() => game.isImpassable?.(tile), false)) continue;
        if (safe(() => game.hasFallout?.(tile), false)) continue;

        const owner = safe(() => game.owner?.(tile), null);
        if (!isRealPlayerEntity(owner)) continue;
        if (isFriendlyPlayer(owner, me)) continue;

        if (!isTileSafeToBomb(x, y, blastRadius, me, intel, w, h)) continue;

        let landDensity = 1;
        const sampleR = Math.max(10, Math.min(45, Math.floor(blastRadius * 0.6)));
        for (let a = 0; a < 8; a++) {
          const rx = Math.round(x + Math.cos((a * Math.PI) / 4) * sampleR);
          const ry = Math.round(y + Math.sin((a * Math.PI) / 4) * sampleR);
          if (rx >= 0 && ry >= 0 && rx < w && ry < h) {
            const rt = safe(() => game.ref(rx, ry), -1);
            if (rt >= 0 && safe(() => game.isLand?.(rt), false) && !safe(() => game.hasFallout?.(rt), false)) {
              const ro = safe(() => game.owner?.(rt), null);
              if (isRealPlayerEntity(ro) && !isFriendlyPlayer(ro, me)) {
                landDensity += 2;
              }
            }
          }
        }

        if (landDensity < 9) continue;

        const ownerTiles = num(() => owner.numTilesOwned?.(), 100);
        const score = bombType === 'MIRV'
          ? ownerTiles + landDensity * 50
          : landDensity * 10 + Math.min(50, Math.floor(ownerTiles / 200));

        candidates.push({ tile, x, y, owner, score });
      }
    }

    if (!candidates.length) return false;
    candidates.sort((a, b) => b.score - a.score);

    for (const cand of candidates.slice(0, 5)) {
      if (await launchVerifiedAutoBomb(me, cand, bombType, intel, 'Auto-Strike Land')) {
        for (const other of candidates) {
          const dx = cand.x - other.x, dy = cand.y - other.y;
          if (dx * dx + dy * dy <= blastSq) {
            AUTO_NUKE_COOLDOWN.set(other.tile, Date.now() + 24000);
          }
        }
        return true;
      }
    }
    return false;
  }

  async function runAutoBombTasks() {
    if (autoBombBusy || isNukeStrikeRunning()) return;
    if (!cfg.autoBombStructs && !cfg.autoBombLand) return;
    if (!connected() || (!BuildEvent && !CapturedNukeEvent) || safe(() => game.inSpawnPhase?.(), false)) return;
    if (Date.now() - lastAutoBombAt < 1100) return;

    const me = myPlayer();
    if (!me || readyMissilesCount(me) < 1) return;

    autoBombBusy = true;
    try {
      const intel = gatherMapIntel(me);

      if (cfg.autoBombStructs) {
        const sType = cfg.autoBombStructsType;
        if (sType === 'hydro' || sType === 'both') {
          if (await tryAutoBombStructures(me, intel, 'Hydrogen Bomb')) return;
        }
        if (sType === 'atom' || sType === 'both') {
          if (await tryAutoBombStructures(me, intel, 'Atom Bomb')) return;
        }
      }

      if (cfg.autoBombLand) {
        const lType = cfg.autoBombLandType === 'mirv'
          ? 'MIRV'
          : (cfg.autoBombLandType === 'hydro' ? 'Hydrogen Bomb' : 'Atom Bomb');
        await tryAutoBombEnemyLand(me, intel, lType);
      }
    } catch (_) {
    } finally {
      autoBombBusy = false;
    }
  }

  // ==================== Standoff Defense Posts (16..26 tiles behind Enemies/Nations/Alliances) ====================
  async function tryBorderDefensePost(me, units, borderData, token, budget) {
    const sp = getSpeedParams();
    if (!cfg.autoDefensePost || !BuildEvent) return 0;
    if (safe(() => game.config?.().isUnitDisabled?.('Defense Post'), false)) return 0;
    if (budget.actionsLeft <= 0) return 0;

    const targetFronts = borderData?.defensePostFronts || [];
    if (!targetFronts.length) return 0;

    const w = num(() => game.width(), 0);
    const h = num(() => game.height(), 0);
    const defRange = num(() => game.config?.().defensePostRange?.(), 30);
    const defRangeSq = defRange * defRange;

    const minStandoff = Math.max(14, Math.floor(defRange * 0.55));
    const maxStandoff = Math.max(minStandoff + 4, defRange - 3);
    const idealStandoff = Math.round((minStandoff + maxStandoff) * 0.5);
    const minStandoffSq = minStandoff * minStandoff;
    const maxStandoffSq = maxStandoff * maxStandoff;

    const existingPosts = units
      .filter(u => safe(() => u.type?.(), '') === 'Defense Post')
      .map(u => {
        const t = num(() => u.tile?.(), -1);
        return { tile: t, x: tileX(t), y: tileY(t) };
      })
      .filter(p => p.tile >= 0 && p.x >= 0);

    // Include in-flight pending Defense Posts so we don't stack two on the same sector
    for (const p of PENDING_ACTIONS.values()) {
      if (p.kind === 'build' && p.type === 'Defense Post' && Number.isInteger(p.tile)) {
        const px = tileX(p.tile), py = tileY(p.tile);
        if (px >= 0 && py >= 0) existingPosts.push({ tile: p.tile, x: px, y: py });
      }
    }

    const uncoveredFronts = [];
    for (let i = 0; i < targetFronts.length; i++) {
      const f = targetFronts[i];
      let covered = false;
      for (let k = 0; k < existingPosts.length; k++) {
        const p = existingPosts[k];
        const dx = f.x - p.x, dy = f.y - p.y;
        if (dx * dx + dy * dy <= defRangeSq) {
          covered = true;
          break;
        }
      }
      if (!covered) uncoveredFronts.push(f);
    }

    if (!uncoveredFronts.length) return 0;

    const candidateList = [];
    const seen = new Set();
    const rot = tick() % uncoveredFronts.length;
    const rotatedFronts = uncoveredFronts.slice(rot).concat(uncoveredFronts.slice(0, rot));

    const sampleRadii = [idealStandoff, minStandoff + 1, maxStandoff - 1];
    for (const front of rotatedFronts.slice(0, 14)) {
      for (const r of sampleRadii) {
        for (let a = 0; a < 12; a++) {
          const angle = (a * Math.PI) / 6;
          const cx = Math.round(front.x + r * Math.cos(angle));
          const cy = Math.round(front.y + r * Math.sin(angle));
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;

          const ref = safe(() => game.ref(cx, cy), -1);
          if (ref < 0 || seen.has(ref)) continue;
          seen.add(ref);

          if (!isOwned(ref, me)) continue;
          if ((COOLDOWN.get(`CD_B:${ref}`) || 0) > Date.now()) continue;
          if ((NEGATIVE.get(`B:Defense Post:${ref}`) || 0) > Date.now()) continue;

          const distSq = minFrontDistanceSqXY(cx, cy, targetFronts);
          if (distSq < minStandoffSq || distSq > maxStandoffSq) continue;

          let tooCloseToExisting = false;
          for (let k = 0; k < existingPosts.length; k++) {
            const p = existingPosts[k];
            const d2 = (cx - p.x) * (cx - p.x) + (cy - p.y) * (cy - p.y);
            if (d2 < 20 * 20) {
              tooCloseToExisting = true;
              break;
            }
          }
          if (tooCloseToExisting) continue;

          const dist = Math.sqrt(distSq);
          const score = 100 - Math.abs(dist - idealStandoff) * 3;
          candidateList.push({ ref, score });
        }
      }
    }

    if (!candidateList.length) return 0;
    candidateList.sort((a, b) => b.score - a.score);

    let probesLeft = sp.maxProbes;
    let done = 0;

    for (let i = 0; i < candidateList.length && probesLeft > 0 && budget.actionsLeft > 0; i += sp.batchSize) {
      if (!active || token !== generation || !connected()) break;

      const batch = candidateList.slice(i, i + sp.batchSize);
      probesLeft -= batch.length;

      const results = await Promise.all(batch.map(item => {
        probeCount++;
        return botActionsQuery(me, item.ref, ['Defense Post']).then(answer => answer ? ({ tile: item.ref, answer }) : null);
      }));

      if (!active || token !== generation || !connected()) break;

      for (const res of results) {
        if (budget.actionsLeft <= 0) break;
        if (!res) continue;

        const { tile, answer } = res;
        const option = answer?.buildableUnits?.find(x => x.type === 'Defense Post');
        if (!option) {
          NEGATIVE.set(`B:Defense Post:${tile}`, Date.now() + 14000);
          continue;
        }

        const rawCost = Number(option.cost);
        const cost = Number.isFinite(rawCost) && rawCost > 0 ? rawCost : 250_000;
        if (!canAffordGold(me, cost)) {
          probesLeft = 0;
          break;
        }

        // AggroBot legality check: must be new build (not upgrade) and resolved tile must be owned
        const isUpgradeSlot = option.canUpgrade !== false && option.canUpgrade !== undefined;
        const targetTile = (!isUpgradeSlot && Number.isInteger(option.canBuild))
          ? option.canBuild
          : -1;

        if (targetTile < 0 || !isOwned(targetTile, me)) {
          NEGATIVE.set(`B:Defense Post:${tile}`, Date.now() + 16000 + Math.floor(Math.random() * 4000));
          continue;
        }

        const targetDistSq = minFrontDistanceSq(targetTile, targetFronts);
        if (targetDistSq < minStandoffSq || targetDistSq > maxStandoffSq) {
          NEGATIVE.set(`B:Defense Post:${tile}`, Date.now() + 10000);
          continue;
        }

        const pendKey = `build:Defense Post:${targetTile}`;
        if (PENDING_ACTIONS.has(pendKey) || (COOLDOWN.get(`CD_B:${targetTile}`) || 0) > Date.now()) continue;

        if (emitBotIntent(new BuildEvent('Defense Post', tile))) {
          commitGoldSpend(me, cost, 'Defense Post');
          PENDING_ACTIONS.set(pendKey, {
            kind: 'build',
            type: 'Defense Post',
            tile: targetTile,
            requestTile: tile,
            ts: Date.now()
          });
          lastActionAt = Date.now();
          budget.actionsLeft--;
          actionCount++;
          done++;
          existingPosts.push({
            tile: targetTile,
            x: tileX(targetTile),
            y: tileY(targetTile)
          });
          COOLDOWN.set(`CD_B:${tile}`, Date.now() + 1200);
          COOLDOWN.set(`CD_B:${targetTile}`, Date.now() + 1200);
          refreshPanel(`Built Defense Post (~${Math.round(Math.sqrt(targetDistSq))}t behind border)`);
        }
      }
    }

    return done;
  }

  function recognizeEvents(b) {
    if (!b?.listeners || typeof b.listeners.keys !== 'function') {
      return { build: null, upgrade: null };
    }
    let build = null, upgrade = null;
    const possibleBuild = [], possibleUpgrade = [];

    for (const C of b.listeners.keys()) {
      if (typeof C !== 'function') continue;

      if (C.name === 'BuildUnitIntentEvent') build = C;
      if (C.name === 'SendUpgradeStructureIntentEvent') upgrade = C;

      try {
        const event = new C('City', 4812);
        if (event?.unit === 'City' && event?.tile === 4812) possibleBuild.push(C);
      } catch (_) {}

      try {
        const event = new C(4812, 'City', 1);
        if (event?.unitId === 4812 && event?.unitType === 'City') possibleUpgrade.push(C);
      } catch (_) {}
    }

    if (!build && possibleBuild.length >= 1) {
      build = possibleBuild.find(C => {
        try {
          const t = new C('Atom Bomb', 4812, true, 5);
          return Object.values(t || {}).includes(5) || 'rocketDirectionUp' in (t || {});
        } catch (_) { return false; }
      }) || possibleBuild[0];
    }
    if (!upgrade && possibleUpgrade.length >= 1) upgrade = possibleUpgrade[0];
    return { build, upgrade };
  }

  function discover() {
    const tags = [
      'spawn-timer',
      'build-menu',
      'control-panel',
      'unit-display',
      'game-left-sidebar',
      'game-right-sidebar'
    ];

    for (const tag of tags) {
      const el = document.querySelector(tag);
      const g = el?.game;

      if (
        !g ||
        typeof g.playerViews !== 'function' ||
        typeof g.terrainByte !== 'function' ||
        typeof g.ref !== 'function' ||
        typeof g.config !== 'function'
      ) continue;

      let b = el.eventBus;
      if (!b) {
        for (const otherTag of tags) {
          const other = document.querySelector(otherTag);
          if (other?.game === g && other.eventBus) {
            b = other.eventBus;
            break;
          }
        }
      }

      if (!b?.listeners || typeof b.listeners.keys !== 'function')
        continue;

      const { build, upgrade } = recognizeEvents(b);

      // AggroBot fix: ONLY full-reset on a genuinely new match (g !== game).
      // An EventBus rebind on the SAME match must NOT stop the bot or clear state!
      if (g !== game) {
        stop('New match detected.');
        cancelAllActiveStreams('New match detected.');
        resetSpecialFeatures();

        game = g;
        bus = b;
        BuildEvent = build;
        UpgradeEvent = upgrade;
        CapturedNukeEvent = null;
        cachedNativeBatchMode = null;
        cachedBatchCtor = null;
        cursor = 0;
        coastCursor = 0;
        unitScanCursor = 0;
        gridScanPhase = 0;
        typeRotation = 0;
        matchWasEnded = false;
        strikeLock = false;
        borderInflight = null;
        goldCommitments = [];
        PENDING_ACTIONS.clear();
        borderCache = {
          tick: -100,
          ts: 0,
          playerId: null,
          hasFronts: false,
          allBorders: [],
          borderSet: new Set(),
          coastalBorders: [],
          bbox: null,
          enemyFronts: [],
          enemyFrontsSample: [],
          defensePostFronts: []
        };

        NEGATIVE.clear();
        COOLDOWN.clear();
        COAST_CACHE.clear();
        AUTO_NUKE_COOLDOWN.clear();
        TYPE_BUILD_BACKOFF.clear();
        coopPeers.clear();
        seenCoopStrikeIds.clear();

        hookEventBus(b);
        updateButtonsUI();
        refreshPanel();
        if (cfg.coopEnabled && coopState === 'online') {
          setTimeout(sendCoopHeartbeat, 1500);
        }
      } else {
        // Same match: smoothly rebind bus if it changed, and fill any missing constructors
        if (b !== bus) {
          bus = b;
          hookEventBus(b);
        }
        if (build) BuildEvent = build;
        if (upgrade) UpgradeEvent = upgrade;
        hookEventBus(b);
      }

      const me = myPlayer();
      if (me) hookPlayerActions(me);

      return;
    }
  }

  function keepInViewport() {
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const maxX = Math.max(6, window.innerWidth - rect.width - 6);
    const maxY = Math.max(6, window.innerHeight - rect.height - 6);

    if (panel.style.left && panel.style.left !== 'auto') {
      const curX = parseFloat(panel.style.left) || 0;
      const curY = parseFloat(panel.style.top) || 0;
      panel.style.left = Math.min(Math.max(6, curX), maxX) + 'px';
      panel.style.top = Math.min(Math.max(6, curY), maxY) + 'px';
    } else if (rect.top < 6 || rect.left < 6) {
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.left = Math.min(Math.max(6, rect.left), maxX) + 'px';
      panel.style.top = Math.min(Math.max(6, rect.top), maxY) + 'px';
    }
  }

  function attachDragHandler(handleEl) {
    if (!handleEl) return;

    let dragging = false;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;

    handleEl.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('button, input, select, label')) return;

      dragging = true;
      wasDragged = false;
      startX = e.clientX;
      startY = e.clientY;

      const rect = panel.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;

      try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
      e.stopPropagation();
    });

    handleEl.addEventListener('pointermove', e => {
      if (!dragging) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!wasDragged && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        wasDragged = true;
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
        panel.style.left = initialLeft + 'px';
        panel.style.top = initialTop + 'px';
      }

      if (wasDragged) {
        const rect = panel.getBoundingClientRect();
        const maxX = Math.max(6, window.innerWidth - rect.width - 6);
        const maxY = Math.max(6, window.innerHeight - rect.height - 6);

        const nextLeft = Math.min(Math.max(6, initialLeft + dx), maxX);
        const nextTop = Math.min(Math.max(6, initialTop + dy), maxY);

        panel.style.left = nextLeft + 'px';
        panel.style.top = nextTop + 'px';

        cfg.posX = Math.round(nextLeft);
        cfg.posY = Math.round(nextTop);

        e.preventDefault();
        e.stopPropagation();
      }
    });

    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      if (wasDragged) saveCfg();
      try { handleEl.releasePointerCapture(e.pointerId); } catch (_) {}
      e.stopPropagation();
    };

    handleEl.addEventListener('pointerup', endDrag);
    handleEl.addEventListener('pointercancel', endDrag);
  }

  function scheduleViewportClamp() {
    if (resizeRafId) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = 0;
      keepInViewport();
    });
  }

  function applyMinimizeState(forceClamp = false) {
    if (!panel || !bodyWrap || !miniBar) return;

    const minChanged = lastDomState.minimized !== !!cfg.minimized;
    if (minChanged) {
      lastDomState.minimized = !!cfg.minimized;
      if (cfg.minimized) {
        bodyWrap.style.display = 'none';
        miniBar.style.display = 'flex';
        panel.classList.add('of-is-minimized');
      } else {
        bodyWrap.style.display = 'flex';
        miniBar.style.display = 'none';
        panel.classList.remove('of-is-minimized');
      }
    }

    const firingOrArmed =
      salvoArmed || smartStrikeArmed || coopStrikeArmed || warshipArmed || pickingRegionCenter ||
      activeWarshipTimer !== null || isNukeStrikeRunning();

    const nextState = firingOrArmed ? 'armed' : (active ? 'active' : 'idle');
    if (lastDomState.panelState !== nextState) {
      lastDomState.panelState = nextState;
      panel.dataset.state = nextState;
    }

    if (minChanged || forceClamp) {
      scheduleViewportClamp();
    }
  }

  function toggleMinimize() {
    cfg.minimized = !cfg.minimized;
    saveCfg();
    applyMinimizeState(true);
    refreshPanel(null, true);
  }

  function toggleTurboMode() {
    cfg.turboMode = !cfg.turboMode;
    saveCfg();
    updateButtonsUI();
    refreshPanel(cfg.turboMode ? 'Turbo Speed enabled (Safe fast cycle).' : 'Normal Speed enabled (Lag-free).');
  }

  function toggleSmartStrikeArm() {
    if (!bus) discover();
    if (bus) hookEventBus(bus);

    if (isNukeStrikeRunning()) {
      finishNukeStream('Strike cancelled.', !!activeCoopStrike);
      return;
    }

    salvoArmed = false;
    warshipArmed = false;
    coopStrikeArmed = false;
    pickingRegionCenter = false;
    smartStrikeArmed = !smartStrikeArmed;
    updateButtonsUI();
    if (smartStrikeArmed) {
      const me = myPlayer();
      const ready = readyMissilesCount(me);
      refreshPanel(`Smart Strike Armed (Silo:${ready} | +${cfg.smartExtraNukes} Atom | ${cfg.seadDelayMs}ms): Click target!`);
    } else {
      refreshPanel('Smart Strike disarmed.');
    }
  }

  function toggleSalvoArm() {
    if (!bus) discover();
    if (bus) hookEventBus(bus);

    if (isNukeStrikeRunning()) {
      finishNukeStream('Salvo stopped.', !!activeCoopStrike);
      return;
    }

    smartStrikeArmed = false;
    coopStrikeArmed = false;
    warshipArmed = false;
    pickingRegionCenter = false;
    salvoArmed = !salvoArmed;
    updateButtonsUI();
    if (salvoArmed) {
      const me = myPlayer();
      const ready = readyMissilesCount(me);
      refreshPanel(`Salvo Armed (Silo: ${ready}) · Fire 1 = ${cfg.salvoCount}`);
    } else {
      refreshPanel('Salvo disarmed.');
    }
  }

  function toggleWarshipArm() {
    if (!bus) discover();
    if (bus) hookEventBus(bus);

    if (activeWarshipTimer !== null) {
      finishWarshipStream('Fleet spawn stopped.');
      return;
    }

    salvoArmed = false;
    smartStrikeArmed = false;
    coopStrikeArmed = false;
    pickingRegionCenter = false;
    warshipArmed = !warshipArmed;
    updateButtonsUI();
    if (warshipArmed) {
      refreshPanel(`Fleet Armed: Build 1 Warship at any coast = ${cfg.warshipCount} Warships.`);
    } else {
      refreshPanel('Fleet spawner disarmed.');
    }
  }

  function togglePickRegionCenter() {
    const me = myPlayer();
    if (me) hookPlayerActions(me);
    if (!bus) discover();
    if (bus) hookEventBus(bus);

    pickingRegionCenter = !pickingRegionCenter;
    if (pickingRegionCenter) {
      salvoArmed = false;
      smartStrikeArmed = false;
      coopStrikeArmed = false;
      warshipArmed = false;
      refreshPanel('Click any tile on your territory in the map to set Region Center.');
    } else {
      refreshPanel('Region pick cancelled.');
    }
    updateButtonsUI();
  }

  function toggleCoopConnect() {
    if (cfg.coopEnabled) {
      cfg.coopEnabled = false;
      saveCfg();
      disconnectCoop(false);
    } else {
      const codeVal = String(coopRoomInput ? coopRoomInput.value : cfg.coopRoom || '').trim();
      if (!codeVal) {
        refreshPanel('Type a shared Room Code first (e.g. squad1).');
        if (coopRoomInput) coopRoomInput.focus();
        return;
      }
      cfg.coopRoom = codeVal;
      cfg.coopEnabled = true;
      saveCfg();
      connectCoop();
    }
  }

  function toggleCoopStrikeArm() {
    if (!bus) discover();
    if (bus) hookEventBus(bus);

    if (isNukeStrikeRunning()) {
      finishNukeStream('Co-op Strike cancelled.', true);
      return;
    }

    if (!cfg.coopEnabled || coopState !== 'online') {
      refreshPanel('Join a Co-op Room first!');
      return;
    }

    const peers = getOnlineCoopPeers();
    if (!peers.length) {
      refreshPanel('No ally online in room yet (both must be in same match).');
      return;
    }

    salvoArmed = false;
    warshipArmed = false;
    smartStrikeArmed = false;
    pickingRegionCenter = false;
    coopStrikeArmed = !coopStrikeArmed;
    updateButtonsUI();

    if (coopStrikeArmed) {
      const me = myPlayer();
      const myMax = me ? Math.min(readyMissilesCount(me), Math.floor(effectiveAvailableGold(me) / ATOM_BOMB_COST)) : 0;
      const peerMax = peers.reduce((s, p) => s + Math.min(p.ready, Math.floor(p.availGold / ATOM_BOMB_COST)), 0);
      refreshPanel(`Co-op Strike Armed (${peers.length + 1}P · Team Max: ${myMax + peerMax} Atom): Click target!`);
    } else {
      refreshPanel('Co-op Strike disarmed.');
    }
  }

  function setBtnContent(btn, iconSvg, text) {
    if (!btn) return;
    const htmlKey = `${iconSvg}|${text}`;
    if (btn._htmlKey === htmlKey) return;
    btn._htmlKey = htmlKey;
    btn.innerHTML = `${iconSvg}<span>${text}</span>`;
  }

  function syncBtn(btn, iconSvg, text, variant, pressed = null, disabled = null) {
    if (!btn) return;
    setBtnContent(btn, iconSvg, text);
    if (btn.dataset.variant !== variant) btn.dataset.variant = variant;
    if (pressed !== null) {
      const pStr = String(!!pressed);
      if (btn.getAttribute('aria-pressed') !== pStr) btn.setAttribute('aria-pressed', pStr);
    }
    if (disabled !== null && btn.disabled !== !!disabled) {
      btn.disabled = !!disabled;
    }
  }

  function syncMiniBtn(btn, iconSvg, variant, pressed, visible = true) {
    if (!btn) return;
    const nextDisp = visible ? '' : 'none';
    if (btn.style.display !== nextDisp) btn.style.display = nextDisp;
    if (!visible) return;
    if (btn._htmlKey !== iconSvg) {
      btn._htmlKey = iconSvg;
      btn.innerHTML = iconSvg;
    }
    if (btn.dataset.variant !== variant) btn.dataset.variant = variant;
    const pStr = String(!!pressed);
    if (btn.getAttribute('aria-pressed') !== pStr) btn.setAttribute('aria-pressed', pStr);
  }

  function updateButtonsUI() {
    const isFiringNukes = isNukeStrikeRunning();
    const isSpawningShips = activeWarshipTimer !== null;
    const anyArmed = smartStrikeArmed || coopStrikeArmed || salvoArmed || warshipArmed || pickingRegionCenter;
    const onlinePeers = cfg.coopEnabled && coopState === 'online' ? getOnlineCoopPeers() : [];

    if (stateBadgeEl) {
      let badgeText = 'IDLE';
      let badgeVariant = 'idle';
      if (isFiringNukes || isSpawningShips) {
        badgeText = 'FIRING';
        badgeVariant = 'danger';
      } else if (anyArmed) {
        badgeText = 'ARMED';
        badgeVariant = 'warning';
      } else if (active) {
        badgeText = cfg.turboMode ? 'TURBO' : 'ACTIVE';
        badgeVariant = 'active';
      }
      const bKey = `${badgeVariant}:${badgeText}`;
      if (lastDomState.badge !== bKey) {
        lastDomState.badge = bKey;
        stateBadgeEl.dataset.variant = badgeVariant;
        stateBadgeEl.innerHTML = `<span class="of-dot" aria-hidden="true"></span><span>${badgeText}</span>`;
      }
    }

    if (smartStrikeBtn) {
      if (isFiringNukes) {
        syncBtn(smartStrikeBtn, SVG_ICONS.stop, 'Stop Strike', 'danger-solid', true);
      } else if (smartStrikeArmed) {
        syncBtn(smartStrikeBtn, SVG_ICONS.flame, 'Click Target', 'danger-pulse', true);
      } else {
        syncBtn(smartStrikeBtn, SVG_ICONS.crosshair, 'Arm Smart', 'amber', false);
      }
    }

    if (coopToggleBtn) {
      let cText = 'Join', cVar = 'purple';
      if (cfg.coopEnabled && coopState === 'online') { cText = 'Leave'; cVar = 'green-active'; }
      else if (cfg.coopEnabled && coopState === 'connecting') { cText = 'Sync...'; cVar = 'amber'; }
      else if (coopState === 'error') { cText = 'Retry'; cVar = 'danger-subtle'; }
      if (coopToggleBtn.textContent !== cText) coopToggleBtn.textContent = cText;
      if (coopToggleBtn.dataset.variant !== cVar) coopToggleBtn.dataset.variant = cVar;
    }

    if (coopStrikeBtn) {
      if (isFiringNukes && activeCoopStrike) {
        syncBtn(coopStrikeBtn, SVG_ICONS.stop, 'Stop Co-op', 'danger-solid', true, false);
      } else if (coopStrikeArmed) {
        syncBtn(coopStrikeBtn, SVG_ICONS.flame, 'Click Target (Co-op)', 'danger-pulse', true, false);
      } else {
        const hasPeers = onlinePeers.length > 0;
        syncBtn(
          coopStrikeBtn,
          SVG_ICONS.users,
          hasPeers ? `Arm Co-op (${onlinePeers.length + 1}P)` : 'Arm Co-op',
          hasPeers ? 'purple' : 'slate',
          false,
          !(cfg.coopEnabled && coopState === 'online' && hasPeers)
        );
      }
    }

    if (salvoBtn) {
      if (activeSalvoTimer !== null && salvoRemaining > 0) {
        syncBtn(salvoBtn, SVG_ICONS.stop, `Stop (${salvoRemaining})`, 'danger-solid', true);
      } else if (salvoArmed) {
        syncBtn(salvoBtn, SVG_ICONS.flame, `Armed (${cfg.salvoCount})`, 'danger-pulse', true);
      } else {
        syncBtn(salvoBtn, SVG_ICONS.rocket, `Arm (${cfg.salvoCount})`, 'slate', false);
      }
    }

    if (warshipBtn) {
      if (isSpawningShips) {
        syncBtn(warshipBtn, SVG_ICONS.stop, `Stop (${warshipRemaining})`, 'danger-solid', true);
      } else if (warshipArmed) {
        syncBtn(warshipBtn, SVG_ICONS.flame, `Click Coast (${cfg.warshipCount})`, 'cyan-pulse', true);
      } else {
        syncBtn(warshipBtn, SVG_ICONS.anchor, 'Arm Fleet', 'cyan', false);
      }
    }

    if (regionPickBtn) {
      if (pickingRegionCenter) {
        syncBtn(regionPickBtn, SVG_ICONS.crosshair, 'Click Map...', 'amber');
      } else if (regionCenter) {
        syncBtn(regionPickBtn, SVG_ICONS.pin, `(${regionCenter.x},${regionCenter.y})`, 'cyan-outline');
      } else {
        syncBtn(regionPickBtn, SVG_ICONS.pin, 'Set Center', 'slate');
      }
    }

    if (turboBtn) {
      syncBtn(turboBtn, cfg.turboMode ? SVG_ICONS.zap : SVG_ICONS.gauge, cfg.turboMode ? 'Turbo' : 'Normal', cfg.turboMode ? 'purple' : 'slate', !!cfg.turboMode);
    }

    syncMiniBtn(miniTurboBtn, SVG_ICONS.zap, cfg.turboMode ? 'purple' : 'slate', !!cfg.turboMode, true);
    const armedSolo = smartStrikeArmed || salvoArmed || (isFiringNukes && !activeCoopStrike);
    syncMiniBtn(
      miniSmartBtn,
      isFiringNukes && !activeCoopStrike ? SVG_ICONS.stop : (smartStrikeArmed ? SVG_ICONS.flame : SVG_ICONS.crosshair),
      armedSolo ? 'danger-pulse' : 'slate',
      armedSolo,
      true
    );
    const coopMiniActive = coopStrikeArmed || (isFiringNukes && !!activeCoopStrike);
    syncMiniBtn(
      miniCoopBtn,
      activeCoopStrike ? SVG_ICONS.stop : (coopStrikeArmed ? SVG_ICONS.flame : SVG_ICONS.users),
      coopMiniActive ? 'danger-pulse' : (onlinePeers.length > 0 ? 'purple' : 'slate'),
      coopMiniActive,
      !!cfg.coopEnabled
    );
    const shipActive = warshipArmed || isSpawningShips;
    syncMiniBtn(miniShipBtn, isSpawningShips ? SVG_ICONS.stop : SVG_ICONS.anchor, shipActive ? 'cyan-pulse' : 'slate', shipActive, true);
    syncMiniBtn(miniPlayBtn, active ? SVG_ICONS.pause : SVG_ICONS.play, active ? 'green' : 'slate', active, true);

    if (startBtn) {
      syncBtn(startBtn, active ? SVG_ICONS.pause : SVG_ICONS.play, active ? 'Running' : 'Start Bot', active ? 'green-active' : 'green', active);
    }

    if (stopBtn) {
      const nextDisabled = !active && !anyArmed && !isFiringNukes && !isSpawningShips;
      if (stopBtn.disabled !== nextDisabled) stopBtn.disabled = nextDisabled;
    }

    if (extrasToggleBtn) {
      const activeExtrasCount =
        (cfg.autoBombStructs ? 1 : 0) +
        (cfg.autoBombLand ? 1 : 0) +
        (cfg.autoDefensePost ? 1 : 0) +
        (cfg.regionLockEnabled ? 1 : 0) +
        (salvoArmed ? 1 : 0);
      const eKey = `${extrasOpen}|${activeExtrasCount}`;
      if (lastDomState.extrasBtn !== eKey) {
        lastDomState.extrasBtn = eKey;
        extrasToggleBtn.setAttribute('aria-expanded', String(extrasOpen));
        extrasToggleBtn.dataset.hasActive = String(activeExtrasCount > 0);
        extrasToggleBtn.innerHTML = `
          <span class="of-acc-left">
            <span class="of-acc-chevron ${extrasOpen ? 'is-open' : ''}">${SVG_ICONS.chevronDown}</span>
            <span>Tactical & Special</span>
          </span>
          <span class="of-acc-badge ${activeExtrasCount > 0 ? 'is-on' : ''}">${activeExtrasCount > 0 ? `${activeExtrasCount} ON` : 'OFF'}</span>
        `;
      }
    }

    for (const type of TYPES) {
      const isSel = !!cfg.selected[type];
      if (structChipEls[type]) {
        structChipEls[type].classList.toggle('is-checked', isSel);
        const pStr = String(isSel);
        if (structChipEls[type].getAttribute('aria-pressed') !== pStr) {
          structChipEls[type].setAttribute('aria-pressed', pStr);
        }
      }
      if (metricPillEls[type]) {
        metricPillEls[type].classList.toggle('is-active-type', isSel);
      }
    }
    if (metricPillEls['Defense Post']) {
      metricPillEls['Defense Post'].classList.toggle('is-active-type', !!cfg.autoDefensePost);
    }

    applyMinimizeState(false);
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #of-economy-builder-only {
        --of-bg-base: rgba(10, 15, 28, 0.96);
        --of-bg-surface: #111b2e;
        --of-bg-elevated: #1b2840;
        --of-bg-input: #070d19;
        --of-text-primary: #f8fafc;
        --of-text-secondary: #cbd5e1;
        --of-text-muted: #94a3b8;
        --of-border-subtle: rgba(148, 163, 184, 0.22);
        --of-border-strong: rgba(56, 189, 248, 0.45);
        --of-radius-sm: 5px;
        --of-radius-md: 7px;
        --of-radius-lg: 11px;
        --of-transition: 140ms cubic-bezier(0.22, 1, 0.36, 1);

        position: fixed;
        z-index: 2147483647;
        width: 228px;
        max-width: calc(100vw - 10px);
        max-height: calc(100dvh - 12px);
        padding: 8px;
        background: linear-gradient(180deg, rgba(13, 20, 36, 0.97), rgba(8, 13, 24, 0.97));
        border: 1.5px solid var(--of-border-strong);
        border-radius: var(--of-radius-lg);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.76), 0 0 0 1px rgba(255, 255, 255, 0.05) inset;
        color: var(--of-text-primary);
        font: 400 11px/1.35 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        user-select: none;
        touch-action: manipulation;
        contain: layout style;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transition: border-color var(--of-transition), box-shadow var(--of-transition);
      }

      #of-economy-builder-only *,
      #of-economy-builder-only *::before,
      #of-economy-builder-only *::after {
        box-sizing: border-box;
      }

      #of-economy-builder-only svg {
        display: block;
        flex-shrink: 0;
      }

      #of-economy-builder-only[data-state="active"] {
        border-color: #22c55e;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.76), 0 0 14px rgba(34, 197, 94, 0.24);
      }

      #of-economy-builder-only[data-state="armed"] {
        border-color: #ef4444;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.78), 0 0 16px rgba(239, 68, 68, 0.36);
      }

      #of-economy-builder-only.of-is-minimized {
        width: 36px;
        padding: 5px 4px;
        border-radius: 10px;
      }

      .of-body-wrap {
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        overflow-x: hidden;
        max-height: calc(100dvh - 28px);
        overscroll-behavior: contain;
        scrollbar-width: thin;
        scrollbar-color: rgba(148, 163, 184, 0.35) transparent;
      }

      .of-body-wrap::-webkit-scrollbar {
        width: 3px;
      }

      .of-body-wrap::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.38);
        border-radius: 3px;
      }

      .of-num {
        font-variant-numeric: tabular-nums;
      }

      #of-economy-builder-only button:focus-visible,
      #of-economy-builder-only input:focus-visible,
      #of-economy-builder-only select:focus-visible {
        outline: 2px solid #38bdf8;
        outline-offset: 1px;
      }

      .of-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        padding-bottom: 5px;
        border-bottom: 1px solid var(--of-border-subtle);
        cursor: move;
        touch-action: none;
        flex-shrink: 0;
      }

      .of-brand {
        display: flex;
        align-items: center;
        gap: 4px;
        flex: 1;
        min-width: 0;
      }

      .of-grip-icon {
        color: #38bdf8;
        display: inline-flex;
        align-items: center;
        opacity: 0.9;
      }

      .of-title {
        font-weight: 700;
        font-size: 11.5px;
        letter-spacing: -0.015em;
        color: var(--of-text-primary);
        white-space: nowrap;
      }

      .of-state-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 8.5px;
        font-weight: 700;
        letter-spacing: 0.04em;
        padding: 1.5px 5px;
        border-radius: 999px;
        text-transform: uppercase;
        border: 1px solid rgba(148, 163, 184, 0.32);
        background: rgba(30, 41, 59, 0.92);
        color: var(--of-text-secondary);
        line-height: 1.15;
      }

      .of-dot {
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: #94a3b8;
        flex-shrink: 0;
      }

      .of-state-badge[data-variant="active"] {
        background: rgba(21, 128, 61, 0.32);
        border-color: #4ade80;
        color: #bbf7d0;
      }

      .of-state-badge[data-variant="active"] .of-dot {
        background: #4ade80;
        box-shadow: 0 0 6px #4ade80;
      }

      .of-state-badge[data-variant="warning"] {
        background: rgba(180, 83, 9, 0.38);
        border-color: #fbbf24;
        color: #fef08a;
      }

      .of-state-badge[data-variant="warning"] .of-dot {
        background: #fbbf24;
        box-shadow: 0 0 6px #fbbf24;
      }

      .of-state-badge[data-variant="danger"] {
        background: rgba(185, 28, 28, 0.48);
        border-color: #f87171;
        color: #fee2e2;
      }

      .of-state-badge[data-variant="danger"] .of-dot {
        background: #f87171;
        box-shadow: 0 0 6px #f87171;
      }

      .of-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-height: 24px;
        padding: 2px 6px;
        border-radius: var(--of-radius-sm);
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: var(--of-bg-elevated);
        color: var(--of-text-primary);
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 80ms ease-out, background-color var(--of-transition), border-color var(--of-transition), opacity var(--of-transition);
      }

      .of-btn:hover:not(:disabled) {
        filter: brightness(1.12);
      }

      .of-btn:active:not(:disabled) {
        transform: scale(0.96);
      }

      .of-btn:disabled {
        opacity: 0.42;
        cursor: not-allowed;
      }

      .of-icon-btn {
        width: 22px;
        height: 22px;
        min-height: 22px;
        padding: 0;
      }

      .of-btn[data-variant="green"] {
        background: linear-gradient(180deg, #16a34a, #15803d);
        border-color: #4ade80;
        color: #ffffff;
      }

      .of-btn[data-variant="green-active"] {
        background: rgba(21, 128, 61, 0.36);
        border-color: #4ade80;
        color: #bbf7d0;
      }

      .of-btn[data-variant="danger-subtle"] {
        background: rgba(127, 29, 29, 0.6);
        border-color: rgba(248, 113, 113, 0.5);
        color: #fecaca;
      }

      .of-btn[data-variant="danger-solid"] {
        background: #b91c1c;
        border-color: #fca5a5;
        color: #ffffff;
      }

      .of-btn[data-variant="danger-pulse"] {
        background: #dc2626;
        border-color: #fecaca;
        color: #ffffff;
        animation: ofPulseDanger 1.25s infinite ease-in-out;
      }

      .of-btn[data-variant="amber"] {
        background: linear-gradient(180deg, #d97706, #b45309);
        border-color: #fbbf24;
        color: #ffffff;
      }

      .of-btn[data-variant="cyan"] {
        background: linear-gradient(180deg, #0284c7, #0369a1);
        border-color: #38bdf8;
        color: #ffffff;
      }

      .of-btn[data-variant="cyan-pulse"] {
        background: #0284c7;
        border-color: #bae6fd;
        color: #ffffff;
        animation: ofPulseCyan 1.25s infinite ease-in-out;
      }

      .of-btn[data-variant="cyan-outline"] {
        background: rgba(2, 132, 199, 0.22);
        border-color: #38bdf8;
        color: #bae6fd;
      }

      .of-btn[data-variant="purple"] {
        background: linear-gradient(180deg, #7c3aed, #6d28d9);
        border-color: #c4b5fd;
        color: #ffffff;
      }

      @keyframes ofPulseDanger {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.55); }
        50% { box-shadow: 0 0 0 4px rgba(239, 68, 68, 0); }
      }

      @keyframes ofPulseCyan {
        0%, 100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.55); }
        50% { box-shadow: 0 0 0 4px rgba(56, 189, 248, 0); }
      }

      @media (prefers-reduced-motion: reduce) {
        #of-economy-builder-only *,
        .of-btn[data-variant="danger-pulse"],
        .of-btn[data-variant="cyan-pulse"] {
          animation: none !important;
          transition: none !important;
        }
      }

      .of-telemetry {
        display: grid;
        grid-template-columns: 1fr 1.18fr;
        gap: 4px;
        margin-top: 6px;
      }

      .of-stat-card {
        background: var(--of-bg-surface);
        border: 1px solid var(--of-border-subtle);
        border-radius: var(--of-radius-sm);
        padding: 3.5px 6px;
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }

      .of-stat-label {
        font-size: 8.5px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--of-text-muted);
        display: flex;
        align-items: center;
        gap: 3px;
        white-space: nowrap;
      }

      .of-stat-val {
        font-size: 11px;
        font-weight: 700;
        color: var(--of-text-primary);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .of-unit-strip {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 2.5px;
        margin-top: 4px;
      }

      .of-unit-pill {
        background: var(--of-bg-surface);
        border: 1px solid rgba(148, 163, 184, 0.16);
        border-radius: 4px;
        padding: 2.5px 1px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        transition: border-color var(--of-transition), background-color var(--of-transition);
      }

      .of-unit-pill.is-active-type {
        border-color: rgba(56, 189, 248, 0.55);
        background: rgba(2, 132, 199, 0.18);
      }

      .of-unit-pill-lbl {
        font-size: 8px;
        font-weight: 600;
        color: var(--of-text-muted);
        line-height: 1.05;
      }

      .of-unit-pill.is-active-type .of-unit-pill-lbl {
        color: #bae6fd;
      }

      .of-unit-pill-val {
        font-size: 9.5px;
        font-weight: 700;
        color: var(--of-text-primary);
        font-variant-numeric: tabular-nums;
        line-height: 1.2;
      }

      .of-card {
        border-radius: var(--of-radius-md);
        padding: 5px 6px;
        margin-top: 5px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .of-card-strike {
        background: rgba(185, 28, 28, 0.13);
        border: 1px solid rgba(248, 113, 113, 0.34);
        border-left: 2.5px solid #f59e0b;
      }

      .of-card-coop {
        background: rgba(124, 58, 237, 0.14);
        border: 1px solid rgba(167, 139, 250, 0.38);
        border-left: 2.5px solid #a78bfa;
      }

      .of-coop-meta {
        font-size: 9.5px;
        font-weight: 600;
        color: #e9d5ff;
        display: flex;
        align-items: center;
        gap: 5px;
        font-variant-numeric: tabular-nums;
        min-width: 0;
      }

      .of-coop-meta-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .of-coop-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: #64748b;
        flex-shrink: 0;
      }

      .of-coop-dot[data-status="online"] {
        background: #4ade80;
        box-shadow: 0 0 6px rgba(74, 222, 128, 0.7);
      }

      .of-coop-dot[data-status="connecting"] {
        background: #fbbf24;
      }

      .of-coop-dot[data-status="error"] {
        background: #f87171;
      }

      .of-card-fleet {
        background: rgba(2, 132, 199, 0.13);
        border: 1px solid rgba(56, 189, 248, 0.32);
        border-left: 2.5px solid #38bdf8;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }

      .of-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }

      .of-field {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }

      .of-label {
        font-size: 10px;
        font-weight: 600;
        color: var(--of-text-secondary);
        white-space: nowrap;
        cursor: pointer;
      }

      .of-input,
      .of-select {
        min-height: 22px;
        padding: 1px 5px;
        border-radius: 4px;
        border: 1px solid rgba(148, 163, 184, 0.36);
        background: var(--of-bg-input);
        color: var(--of-text-primary);
        font-size: 10px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        transition: border-color var(--of-transition);
      }

      .of-input:hover,
      .of-select:hover {
        border-color: rgba(148, 163, 184, 0.58);
      }

      .of-input {
        text-align: center;
        appearance: textfield;
        -moz-appearance: textfield;
      }

      .of-input::-webkit-outer-spin-button,
      .of-input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }

      .of-chip-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 3.5px;
        margin-top: 6px;
      }

      .of-chip {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 24px;
        padding: 2px 4px;
        border-radius: 5px;
        border: 1px solid rgba(148, 163, 184, 0.24);
        background: var(--of-bg-surface);
        color: #cbd5e1;
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
        text-align: center;
        transition: background-color var(--of-transition), border-color var(--of-transition), color var(--of-transition), transform 80ms ease;
      }

      .of-chip:hover {
        border-color: rgba(148, 163, 184, 0.48);
        color: #f8fafc;
      }

      .of-chip:active {
        transform: scale(0.95);
      }

      .of-chip.is-checked {
        background: linear-gradient(180deg, #0284c7, #0369a1);
        border-color: #38bdf8;
        color: #ffffff;
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.25);
      }

      .of-chip.of-chip-safe.is-checked {
        background: linear-gradient(180deg, #d97706, #b45309);
        border-color: #fbbf24;
        color: #ffffff;
        box-shadow: 0 0 8px rgba(251, 191, 36, 0.25);
      }

      .of-acc-btn {
        width: 100%;
        min-height: 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 2px 6px;
        margin-top: 5px;
        border: 1px dashed rgba(148, 163, 184, 0.32);
        border-radius: var(--of-radius-sm);
        background: var(--of-bg-surface);
        color: var(--of-text-secondary);
        font-size: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: border-color var(--of-transition), color var(--of-transition);
      }

      .of-acc-btn:hover {
        border-color: rgba(148, 163, 184, 0.55);
        color: var(--of-text-primary);
      }

      .of-acc-btn[data-has-active="true"] {
        border-color: rgba(74, 222, 128, 0.55);
        color: #e2e8f0;
      }

      .of-acc-left {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      .of-acc-chevron {
        display: inline-flex;
        transition: transform var(--of-transition);
        transform: rotate(-90deg);
      }

      .of-acc-chevron.is-open {
        transform: rotate(0deg);
      }

      .of-acc-badge {
        font-size: 8.5px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 999px;
        background: rgba(51, 65, 85, 0.78);
        color: var(--of-text-secondary);
      }

      .of-acc-badge.is-on {
        background: rgba(21, 128, 61, 0.38);
        color: #bbf7d0;
        border: 1px solid rgba(74, 222, 128, 0.5);
      }

      .of-extras-drawer {
        display: none;
        flex-direction: column;
        gap: 4px;
        background: var(--of-bg-surface);
        border: 1px solid var(--of-border-subtle);
        border-radius: var(--of-radius-md);
        padding: 6px;
        margin-top: 3px;
      }

      .of-check-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        min-height: 22px;
      }

      .of-check-lbl {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 10px;
        font-weight: 500;
        color: var(--of-text-secondary);
        cursor: pointer;
      }

      .of-check-lbl input[type="checkbox"] {
        width: 13px;
        height: 13px;
        margin: 0;
        accent-color: #0284c7;
        cursor: pointer;
        flex-shrink: 0;
      }

      .of-status-bar {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 4px 6px;
        margin-top: 5px;
        background: var(--of-bg-input);
        border: 1px solid var(--of-border-subtle);
        border-radius: var(--of-radius-sm);
        font-size: 9.5px;
        line-height: 1.3;
        color: var(--of-text-secondary);
        overflow-wrap: anywhere;
      }

      .of-status-icon {
        color: #38bdf8;
        display: inline-flex;
        flex-shrink: 0;
      }

      .of-mini-dock {
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 3.5px;
      }

      .of-mini-btn {
        width: 26px;
        height: 24px;
        min-height: 24px;
        padding: 0;
        border-radius: 6px;
      }

      .of-mini-count {
        font-size: 9px;
        font-weight: 700;
        color: var(--of-text-secondary);
        font-variant-numeric: tabular-nums;
        text-align: center;
        padding: 1.5px 3px;
        background: var(--of-bg-surface);
        border-radius: 999px;
        border: 1px solid var(--of-border-subtle);
        min-width: 24px;
        line-height: 1.1;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function makeToggleChip(id, labelText, initialChecked, onChange, extraClass = '') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = id;
    btn.className = `of-chip ${extraClass} ${initialChecked ? 'is-checked' : ''}`.trim();
    btn.setAttribute('aria-pressed', String(!!initialChecked));
    btn.textContent = labelText;

    btn.addEventListener('click', () => {
      const next = !btn.classList.contains('is-checked');
      btn.classList.toggle('is-checked', next);
      btn.setAttribute('aria-pressed', String(next));
      onChange(next);
    });

    return { label: btn, cb: btn };
  }

  function isolatePanelEvents(el) {
    if (!el) return;
    const stopBubble = e => e.stopPropagation();
    for (const evName of ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel']) {
      el.addEventListener(evName, stopBubble);
    }
    for (const keyEv of ['keydown', 'keyup', 'keypress']) {
      el.addEventListener(keyEv, e => {
        if (e.target && e.target.closest && e.target.closest('input, select, textarea')) {
          e.stopPropagation();
        }
      });
    }
  }

  function makePanel() {
    if (panel || !document.body)
      return;

    injectStyles();

    panel = document.createElement('section');
    panel.id = 'of-economy-builder-only';
    panel.setAttribute('aria-label', 'OpenFront Economy and Tactical Bot Panel');
    isolatePanelEvents(panel);

    const hasSavedPos = Number.isFinite(cfg.posX) && Number.isFinite(cfg.posY);
    if (hasSavedPos) {
      panel.style.left = `${cfg.posX}px`;
      panel.style.top = `${cfg.posY}px`;
    } else {
      panel.style.right = '10px';
      panel.style.bottom = '10px';
    }

    // ==================== Vertical Column Minimized Dock ====================
    miniBar = document.createElement('div');
    miniBar.className = 'of-mini-dock';

    const miniDragHandle = document.createElement('div');
    miniDragHandle.innerHTML = SVG_ICONS.grip;
    miniDragHandle.title = 'Hold & drag to move dock';
    miniDragHandle.setAttribute('aria-label', 'Drag handle');
    miniDragHandle.style.cssText =
      'cursor:move;color:#38bdf8;padding:1px 0;touch-action:none;display:flex;align-items:center;justify-content:center;width:100%';
    attachDragHandler(miniDragHandle);

    miniPlayBtn = document.createElement('button');
    miniPlayBtn.type = 'button';
    miniPlayBtn.className = 'of-btn of-mini-btn';
    miniPlayBtn.title = 'Start / Stop Builder';
    miniPlayBtn.setAttribute('aria-label', 'Toggle Builder');
    miniPlayBtn.addEventListener('click', () => {
      if (active) stop('Stopped');
      else startBot();
    });

    miniTurboBtn = document.createElement('button');
    miniTurboBtn.type = 'button';
    miniTurboBtn.className = 'of-btn of-mini-btn';
    miniTurboBtn.title = 'Toggle Turbo Speed';
    miniTurboBtn.setAttribute('aria-label', 'Toggle Turbo Speed');
    miniTurboBtn.addEventListener('click', toggleTurboMode);

    miniSmartBtn = document.createElement('button');
    miniSmartBtn.type = 'button';
    miniSmartBtn.className = 'of-btn of-mini-btn';
    miniSmartBtn.title = 'Arm / Stop Smart H-Strike (SEAD + Extra + H-Bomb)';
    miniSmartBtn.setAttribute('aria-label', 'Arm Smart Strike');
    miniSmartBtn.addEventListener('click', toggleSmartStrikeArm);

    miniCoopBtn = document.createElement('button');
    miniCoopBtn.type = 'button';
    miniCoopBtn.className = 'of-btn of-mini-btn';
    miniCoopBtn.title = 'Arm / Stop Co-op Smart Strike';
    miniCoopBtn.setAttribute('aria-label', 'Arm Co-op Strike');
    miniCoopBtn.style.display = 'none';
    miniCoopBtn.addEventListener('click', toggleCoopStrikeArm);

    miniShipBtn = document.createElement('button');
    miniShipBtn.type = 'button';
    miniShipBtn.className = 'of-btn of-mini-btn';
    miniShipBtn.title = 'Arm / Stop Warship Spawner';
    miniShipBtn.setAttribute('aria-label', 'Arm Warship Fleet');
    miniShipBtn.addEventListener('click', toggleWarshipArm);

    miniCountSpan = document.createElement('div');
    miniCountSpan.className = 'of-mini-count';
    miniCountSpan.textContent = '0';
    miniCountSpan.title = 'Total Bot Actions Executed';

    const miniExpandBtn = document.createElement('button');
    miniExpandBtn.type = 'button';
    miniExpandBtn.className = 'of-btn of-mini-btn';
    miniExpandBtn.innerHTML = SVG_ICONS.expand;
    miniExpandBtn.title = 'Expand Panel';
    miniExpandBtn.setAttribute('aria-label', 'Expand Panel');
    miniExpandBtn.addEventListener('click', toggleMinimize);

    miniBar.append(miniDragHandle, miniPlayBtn, miniTurboBtn, miniSmartBtn, miniCoopBtn, miniShipBtn, miniCountSpan, miniExpandBtn);
    panel.appendChild(miniBar);

    // ==================== Full Panel Body ====================
    bodyWrap = document.createElement('div');
    bodyWrap.className = 'of-body-wrap';

    // 1. Header Bar
    const header = document.createElement('div');
    header.className = 'of-header';
    header.title = 'Hold & drag to reposition HUD';

    const brand = document.createElement('div');
    brand.className = 'of-brand';

    const gripSpan = document.createElement('span');
    gripSpan.className = 'of-grip-icon';
    gripSpan.innerHTML = SVG_ICONS.grip;

    const title = document.createElement('span');
    title.className = 'of-title';
    title.textContent = 'OF v5.3.1';

    stateBadgeEl = document.createElement('span');
    stateBadgeEl.className = 'of-state-badge';
    stateBadgeEl.textContent = 'IDLE';

    brand.append(gripSpan, title, stateBadgeEl);
    attachDragHandler(header);

    const headerActions = document.createElement('div');
    headerActions.style.cssText = 'display:flex;gap:3px;align-items:center';

    turboBtn = document.createElement('button');
    turboBtn.type = 'button';
    turboBtn.className = 'of-btn';
    turboBtn.style.cssText = 'min-height:20px;padding:1px 5px;font-size:9.5px';
    turboBtn.title = 'Switch between Normal (lag-free) and Turbo build speed';
    turboBtn.addEventListener('click', toggleTurboMode);

    const minBtn = document.createElement('button');
    minBtn.type = 'button';
    minBtn.className = 'of-btn of-icon-btn';
    minBtn.style.cssText = 'width:20px;height:20px;min-height:20px';
    minBtn.innerHTML = SVG_ICONS.minimize;
    minBtn.title = 'Minimize to floating dock';
    minBtn.setAttribute('aria-label', 'Minimize Panel');
    minBtn.addEventListener('click', toggleMinimize);

    headerActions.append(turboBtn, minBtn);
    header.append(brand, headerActions);
    bodyWrap.appendChild(header);

    // 2. Live Telemetry Strip (Gold & Silo Readiness + 6-Structure Counter Grid)
    const telemetryGrid = document.createElement('div');
    telemetryGrid.className = 'of-telemetry';

    const goldCard = document.createElement('div');
    goldCard.className = 'of-stat-card';
    const goldLbl = document.createElement('span');
    goldLbl.className = 'of-stat-label';
    goldLbl.innerHTML = `${SVG_ICONS.coins}<span>Gold</span>`;
    goldValEl = document.createElement('span');
    goldValEl.className = 'of-stat-val';
    goldValEl.textContent = '—';
    goldCard.append(goldLbl, goldValEl);

    const nukeCard = document.createElement('div');
    nukeCard.className = 'of-stat-card';
    const nukeLbl = document.createElement('span');
    nukeLbl.className = 'of-stat-label';
    nukeLbl.innerHTML = `${SVG_ICONS.crosshair}<span>Silo / Max</span>`;
    nukeValEl = document.createElement('span');
    nukeValEl.className = 'of-stat-val';
    nukeValEl.textContent = '0 / 0';
    nukeCard.append(nukeLbl, nukeValEl);

    telemetryGrid.append(goldCard, nukeCard);
    bodyWrap.appendChild(telemetryGrid);

    const unitStrip = document.createElement('div');
    unitStrip.className = 'of-unit-strip';
    const pillShortLabels = {
      'City': 'City',
      'Factory': 'Fac',
      'Port': 'Port',
      'SAM Launcher': 'SAM',
      'Missile Silo': 'Silo',
      'Defense Post': 'Def'
    };
    for (const t of [...TYPES, 'Defense Post']) {
      const pill = document.createElement('div');
      pill.className = 'of-unit-pill';
      const lbl = document.createElement('span');
      lbl.className = 'of-unit-pill-lbl';
      lbl.textContent = pillShortLabels[t];
      const val = document.createElement('span');
      val.className = 'of-unit-pill-val';
      val.textContent = '0';
      pill.append(lbl, val);
      metricPillEls[t] = pill;
      pill._valEl = val;
      unitStrip.appendChild(pill);
    }
    bodyWrap.appendChild(unitStrip);

    // 3. Smart H-Strike Card (+Atom, 5M Wait, Arc & Arm Button)
    const smartBox = document.createElement('div');
    smartBox.className = 'of-card of-card-strike';

    const smartTopRow = document.createElement('div');
    smartTopRow.className = 'of-row';

    const extraWrap = document.createElement('div');
    extraWrap.className = 'of-field';
    const extraLabel = document.createElement('label');
    extraLabel.className = 'of-label';
    extraLabel.htmlFor = 'of-smart-extra-input';
    extraLabel.textContent = '+Atom:';
    extraLabel.style.color = '#fecaca';

    const extraInput = document.createElement('input');
    extraInput.id = 'of-smart-extra-input';
    extraInput.className = 'of-input';
    extraInput.type = 'number';
    extraInput.inputMode = 'numeric';
    extraInput.min = '0';
    extraInput.step = '5';
    extraInput.title = 'Extra 750K Atom Bombs added on top of calculated SAM requirement';
    extraInput.value = String(cfg.smartExtraNukes || 0);
    extraInput.style.width = '40px';
    extraInput.addEventListener('input', () => {
      cfg.smartExtraNukes = Math.max(0, Math.floor(Number(extraInput.value) || 0));
      saveCfg();
    });
    extraWrap.append(extraLabel, extraInput);

    const delayWrap = document.createElement('div');
    delayWrap.className = 'of-field';
    const delayLabel = document.createElement('label');
    delayLabel.className = 'of-label';
    delayLabel.htmlFor = 'of-sead-delay-input';
    delayLabel.textContent = 'Wait:';
    delayLabel.style.color = '#fed7aa';

    const delayInput = document.createElement('input');
    delayInput.id = 'of-sead-delay-input';
    delayInput.className = 'of-input';
    delayInput.type = 'number';
    delayInput.inputMode = 'numeric';
    delayInput.min = '200';
    delayInput.max = '10000';
    delayInput.step = '200';
    delayInput.title = 'Delay in ms before launching 5M Hydrogen Bomb (Default: 1500ms)';
    delayInput.value = String(cfg.seadDelayMs || 1500);
    delayInput.style.width = '48px';
    delayInput.addEventListener('change', () => {
      cfg.seadDelayMs = Math.max(200, Number(delayInput.value) || 1500);
      saveCfg();
      refreshPanel(`5M H-Bomb Delay set to ${cfg.seadDelayMs}ms`);
    });
    delayWrap.append(delayLabel, delayInput);

    smartTopRow.append(extraWrap, delayWrap);

    const smartBottomRow = document.createElement('div');
    smartBottomRow.className = 'of-row';

    arcSelect = document.createElement('select');
    arcSelect.id = 'of-arc-select';
    arcSelect.className = 'of-select';
    arcSelect.setAttribute('aria-label', 'Nuke Trajectory Arc Direction');
    arcSelect.title = 'Nuke Trajectory Arc Direction';

    for (const [val, txt] of [
      ['auto', 'Arc: Auto'],
      ['up', 'Arc: Up'],
      ['down', 'Arc: Down'],
      ['mix', 'Arc: Mix']
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = txt;
      if (cfg.salvoArc === val) opt.selected = true;
      arcSelect.appendChild(opt);
    }

    arcSelect.addEventListener('change', () => {
      cfg.salvoArc = arcSelect.value;
      saveCfg();
      refreshPanel(`Trajectory set to ${arcSelect.options[arcSelect.selectedIndex].text}`);
    });

    smartStrikeBtn = document.createElement('button');
    smartStrikeBtn.type = 'button';
    smartStrikeBtn.className = 'of-btn';
    smartStrikeBtn.style.flex = '1';
    smartStrikeBtn.title = 'Arm Smart H-Strike: Calculates optimal covering SAMs + Extra Atom Bombs, waits for 5M Delay, then fires 1 Hydrogen Bomb';
    smartStrikeBtn.addEventListener('click', toggleSmartStrikeArm);

    smartBottomRow.append(arcSelect, smartStrikeBtn);
    smartBox.append(smartTopRow, smartBottomRow);
    bodyWrap.appendChild(smartBox);

    // 3b. Co-op Smart Nuke Sync Card
    const coopBox = document.createElement('div');
    coopBox.className = 'of-card of-card-coop';

    const coopTopRow = document.createElement('div');
    coopTopRow.className = 'of-row';

    const roomField = document.createElement('div');
    roomField.className = 'of-field';
    roomField.style.cssText = 'flex:1;min-width:0';

    const roomLbl = document.createElement('label');
    roomLbl.className = 'of-label';
    roomLbl.htmlFor = 'of-coop-room-input';
    roomLbl.style.color = '#ddd6fe';
    roomLbl.textContent = 'Room:';

    coopRoomInput = document.createElement('input');
    coopRoomInput.id = 'of-coop-room-input';
    coopRoomInput.className = 'of-input';
    coopRoomInput.type = 'text';
    coopRoomInput.maxLength = 24;
    coopRoomInput.placeholder = 'squad1';
    coopRoomInput.title = 'Enter the exact same Room Code as your friend to sync Smart Nukes';
    coopRoomInput.value = cfg.coopRoom || '';
    coopRoomInput.style.cssText = 'flex:1;min-width:0;width:100%;max-width:120px;text-align:left;padding:1px 5px';
    coopRoomInput.addEventListener('change', () => {
      const nextCode = coopRoomInput.value.trim();
      if (nextCode !== cfg.coopRoom) {
        cfg.coopRoom = nextCode;
        saveCfg();
        if (cfg.coopEnabled) {
          if (nextCode) connectCoop();
          else disconnectCoop(false);
        }
      }
    });

    roomField.append(roomLbl, coopRoomInput);

    coopToggleBtn = document.createElement('button');
    coopToggleBtn.type = 'button';
    coopToggleBtn.className = 'of-btn';
    coopToggleBtn.style.cssText = 'min-height:22px;padding:1px 7px;font-size:10px';
    coopToggleBtn.title = 'Connect or disconnect from Co-op Sync Room';
    coopToggleBtn.addEventListener('click', toggleCoopConnect);

    coopTopRow.append(roomField, coopToggleBtn);

    coopInfoEl = document.createElement('div');
    coopInfoEl.className = 'of-coop-meta';
    coopDotEl = document.createElement('span');
    coopDotEl.className = 'of-coop-dot';
    coopDotEl.setAttribute('aria-hidden', 'true');
    coopTextEl = document.createElement('span');
    coopTextEl.className = 'of-coop-meta-text';
    coopTextEl.textContent = 'Co-op: Offline · Enter shared room';
    coopInfoEl.append(coopDotEl, coopTextEl);

    coopStrikeBtn = document.createElement('button');
    coopStrikeBtn.type = 'button';
    coopStrikeBtn.className = 'of-btn';
    coopStrikeBtn.style.width = '100%';
    coopStrikeBtn.title = 'Arm Co-op Smart Strike: Combines your + ally silos & gold, splits Atom Bombs evenly, fires in sync, then drops H-Bomb';
    coopStrikeBtn.addEventListener('click', toggleCoopStrikeArm);

    coopBox.append(coopTopRow, coopInfoEl, coopStrikeBtn);
    bodyWrap.appendChild(coopBox);

    // 4. Warship Fleet Spawner Card
    const shipBox = document.createElement('div');
    shipBox.className = 'of-card of-card-fleet';

    const shipField = document.createElement('div');
    shipField.className = 'of-field';

    const shipLabel = document.createElement('label');
    shipLabel.className = 'of-label';
    shipLabel.htmlFor = 'of-warship-count-input';
    shipLabel.style.color = '#bae6fd';
    shipLabel.textContent = 'Ships:';

    const shipInput = document.createElement('input');
    shipInput.id = 'of-warship-count-input';
    shipInput.className = 'of-input';
    shipInput.type = 'number';
    shipInput.inputMode = 'numeric';
    shipInput.min = '1';
    shipInput.step = '5';
    shipInput.title = 'Number of Warships to spawn at clicked coastal spot';
    shipInput.value = String(cfg.warshipCount);
    shipInput.style.width = '42px';

    shipInput.addEventListener('input', () => {
      cfg.warshipCount = Math.max(1, Math.floor(Number(shipInput.value) || 10));
      saveCfg();
      updateButtonsUI();
    });

    shipField.append(shipLabel, shipInput);

    warshipBtn = document.createElement('button');
    warshipBtn.type = 'button';
    warshipBtn.className = 'of-btn';
    warshipBtn.style.flex = '1';
    warshipBtn.title = 'Arm Fleet Spawner, then build 1 Warship at your desired coastal spot';
    warshipBtn.addEventListener('click', toggleWarshipArm);

    shipBox.append(shipField, warshipBtn);
    bodyWrap.appendChild(shipBox);

    // 5. Direct Button Toggles (Structures & Safe Zone without tick icons)
    const chipGrid = document.createElement('div');
    chipGrid.className = 'of-chip-grid';

    for (const type of TYPES) {
      const chipId = `of-chip-${type.toLowerCase().replace(/\s+/g, '-')}`;
      const { label } = makeToggleChip(chipId, LABELS[type], !!cfg.selected[type], checked => {
        cfg.selected[type] = checked;
        TYPE_BUILD_BACKOFF.delete(type);
        saveCfg();
        updateButtonsUI();
      });
      structChipEls[type] = label;
      chipGrid.appendChild(label);
    }

    const { label: safeChip } = makeToggleChip(
      'of-chip-safe-interior',
      'Safe Zone',
      !!cfg.safeInterior,
      checked => {
        cfg.safeInterior = checked;
        saveCfg();
      },
      'of-chip-safe'
    );
    safeChip.title = 'Build deep inside territory, away from hostile enemy borders';
    chipGrid.appendChild(safeChip);
    bodyWrap.appendChild(chipGrid);

    // 6. Mode & Economy Controls (Build, Upgrade, Multiplier, Persistent Label Reserve Gold)
    const modeRow = document.createElement('div');
    modeRow.className = 'of-row';
    modeRow.style.marginTop = '4px';

    const modeChecksWrap = document.createElement('div');
    modeChecksWrap.style.cssText = 'display:flex;gap:6px;align-items:center';

    for (const [key, labelText] of [
      ['build', 'Build'],
      ['upgrade', 'Upgrade']
    ]) {
      const lbl = document.createElement('label');
      lbl.className = 'of-check-lbl';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = key === 'build' ? cfg.allowBuild : cfg.allowUpgrade;
      cb.addEventListener('change', () => {
        if (key === 'build') cfg.allowBuild = cb.checked;
        else cfg.allowUpgrade = cb.checked;
        saveCfg();
      });
      lbl.append(cb, document.createTextNode(labelText));
      modeChecksWrap.appendChild(lbl);
    }

    const multWrap = document.createElement('div');
    multWrap.className = 'of-field';

    const multLbl = document.createElement('label');
    multLbl.className = 'of-label';
    multLbl.htmlFor = 'of-mult-select';
    multLbl.textContent = 'Mult:';

    multSelect = document.createElement('select');
    multSelect.id = 'of-mult-select';
    multSelect.className = 'of-select';

    for (const val of [1, 5, 10, 50]) {
      const opt = document.createElement('option');
      opt.value = String(val);
      opt.textContent = `${val}×`;
      if (cfg.upgradeMultiplier === val) opt.selected = true;
      multSelect.appendChild(opt);
    }

    multSelect.addEventListener('change', () => {
      cfg.upgradeMultiplier = Number(multSelect.value) || 1;
      saveCfg();
      refreshPanel(`Upgrade Multiplier set to ${cfg.upgradeMultiplier}×`);
    });

    multWrap.append(multLbl, multSelect);
    modeRow.append(modeChecksWrap, multWrap);
    bodyWrap.appendChild(modeRow);

    // Reserve Gold with persistent visible label
    const reserveRow = document.createElement('div');
    reserveRow.className = 'of-row';
    reserveRow.style.marginTop = '4px';

    const reserveLbl = document.createElement('label');
    reserveLbl.className = 'of-label';
    reserveLbl.htmlFor = 'of-reserve-gold-input';
    reserveLbl.textContent = 'Reserve Gold:';

    const reserveInput = document.createElement('input');
    reserveInput.id = 'of-reserve-gold-input';
    reserveInput.className = 'of-input';
    reserveInput.type = 'number';
    reserveInput.inputMode = 'numeric';
    reserveInput.min = '0';
    reserveInput.step = '500000';
    reserveInput.placeholder = '0';
    reserveInput.title = 'Minimum Gold to preserve in treasury';
    reserveInput.value = cfg.reserveGold ? String(cfg.reserveGold) : '0';
    reserveInput.style.width = '98px';

    reserveInput.addEventListener('change', () => {
      cfg.reserveGold = Math.max(0, Number(reserveInput.value) || 0);
      saveCfg();
      refreshPanel(`Reserve Gold set to ${formatGold(cfg.reserveGold)}`);
    });

    reserveRow.append(reserveLbl, reserveInput);
    bodyWrap.appendChild(reserveRow);

    // 7. Collapsible Special Features Accordion
    extrasToggleBtn = document.createElement('button');
    extrasToggleBtn.type = 'button';
    extrasToggleBtn.className = 'of-acc-btn';

    extrasWrap = document.createElement('div');
    extrasWrap.className = 'of-extras-drawer';

    // Special 1: Region Lock
    const regionRow = document.createElement('div');
    regionRow.className = 'of-check-row';

    const regionLbl = document.createElement('label');
    regionLbl.className = 'of-check-lbl';
    regionLbl.title = 'Only build & upgrade structures inside the selected circle (Defense Posts still build on borders)';

    cbRegionLock = document.createElement('input');
    cbRegionLock.type = 'checkbox';
    cbRegionLock.checked = !!cfg.regionLockEnabled;
    cbRegionLock.addEventListener('change', () => {
      if (cbRegionLock.checked && !regionCenter) {
        cbRegionLock.checked = false;
        togglePickRegionCenter();
        return;
      }
      cfg.regionLockEnabled = cbRegionLock.checked;
      updateButtonsUI();
      refreshPanel(cfg.regionLockEnabled ? 'Region Lock: ON' : 'Region Lock: OFF');
    });
    regionLbl.append(cbRegionLock, document.createTextNode('Region Lock'));

    const regionRight = document.createElement('div');
    regionRight.className = 'of-field';

    regionPickBtn = document.createElement('button');
    regionPickBtn.type = 'button';
    regionPickBtn.className = 'of-btn';
    regionPickBtn.style.cssText = 'min-height:20px;padding:1px 5px;font-size:9.5px';
    regionPickBtn.title = 'Click here, then click any tile on your map to set the Region Center';
    regionPickBtn.addEventListener('click', togglePickRegionCenter);

    const radInput = document.createElement('input');
    radInput.className = 'of-input';
    radInput.type = 'number';
    radInput.inputMode = 'numeric';
    radInput.min = '20';
    radInput.max = '400';
    radInput.step = '10';
    radInput.setAttribute('aria-label', 'Region Radius in tiles');
    radInput.title = 'Region Radius (in tiles)';
    radInput.value = String(cfg.regionRadius || 80);
    radInput.style.width = '38px';
    radInput.addEventListener('change', () => {
      cfg.regionRadius = Math.max(15, Number(radInput.value) || 80);
      saveCfg();
      refreshPanel(`Region Radius: ${cfg.regionRadius} tiles`);
    });

    regionRight.append(regionPickBtn, radInput);
    regionRow.append(regionLbl, regionRight);
    extrasWrap.appendChild(regionRow);

    // Special 2: Auto-Bomb Unprotected Enemy Structures
    const structRow = document.createElement('div');
    structRow.className = 'of-check-row';

    const structLbl = document.createElement('label');
    structLbl.className = 'of-check-lbl';
    structLbl.title = 'Automatically bombs enemy structures outside SAM cover';

    cbAutoStruct = document.createElement('input');
    cbAutoStruct.type = 'checkbox';
    cbAutoStruct.checked = !!cfg.autoBombStructs;
    cbAutoStruct.addEventListener('change', () => {
      cfg.autoBombStructs = cbAutoStruct.checked;
      updateButtonsUI();
      refreshPanel(cbAutoStruct.checked ? 'Auto-Bomb Structs: ON' : 'Auto-Bomb Structs: OFF');
    });
    structLbl.append(cbAutoStruct, document.createTextNode('Auto-Bomb Structs'));

    const structTypeSelect = document.createElement('select');
    structTypeSelect.className = 'of-select';
    structTypeSelect.setAttribute('aria-label', 'Auto-Bomb Structures Warhead Type');
    for (const [v, t] of [
      ['atom', 'Atom'],
      ['hydro', 'H-Bomb'],
      ['both', 'Both']
    ]) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      if (cfg.autoBombStructsType === v) o.selected = true;
      structTypeSelect.appendChild(o);
    }
    structTypeSelect.addEventListener('change', () => {
      cfg.autoBombStructsType = structTypeSelect.value;
      saveCfg();
    });

    structRow.append(structLbl, structTypeSelect);
    extrasWrap.appendChild(structRow);

    // Special 3: Auto-Bomb Unprotected Enemy Land
    const landRow = document.createElement('div');
    landRow.className = 'of-check-row';

    const landLbl = document.createElement('label');
    landLbl.className = 'of-check-lbl';
    landLbl.title = 'Automatically bombs unprotected enemy territory outside SAM cover';

    cbAutoLand = document.createElement('input');
    cbAutoLand.type = 'checkbox';
    cbAutoLand.checked = !!cfg.autoBombLand;
    cbAutoLand.addEventListener('change', () => {
      cfg.autoBombLand = cbAutoLand.checked;
      updateButtonsUI();
      refreshPanel(cbAutoLand.checked ? 'Auto-Bomb Enemy Land: ON' : 'Auto-Bomb Enemy Land: OFF');
    });
    landLbl.append(cbAutoLand, document.createTextNode('Auto-Bomb Land'));

    const landTypeSelect = document.createElement('select');
    landTypeSelect.className = 'of-select';
    landTypeSelect.setAttribute('aria-label', 'Auto-Bomb Land Warhead Type');
    for (const [v, t] of [
      ['atom', 'Atom'],
      ['hydro', 'H-Bomb'],
      ['mirv', 'MIRV']
    ]) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      if (cfg.autoBombLandType === v) o.selected = true;
      landTypeSelect.appendChild(o);
    }
    landTypeSelect.addEventListener('change', () => {
      cfg.autoBombLandType = landTypeSelect.value;
      saveCfg();
    });

    landRow.append(landLbl, landTypeSelect);
    extrasWrap.appendChild(landRow);

    // Special 4: Auto-Build Standoff Defense Posts
    const defRow = document.createElement('div');
    defRow.className = 'of-check-row';
    const defLbl = document.createElement('label');
    defLbl.className = 'of-check-lbl';
    defLbl.title = 'Builds Defense Posts 16-26 tiles behind borders with Enemies, Nations & Alliances (Ignores Teammates & Tribes)';

    cbAutoDef = document.createElement('input');
    cbAutoDef.type = 'checkbox';
    cbAutoDef.checked = !!cfg.autoDefensePost;
    cbAutoDef.addEventListener('change', () => {
      cfg.autoDefensePost = cbAutoDef.checked;
      updateButtonsUI();
      refreshPanel(cbAutoDef.checked ? 'Standoff Defense Posts: ON' : 'Standoff Defense Posts: OFF');
    });
    defLbl.append(cbAutoDef, document.createTextNode('Standoff Def Posts'));
    defRow.appendChild(defLbl);
    extrasWrap.appendChild(defRow);

    // Special 5: Manual Fixed-Count Salvo
    const salvoExtraRow = document.createElement('div');
    salvoExtraRow.className = 'of-check-row';

    const salvoField = document.createElement('div');
    salvoField.className = 'of-field';

    const salvoLbl = document.createElement('label');
    salvoLbl.className = 'of-label';
    salvoLbl.htmlFor = 'of-salvo-count-input';
    salvoLbl.textContent = 'Salvo:';

    const salvoInput = document.createElement('input');
    salvoInput.id = 'of-salvo-count-input';
    salvoInput.className = 'of-input';
    salvoInput.type = 'number';
    salvoInput.inputMode = 'numeric';
    salvoInput.min = '1';
    salvoInput.step = '50';
    salvoInput.title = 'Manual Salvo Total Nuke Count';
    salvoInput.value = String(cfg.salvoCount);
    salvoInput.style.width = '46px';

    salvoInput.addEventListener('input', () => {
      cfg.salvoCount = Math.max(1, Math.floor(Number(salvoInput.value) || 201));
      saveCfg();
      updateButtonsUI();
    });

    salvoField.append(salvoLbl, salvoInput);

    salvoBtn = document.createElement('button');
    salvoBtn.type = 'button';
    salvoBtn.className = 'of-btn';
    salvoBtn.style.cssText = 'flex:1;min-height:22px;font-size:10px';
    salvoBtn.title = 'Arm fixed-count Nuke Salvo';
    salvoBtn.addEventListener('click', toggleSalvoArm);

    salvoExtraRow.append(salvoField, salvoBtn);
    extrasWrap.appendChild(salvoExtraRow);

    extrasToggleBtn.addEventListener('click', () => {
      extrasOpen = !extrasOpen;
      extrasWrap.style.display = extrasOpen ? 'flex' : 'none';
      updateButtonsUI();
      scheduleViewportClamp();
    });

    bodyWrap.append(extrasToggleBtn, extrasWrap);

    // 8. Primary Execution Controls (Start / Stop)
    const buttons = document.createElement('div');
    buttons.className = 'of-row';
    buttons.style.marginTop = '5px';

    startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'of-btn';
    startBtn.style.cssText = 'flex:1.4;min-height:27px;font-size:11px';
    startBtn.addEventListener('click', startBot);

    stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'of-btn';
    stopBtn.dataset.variant = 'danger-subtle';
    stopBtn.style.cssText = 'flex:1;min-height:27px;font-size:11px';
    setBtnContent(stopBtn, SVG_ICONS.stop, 'Stop');
    stopBtn.addEventListener('click', () => {
      cancelAllActiveStreams('Stopped by user.', true);
      stop('Stopped by user.');
    });

    buttons.append(startBtn, stopBtn);
    bodyWrap.appendChild(buttons);

    // 9. Accessible Live Status Bar
    statusEl = document.createElement('div');
    statusEl.className = 'of-status-bar';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');

    const statusIconSpan = document.createElement('span');
    statusIconSpan.className = 'of-status-icon';
    statusIconSpan.innerHTML = SVG_ICONS.info;

    statusTextEl = document.createElement('span');
    statusTextEl.textContent = statusMessage;

    statusEl.append(statusIconSpan, statusTextEl);
    bodyWrap.appendChild(statusEl);

    panel.appendChild(bodyWrap);
    document.body.appendChild(panel);
    window.addEventListener('resize', scheduleViewportClamp, { passive: true });
    window.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (smartStrikeArmed || coopStrikeArmed || salvoArmed || warshipArmed || pickingRegionCenter) {
        smartStrikeArmed = false;
        coopStrikeArmed = false;
        salvoArmed = false;
        warshipArmed = false;
        pickingRegionCenter = false;
        updateButtonsUI();
        refreshPanel('Disarmed (Esc).', true);
      }
    });
    updateButtonsUI();
    refreshPanel(null, true);
  }

  function refreshPanel(message = null, force = false, cachedUnits = null) {
    if (!panel) return;

    if (message) statusMessage = message;

    if (statusTextEl && lastDomState.status !== statusMessage) {
      statusTextEl.textContent = statusMessage;
      lastDomState.status = statusMessage;
    }

    const miniCountStr = String(actionCount);
    if (miniCountSpan && lastDomState.miniCount !== miniCountStr) {
      miniCountSpan.textContent = miniCountStr;
      lastDomState.miniCount = miniCountStr;
    }

    if (cfg.minimized) return;

    const nowMs = Date.now();
    if (!force && (nowMs - lastTelemetryAt) < 200) return;
    lastTelemetryAt = nowMs;

    const me = myPlayer();
    const curGold = me ? gold(me) : 0;
    const readyNukes = me ? readyMissilesCount(me) : 0;
    const affordableNukes = isInfiniteGold() ? readyNukes : Math.floor(curGold / ATOM_BOMB_COST);

    const goldStr = me ? (isInfiniteGold() ? '∞' : formatGold(curGold)) : '—';
    const nukeStr = me ? `${readyNukes} rdy · ${affordableNukes} max` : '—';

    if (goldValEl && lastDomState.gold !== goldStr) {
      goldValEl.textContent = goldStr;
      lastDomState.gold = goldStr;
    }

    if (nukeValEl && lastDomState.nukes !== nukeStr) {
      nukeValEl.textContent = nukeStr;
      lastDomState.nukes = nukeStr;
    }

    if (coopTextEl && coopDotEl) {
      let coopStr = 'Co-op: Offline · Enter shared room';
      let dotStatus = 'offline';
      if (cfg.coopEnabled) {
        if (coopState === 'connecting') {
          coopStr = 'Co-op: Connecting...';
          dotStatus = 'connecting';
        } else if (coopState === 'error') {
          coopStr = 'Co-op: Connection error (Retry)';
          dotStatus = 'error';
        } else if (coopState === 'online') {
          dotStatus = 'online';
          const peers = getOnlineCoopPeers();
          if (!peers.length) {
            coopStr = 'Online · Waiting for ally in match...';
          } else {
            const myAvail = me ? effectiveAvailableGold(me) : 0;
            const myMax = Math.min(readyNukes, Math.floor(myAvail / ATOM_BOMB_COST));
            let teamRdy = readyNukes;
            let teamMax = myMax;
            for (const p of peers) {
              teamRdy += p.ready;
              teamMax += Math.min(p.ready, Math.floor(p.availGold / ATOM_BOMB_COST));
            }
            coopStr = `${peers.length} Ally · Team: ${teamRdy} rdy / ${teamMax} max`;
          }
        }
      }
      if (lastDomState.coopDot !== dotStatus) {
        lastDomState.coopDot = dotStatus;
        coopDotEl.dataset.status = dotStatus;
      }
      if (lastDomState.coopInfo !== coopStr) {
        coopTextEl.textContent = coopStr;
        coopInfoEl.title = coopStr;
        lastDomState.coopInfo = coopStr;
        updateButtonsUI();
      }
    }

    const units = Array.isArray(cachedUnits) ? cachedUnits : (me ? ownUnits(me) : []);
    const counts = {
      'City': 0,
      'Factory': 0,
      'Port': 0,
      'SAM Launcher': 0,
      'Missile Silo': 0,
      'Defense Post': 0
    };
    for (let i = 0; i < units.length; i++) {
      const t = safe(() => units[i].type?.());
      if (counts[t] !== undefined) counts[t]++;
    }

    const countKey = `${counts['City']},${counts['Factory']},${counts['Port']},${counts['SAM Launcher']},${counts['Missile Silo']},${counts['Defense Post']}`;
    if (lastDomState.counts !== countKey) {
      for (const [k, v] of Object.entries(counts)) {
        if (metricPillEls[k]?._valEl) {
          metricPillEls[k]._valEl.textContent = String(v);
        }
      }
      lastDomState.counts = countKey;
    }
  }

  function startBot() {
    if (window.__ofSoloAggroBot1111) {
      refreshPanel('Disable Solo AggroBot first.');
      return;
    }

    if (!connected() || !BuildEvent || !UpgradeEvent) {
      discover();
    }

    if (!connected()) {
      refreshPanel('Join a live match first.');
      return;
    }

    if ((cfg.allowBuild || cfg.autoDefensePost || cfg.autoBombStructs || cfg.autoBombLand) && !BuildEvent) {
      refreshPanel('Build event not detected yet — retry in a moment.');
      return;
    }
    if (cfg.allowUpgrade && !UpgradeEvent && !cfg.allowBuild && !cfg.autoDefensePost && !cfg.autoBombStructs && !cfg.autoBombLand) {
      refreshPanel('Upgrade event not detected yet — retry in a moment.');
      return;
    }

    const hasAnyTask =
      (TYPES.some(t => cfg.selected[t]) && (cfg.allowBuild || cfg.allowUpgrade)) ||
      cfg.autoDefensePost ||
      cfg.autoBombStructs ||
      cfg.autoBombLand;

    if (!hasAnyTask) {
      refreshPanel('Select at least 1 unit or tactical option.');
      return;
    }

    if (loopTimerId) {
      clearTimeout(loopTimerId);
      loopTimerId = null;
    }

    active = true;
    matchWasEnded = false;
    generation++;
    NEGATIVE.clear();
    COOLDOWN.clear();
    TYPE_BUILD_BACKOFF.clear();
    PENDING_ACTIONS.clear();
    updateButtonsUI();
    refreshPanel(`Active (${cfg.turboMode ? 'Turbo' : 'Normal'} · ${cfg.upgradeMultiplier}×)`);
    runLoop(generation);
  }

  function stop(message = 'Stopped') {
    active = false;
    generation++;
    busy = false;
    if (loopTimerId) {
      clearTimeout(loopTimerId);
      loopTimerId = null;
    }
    updateButtonsUI();
    refreshPanel(message);
  }

  // ==================== Unstoppable Territory-Wide Candidate Selector (Land + Coast Decoupled) ====================
  function ownedCandidates(me, units, borderData, nowTick) {
    const w = num(() => game.width(), 0);
    const h = num(() => game.height(), 0);
    const nowMs = Date.now();

    const allBorders = borderData?.allBorders || [];
    const coastalBorders = borderData?.coastalBorders || [];
    const enemyFronts = borderData?.enemyFrontsSample?.length
      ? borderData.enemyFrontsSample
      : (borderData?.enemyFronts || []);
    const borderSet = borderData?.borderSet || new Set();

    const landCap = cfg.turboMode ? 650 : 380;
    const gridCap = Math.floor(landCap * 0.78);
    const SAFE_FRONT_DIST_SQ = 32 * 32;
    const FALLBACK_DIST_SQ = 8 * 8;

    const selectedLandTypes = TYPES.filter(t => t !== 'Port' && cfg.selected[t]);
    const needLand = selectedLandTypes.length > 0;
    const needPort = !!cfg.selected.Port;

    const unitTileSet = new Set();
    const unitOccCells = new Set();
    let minX = borderData?.bbox ? borderData.bbox.minX : Infinity;
    let maxX = borderData?.bbox ? borderData.bbox.maxX : -1;
    let minY = borderData?.bbox ? borderData.bbox.minY : Infinity;
    let maxY = borderData?.bbox ? borderData.bbox.maxY : -1;

    for (let i = 0; i < units.length; i++) {
      const t = num(() => units[i].tile?.(), -1);
      if (t < 0) continue;
      unitTileSet.add(t);
      const ux = tileX(t);
      const uy = tileY(t);
      if (ux >= 0 && uy >= 0) {
        unitOccCells.add(((ux >> 2) << 14) | (uy >> 2));
        if (ux < minX) minX = ux;
        if (ux > maxX) maxX = ux;
        if (uy < minY) minY = uy;
        if (uy > maxY) maxY = uy;
      }
    }

    const isAllLandNegative = ref => {
      if ((COOLDOWN.get(`CD_B:${ref}`) || 0) > nowMs) return true;
      if (!selectedLandTypes.length) return false;
      for (let i = 0; i < selectedLandTypes.length; i++) {
        if ((NEGATIVE.get(`B:${selectedLandTypes[i]}:${ref}`) || 0) <= nowMs) return false;
      }
      return true;
    };

    const primaryLand = new Map();
    const fallbackLand = new Map();
    const nearUnitFallback = new Map();

    const addLandCandidate = (ref, capLimit) => {
      if (primaryLand.size >= capLimit || !Number.isInteger(ref)) return;
      if (primaryLand.has(ref) || fallbackLand.has(ref) || nearUnitFallback.has(ref)) return;
      if (unitTileSet.has(ref)) return;
      if (isAllLandNegative(ref)) return;
      if (!isOwned(ref, me)) return;
      if (!isInsideLockedRegion(ref)) return;

      const rx = tileX(ref);
      const ry = tileY(ref);
      if (rx < 0 || ry < 0) return;

      let distSq = 0;
      if (cfg.safeInterior && enemyFronts.length > 0) {
        if (borderSet.has(ref) && !isCoast(ref)) return;
        distSq = minFrontDistanceSqXY(rx, ry, enemyFronts);
        if (distSq < SAFE_FRONT_DIST_SQ) {
          if (distSq >= FALLBACK_DIST_SQ && fallbackLand.size < 220) {
            fallbackLand.set(ref, distSq);
          }
          return;
        }
      }

      if (unitOccCells.has(((rx >> 2) << 14) | (ry >> 2))) {
        if (nearUnitFallback.size < 160) nearUnitFallback.set(ref, distSq);
        return;
      }

      primaryLand.set(ref, distSq);
    };

    // -------------------- 1. LAND CANDIDATES --------------------
    if (needLand) {
      if (cfg.regionLockEnabled && regionCenter) {
        const r = Math.max(15, Number(cfg.regionRadius) || 80);
        const step = Math.max(4, Math.floor(r / 14));
        gridScanPhase = (gridScanPhase + 1) % 9;
        const ox = Math.floor(((gridScanPhase % 3) * step) / 3);
        const oy = Math.floor((Math.floor(gridScanPhase / 3) * step) / 3);
        for (let dy = -r + oy; dy <= r && primaryLand.size < landCap; dy += step) {
          for (let dx = -r + ox; dx <= r && primaryLand.size < landCap; dx += step) {
            if (dx * dx + dy * dy > r * r) continue;
            const cx = regionCenter.x + dx;
            const cy = regionCenter.y + dy;
            if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
              addLandCandidate(safe(() => game.ref(cx, cy), -1), landCap);
            }
          }
        }
      } else {
        const bx0 = (maxX >= minX) ? Math.max(0, minX - 6) : 0;
        const bx1 = (maxX >= minX) ? Math.min(w - 1, maxX + 6) : Math.max(0, w - 1);
        const by0 = (maxY >= minY) ? Math.max(0, minY - 6) : 0;
        const by1 = (maxY >= minY) ? Math.min(h - 1, maxY + 6) : Math.max(0, h - 1);

        const boxW = Math.max(1, bx1 - bx0 + 1);
        const boxH = Math.max(1, by1 - by0 + 1);
        const spacing = Math.max(8, Math.min(34, Math.ceil(Math.sqrt((boxW * boxH) / (cfg.turboMode ? 650 : 420)))));

        gridScanPhase = (gridScanPhase + 1) % 16;
        const offX = Math.floor(((gridScanPhase % 4) * spacing) / 4);
        const offY = Math.floor((Math.floor(gridScanPhase / 4) * spacing) / 4);

        const rows = [];
        for (let y = by0 + offY; y <= by1; y += spacing) rows.push(y);
        if (rows.length > 0) {
          const rowStart = cursor % rows.length;
          for (let rIdx = 0; rIdx < rows.length && primaryLand.size < gridCap; rIdx++) {
            const y = rows[(rowStart + rIdx) % rows.length];
            for (let x = bx0 + offX; x <= bx1 && primaryLand.size < gridCap; x += spacing) {
              addLandCandidate(safe(() => game.ref(x, y), -1), gridCap);
            }
          }
        }

        if (units.length > 0 && primaryLand.size < landCap) {
          const uLen = units.length;
          const startIdx = unitScanCursor % uLen;
          const checkCount = Math.min(uLen, 45);
          unitScanCursor = (unitScanCursor + Math.min(uLen, 19)) % uLen;

          for (let k = 0; k < checkCount && primaryLand.size < landCap; k++) {
            const t = num(() => units[(startIdx + k) % uLen].tile?.(), -1);
            if (t < 0) continue;
            const x = tileX(t);
            const y = tileY(t);
            for (const [dx, dy] of [
              [12, 0], [-12, 0], [0, 12], [0, -12],
              [24, 0], [-24, 0], [0, 24], [0, -24],
              [36, 0], [-36, 0], [0, 36], [0, -36]
            ]) {
              if (primaryLand.size >= landCap) break;
              const nx = x + dx, ny = y + dy;
              if (nx >= 0 && ny >= 0 && nx < w && ny < h) {
                addLandCandidate(safe(() => game.ref(nx, ny), -1), landCap);
              }
            }
          }
        }

        if (primaryLand.size < 20 && fallbackLand.size < 40 && allBorders.length > 0) {
          const bLen = allBorders.length;
          const bStart = cursor % bLen;
          const bStep = Math.max(1, Math.floor(bLen / 180));
          for (let k = 0; k < bLen && fallbackLand.size < 160; k += bStep) {
            const ref = allBorders[(bStart + k) % bLen];
            if (unitTileSet.has(ref) || isAllLandNegative(ref) || !isOwned(ref, me) || !isInsideLockedRegion(ref)) continue;
            if (!primaryLand.has(ref) && !fallbackLand.has(ref)) {
              fallbackLand.set(ref, enemyFronts.length > 0 ? minFrontDistanceSq(ref, enemyFronts) : 0);
            }
          }
        }
      }
    }

    const orderPool = (mapObj, useSafeSort, rotCursor) => {
      if (!mapObj.size) return [];
      if (useSafeSort && cfg.safeInterior && enemyFronts.length > 0 && mapObj.size > 1) {
        const entries = [...mapObj.entries()];
        entries.sort((a, b) => b[1] - a[1]);
        const sorted = entries.map(e => e[0]);
        const poolSize = Math.min(sorted.length, Math.max(40, Math.floor(sorted.length * 0.65)));
        const offset = rotCursor % poolSize;
        return sorted.slice(offset).concat(sorted.slice(0, offset));
      }
      const arr = [...mapObj.keys()];
      const offset = rotCursor % arr.length;
      return arr.slice(offset).concat(arr.slice(0, offset));
    };

    const land = orderPool(primaryLand, true, cursor)
      .concat(orderPool(fallbackLand, true, cursor))
      .concat(orderPool(nearUnitFallback, false, cursor));

    // -------------------- 2. DEDICATED COASTAL POOL FOR PORTS --------------------
    const coast = [];
    if (needPort) {
      const coastCap = cfg.turboMode ? 240 : 140;
      const portSafeSq = 16 * 16;
      const safeCoast = new Map();
      const fallbackCoast = new Map();

      const tryAddCoast = ref => {
        if (safeCoast.size >= coastCap || !Number.isInteger(ref)) return;
        if (safeCoast.has(ref) || fallbackCoast.has(ref)) return;
        if (unitTileSet.has(ref)) return;
        if ((COOLDOWN.get(`CD_B:${ref}`) || 0) > nowMs) return;
        if ((NEGATIVE.get(`B:Port:${ref}`) || 0) > nowMs) return;
        if (!isOwned(ref, me) || !isInsideLockedRegion(ref)) return;
        if (!isCoast(ref)) return;

        const dSq = (cfg.safeInterior && enemyFronts.length > 0) ? minFrontDistanceSq(ref, enemyFronts) : Infinity;
        if (cfg.safeInterior && enemyFronts.length > 0 && dSq < portSafeSq) {
          if (fallbackCoast.size < 100) fallbackCoast.set(ref, dSq);
          return;
        }
        safeCoast.set(ref, dSq);
      };

      const sourceCoast = coastalBorders.length > 0 ? coastalBorders : allBorders;
      if (sourceCoast.length > 0) {
        const cLen = sourceCoast.length;
        const cStart = coastCursor % cLen;
        const cStride = Math.max(1, Math.floor(cLen / (coastCap * 2)));
        for (let k = 0; k < cLen && safeCoast.size < coastCap; k += cStride) {
          tryAddCoast(sourceCoast[(cStart + k) % cLen]);
        }
      }

      if (safeCoast.size < 12 && cfg.regionLockEnabled && regionCenter) {
        const r = Math.max(15, Number(cfg.regionRadius) || 80);
        const step = Math.max(4, Math.floor(r / 12));
        for (let dy = -r; dy <= r && safeCoast.size < coastCap; dy += step) {
          for (let dx = -r; dx <= r && safeCoast.size < coastCap; dx += step) {
            if (dx * dx + dy * dy > r * r) continue;
            const cx = regionCenter.x + dx;
            const cy = regionCenter.y + dy;
            if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
              tryAddCoast(safe(() => game.ref(cx, cy), -1));
            }
          }
        }
      }

      const orderedSafeCoast = orderPool(safeCoast, true, coastCursor);
      const orderedFallbackCoast = orderPool(fallbackCoast, true, coastCursor);
      for (let i = 0; i < orderedSafeCoast.length; i++) coast.push(orderedSafeCoast[i]);
      for (let i = 0; i < orderedFallbackCoast.length; i++) coast.push(orderedFallbackCoast[i]);
    }

    return { land, coast };
  }

  // ==================== Hardened Upgrader + Silo-Only Level Synchronization ====================
  async function tryUpgrade(me, units, token, budget) {
    const sp = getSpeedParams();
    if (!cfg.allowUpgrade || !UpgradeEvent || budget.actionsLeft <= 0) return 0;

    const now = Date.now();
    const candidates = [];
    let maxSiloLevel = 0;
    let minSiloLevel = Infinity;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const type = safe(() => u.type?.(), '');
      const id = safe(() => u.id?.(), null);
      const tile = num(() => u.tile?.(), -1);
      if (!cfg.selected[type] || id === null || tile < 0) continue;
      if (safe(() => game.config?.().isUnitDisabled?.(type), false)) continue;
      if (!isInsideLockedRegion(tile)) continue;
      if (safe(() => u.isUnderConstruction?.(), false)) continue;

      const lvl = num(() => u.level?.(), 1);
      if (type === 'Missile Silo') {
        if (lvl > maxSiloLevel) maxSiloLevel = lvl;
        if (lvl < minSiloLevel) minSiloLevel = lvl;
      }

      if (PENDING_ACTIONS.has(`upgrade:${type}:${id}`)) continue;
      if ((COOLDOWN.get(`CD_U:${id}`) || 0) > now) continue;
      candidates.push({ unit: u, type, id, tile, lvl });
    }

    if (!candidates.length) return 0;

    const silosOutOfSync = cfg.selected['Missile Silo'] && maxSiloLevel > minSiloLevel;

    candidates.sort((a, b) => {
      if (silosOutOfSync) {
        const aIsLaggingSilo = a.type === 'Missile Silo' && a.lvl < maxSiloLevel;
        const bIsLaggingSilo = b.type === 'Missile Silo' && b.lvl < maxSiloLevel;
        if (aIsLaggingSilo !== bIsLaggingSilo) return aIsLaggingSilo ? -1 : 1;
      }
      if (a.lvl !== b.lvl) return a.lvl - b.lvl;
      return (Number(a.id) % 5) - (Number(b.id) % 5);
    });

    let done = 0;
    let skippedForGold = 0;
    let minNeededCost = Infinity;
    let probesLeft = sp.maxProbes;
    const userMult = Number(cfg.upgradeMultiplier) || 1;
    const cdMs = cfg.turboMode ? 550 : 900;

    for (let i = 0; i < candidates.length && probesLeft > 0 && budget.actionsLeft > 0; i += sp.batchSize) {
      if (!active || token !== generation || !connected()) break;

      const batch = candidates.slice(i, i + Math.min(sp.batchSize, probesLeft));
      probesLeft -= batch.length;

      const answers = await Promise.all(batch.map(item => {
        probeCount++;
        return botActionsQuery(me, item.tile, [item.type]).then(answer => answer ? ({ item, answer }) : null);
      }));

      if (!active || token !== generation || !connected()) break;

      for (const res of answers) {
        if (budget.actionsLeft <= 0) break;
        if (!res) continue;

        const { item, answer } = res;
        const { unit, type, id, tile, lvl } = item;

        // Re-verify ownership & unit liveness after async worker await
        if (!isOwned(tile, me) || !safe(() => unit.isActive?.(), false)) continue;

        const option = answer?.buildableUnits?.find(x => x.type === type);
        if (
          !option ||
          option.canUpgrade === false ||
          option.canUpgrade === undefined ||
          String(option.canUpgrade) !== String(id)
        ) {
          COOLDOWN.set(`CD_U:${id}`, Date.now() + 1800);
          continue;
        }

        let mult = userMult;
        if (type === 'Missile Silo' && maxSiloLevel > lvl) {
          mult = Math.min(userMult, maxSiloLevel - lvl);
        }

        const rawCost = Number(option.upgradeCosts?.[0] ?? option.cost);
        const singleCost = Number.isFinite(rawCost) && rawCost > 0 ? rawCost : DEFAULT_FALLBACK_COST;
        let totalCost = singleCost * mult;

        if (Array.isArray(option.upgradeCosts) && option.upgradeCosts.length > 0) {
          const costsArr = [];
          for (let k = 0; k < option.upgradeCosts.length; k++) {
            const c = Number(option.upgradeCosts[k]);
            if (Number.isFinite(c) && c > 0) costsArr.push(c);
          }

          if (costsArr.length > 0) {
            if (mult === 1) {
              totalCost = costsArr[0];
            } else if (costsArr.length <= 5 && costsArr.length >= 2 && costsArr[1] >= costsArr[0] * 3.5) {
              // Tier-indexed array: e.g. [1x, 5x, 10x, 50x]
              const tierIdx = mult === 5 ? 1 : (mult === 10 ? 2 : (mult === 50 ? 3 : -1));
              if (tierIdx >= 0 && tierIdx < costsArr.length) {
                totalCost = costsArr[tierIdx];
              }
            } else if (costsArr.length >= mult) {
              if (costsArr[1] >= costsArr[0] * 1.75) {
                // Cumulative array: [cost(1), cost(2), ..., cost(N)] — never sum cumulative values!
                totalCost = costsArr[mult - 1];
              } else {
                // Per-step marginal array
                let sumCost = 0;
                for (let k = 0; k < mult; k++) sumCost += costsArr[k];
                totalCost = sumCost;
              }
            }
          }
        }

        if (!canAffordGold(me, totalCost)) {
          skippedForGold++;
          minNeededCost = Math.min(minNeededCost, totalCost);
          COOLDOWN.set(`CD_U:${id}`, Date.now() + 1000);
          continue;
        }

        const pendKey = `upgrade:${type}:${id}`;
        if (PENDING_ACTIONS.has(pendKey)) continue;

        if (emitBotIntent(new UpgradeEvent(id, type, mult))) {
          commitGoldSpend(me, totalCost, `Upgrade:${type}`);
          PENDING_ACTIONS.set(pendKey, {
            kind: 'upgrade',
            type,
            unitId: id,
            tile,
            prevLevel: lvl,
            ts: Date.now()
          });
          lastActionAt = Date.now();
          budget.actionsLeft--;
          actionCount += mult;
          done++;
          COOLDOWN.set(`CD_U:${id}`, Date.now() + cdMs);
          refreshPanel(`Upgraded ${mult}× ${LABELS[type]} (Lv.${lvl} -> ${lvl + mult})`);
        }
      }
    }

    if (done === 0 && skippedForGold > 0) {
      const needStr = Number.isFinite(minNeededCost) ? ` (${formatGold(minNeededCost)})` : '';
      refreshPanel(`Waiting gold for ${userMult}× upgrade${needStr}...`);
    }

    return done;
  }

  // ==================== Hardened Unstoppable Builder (Decoupled Land/Coast & Anti-Stall) ====================
  async function tryBuild(me, units, sitePools, token, budget) {
    const sp = getSpeedParams();
    if (!cfg.allowBuild || !BuildEvent || budget.actionsLeft <= 0) return 0;

    const activeTypes = TYPES.filter(t =>
      cfg.selected[t] && safe(() => game.config?.().isUnitDisabled?.(t), false) !== true
    );
    if (!activeTypes.length) return 0;

    const landSites = sitePools?.land || [];
    const coastSites = sitePools?.coast || [];
    if (!landSites.length && !coastSites.length) return 0;

    const counts = {
      'City': 0,
      'Factory': 0,
      'Port': 0,
      'SAM Launcher': 0,
      'Missile Silo': 0
    };
    for (let i = 0; i < units.length; i++) {
      const t = safe(() => units[i].type?.(), '');
      if (counts[t] !== undefined) counts[t]++;
    }

    const sortedTypes = [...activeTypes].sort((a, b) => {
      if (counts[a] !== counts[b]) return counts[a] - counts[b];
      return activeTypes.indexOf(a) - activeTypes.indexOf(b);
    });

    let probesLeft = sp.maxProbes;
    let totalDone = 0;
    const cdMs = cfg.turboMode ? 550 : 900;
    const baseProbeBudgetPerType = sortedTypes.length > 1
      ? Math.max(sp.batchSize * 2, Math.ceil(sp.maxProbes / sortedTypes.length))
      : sp.maxProbes;

    for (let tOffset = 0; tOffset < sortedTypes.length && probesLeft > 0 && budget.actionsLeft > 0; tOffset++) {
      const type = sortedTypes[(typeRotation + tOffset) % sortedTypes.length];
      if ((TYPE_BUILD_BACKOFF.get(type) || 0) > Date.now()) continue;

      const isPortType = type === 'Port';
      const sites = isPortType ? coastSites : landSites;
      if (!sites.length) continue;

      let typeDone = 0;
      let typeFailedProbes = 0;
      let typeProbesUsed = 0;
      let typeBudget = Math.min(probesLeft, baseProbeBudgetPerType);
      let unaffordableForType = false;
      let exhaustedAllSites = true;

      for (let i = 0; i < sites.length && typeBudget > 0 && probesLeft > 0 && budget.actionsLeft > 0; i += sp.batchSize) {
        if (!active || token !== generation || !connected()) break;

        const batch = [];
        const nowMs = Date.now();
        for (let j = i; j < i + sp.batchSize && j < sites.length && typeBudget > 0 && probesLeft > 0; j++) {
          const tile = sites[j];
          if ((COOLDOWN.get(`CD_B:${tile}`) || 0) > nowMs) continue;
          if ((NEGATIVE.get(`B:${type}:${tile}`) || 0) > nowMs) continue;

          typeBudget--;
          probesLeft--;
          typeProbesUsed++;
          probeCount++;
          batch.push(
            botActionsQuery(me, tile, [type]).then(answer => answer ? ({ tile, answer, idx: j }) : null)
          );
        }

        if (!batch.length) continue;

        const results = await Promise.all(batch);
        if (!active || token !== generation || !connected()) break;

        if (isPortType) coastCursor += batch.length;
        else cursor += batch.length;

        for (const res of results) {
          if (budget.actionsLeft <= 0) break;
          if (!res) continue;

          const { tile, answer, idx } = res;
          const option = answer?.buildableUnits?.find(x => x.type === type);
          if (!option) {
            typeFailedProbes++;
            NEGATIVE.set(`B:${type}:${tile}`, Date.now() + 14000);
            continue;
          }

          const rawCost = Number(option.cost);
          const cost = Number.isFinite(rawCost) && rawCost > 0 ? rawCost : DEFAULT_FALLBACK_COST;

          // Check affordability BEFORE negative-caching site (AggroBot fix: low gold != invalid site)
          if (!canAffordGold(me, cost)) {
            unaffordableForType = true;
            break;
          }

          // Strict AggroBot legality check: reject upgrade slots & verify resolved tile ownership
          const isUpgradeSlot = option.canUpgrade !== false && option.canUpgrade !== undefined;
          const targetTile = (!isUpgradeSlot && Number.isInteger(option.canBuild))
            ? option.canBuild
            : -1;

          if (targetTile < 0 || !isOwned(targetTile, me) || !isInsideLockedRegion(targetTile)) {
            typeFailedProbes++;
            NEGATIVE.set(`B:${type}:${tile}`, Date.now() + 18000 + Math.floor(Math.random() * 6000));
            continue;
          }

          const pendKey = `build:${type}:${targetTile}`;
          if (PENDING_ACTIONS.has(pendKey) || (COOLDOWN.get(`CD_B:${targetTile}`) || 0) > Date.now()) continue;

          if (emitBotIntent(new BuildEvent(type, tile))) {
            commitGoldSpend(me, cost, type);
            PENDING_ACTIONS.set(pendKey, {
              kind: 'build',
              type,
              tile: targetTile,
              requestTile: tile,
              ts: Date.now()
            });
            lastActionAt = Date.now();
            budget.actionsLeft--;
            actionCount++;
            totalDone++;
            typeDone++;
            counts[type]++;
            if (isPortType) coastCursor += idx + 1;
            else cursor += idx + 1;

            COOLDOWN.set(`CD_B:${tile}`, Date.now() + cdMs);
            COOLDOWN.set(`CD_B:${targetTile}`, Date.now() + cdMs);
            refreshPanel(`Built ${LABELS[type]}`);
          }
        }

        if (unaffordableForType) break;
        if (typeDone > 0 && !cfg.turboMode) {
          exhaustedAllSites = false;
          break;
        }
        if (i + sp.batchSize < sites.length && (typeBudget <= 0 || probesLeft <= 0)) {
          exhaustedAllSites = false;
        }
      }

      if (typeDone > 0) {
        TYPE_BUILD_BACKOFF.delete(type);
        typeRotation = (typeRotation + tOffset + 1) % sortedTypes.length;
        break;
      } else if (unaffordableForType) {
        TYPE_BUILD_BACKOFF.set(type, Date.now() + 1400);
      } else if (typeFailedProbes >= 12 || (exhaustedAllSites && typeProbesUsed > 0)) {
        TYPE_BUILD_BACKOFF.set(type, Date.now() + 3500);
      }
    }

    if (totalDone === 0 && sortedTypes.length > 1) {
      typeRotation = (typeRotation + 1) % sortedTypes.length;
    }

    return totalDone;
  }

  async function runLoop(token) {
    if (!active || token !== generation || busy)
      return;

    busy = true;
    const sp = getSpeedParams();

    try {
      if (!connected()) {
        resetSpecialFeatures();
        stop('Match ended (Special options reset).');
        return;
      }

      const me = myPlayer();
      hookPlayerActions(me);

      const units = ownUnits(me);
      reconcilePendingActions(units);

      if (isNukeStrikeRunning()) {
        return;
      }

      if (cfg.autoBombStructs || cfg.autoBombLand) {
        void runAutoBombTasks();
      }

      if (!isInfiniteGold() && effectiveAvailableGold(me) <= 0) {
        refreshPanel('Waiting for gold above reserve...');
        return;
      }

      if (Date.now() - lastActionAt < sp.gapMs) {
        return;
      }

      const currentTick = tick();

      const needFronts = cfg.autoDefensePost || (cfg.allowBuild && cfg.safeInterior);
      const needsBorders = cfg.autoDefensePost || cfg.allowBuild;
      const borderData = needsBorders
        ? await getBordersAndFronts(me, currentTick, needFronts)
        : borderCache;

      if (!active || token !== generation || !connected()) return;

      const budget = {
        actionsLeft: sp.maxActions
      };

      if (cfg.autoDefensePost && budget.actionsLeft > 0) {
        await tryBorderDefensePost(me, units, borderData, token, budget);
      }

      buildTurnToggle = !buildTurnToggle;
      const buildFirst = cfg.allowBuild && (!cfg.allowUpgrade || buildTurnToggle);

      if (budget.actionsLeft > 0) {
        if (buildFirst) {
          const sitePools = ownedCandidates(me, units, borderData, currentTick);
          await tryBuild(me, units, sitePools, token, budget);
          if (budget.actionsLeft > 0 && active && token === generation && cfg.allowUpgrade) {
            await tryUpgrade(me, units, token, budget);
          }
        } else {
          await tryUpgrade(me, units, token, budget);
          if (budget.actionsLeft > 0 && active && token === generation && cfg.allowBuild) {
            const sitePools = ownedCandidates(me, units, borderData, currentTick);
            await tryBuild(me, units, sitePools, token, budget);
          }
        }
      }

      refreshPanel(null, false, units);
    } catch (e) {
      refreshPanel('Temp error: ' + String(e?.message || e), true);
    } finally {
      busy = false;

      if (active && token === generation) {
        loopTimerId = setTimeout(() => {
          loopTimerId = null;
          runLoop(token);
        }, getSpeedParams().loopMs);
      }
    }
  }

  function boot() {
    makePanel();
    discover();
    if (cfg.coopEnabled && String(cfg.coopRoom || '').trim()) {
      connectCoop();
    }
  }

  const mainPollInterval = setInterval(() => {
    if (!panel && document.body) makePanel();
    if (!game || !bus || !connected()) {
      if (game && safe(() => game.gameOver?.(), false) && !matchWasEnded) {
        matchWasEnded = true;
        cancelAllActiveStreams('Match ended.', true);
        resetSpecialFeatures();
      }
      discover();
    } else {
      // Periodically re-check missing constructors even while connected (AggroBot pattern)
      if (!BuildEvent || !UpgradeEvent) {
        const found = recognizeEvents(bus);
        if (found.build) BuildEvent = found.build;
        if (found.upgrade) UpgradeEvent = found.upgrade;
      }
      const me = myPlayer();
      if (me) {
        hookPlayerActions(me);
        reconcilePendingActions(ownUnits(me));
      }
      if (cfg.autoBombStructs || cfg.autoBombLand) {
        void runAutoBombTasks();
      }
    }

    const now = Date.now();
    if (NEGATIVE.size > 1500) {
      for (const [k, exp] of NEGATIVE) {
        if (exp <= now) NEGATIVE.delete(k);
      }
    }
    if (COOLDOWN.size > 600) {
      for (const [k, exp] of COOLDOWN) {
        if (exp <= now) COOLDOWN.delete(k);
      }
    }
    if (AUTO_NUKE_COOLDOWN.size > 800) {
      for (const [k, exp] of AUTO_NUKE_COOLDOWN) {
        if (exp <= now) AUTO_NUKE_COOLDOWN.delete(k);
      }
    }
    if (TYPE_BUILD_BACKOFF.size > 0) {
      for (const [k, exp] of TYPE_BUILD_BACKOFF) {
        if (exp <= now) TYPE_BUILD_BACKOFF.delete(k);
      }
    }

    if (panel) refreshPanel();
  }, 850);

  window.addEventListener('beforeunload', () => {
    clearInterval(mainPollInterval);
    if (loopTimerId) clearTimeout(loopTimerId);
    cancelAllActiveStreams('', false);
    disconnectCoop(true);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

})();