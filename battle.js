/* =========================================================================
   Oinklings 戰鬥系統引擎 (battle.js)
   依賴：./data.js、./render.js
   包含：1v1 野生/頭目/神獸/冠軍聯盟對戰、屬性連鎖、2 倍速與自動戰鬥、
         雙打 2v2 聯手合體技競技場、玩家自訂榮譽道館 3v3 守館戰
   ========================================================================= */

const DOJO_BOSS_TEAM = [
  { speciesId: 'mushroom_king', level: 13 },
  { speciesId: 'wave_pig',      level: 13 },
  { speciesId: 'thunder_cloud', level: 13 }
];

let activeBossNpc = 'bobbi';
let activeAltarChallenge = null;

function openBossDialog(bossNpc = 'bobbi') {
  activeAltarChallenge = null;
  activeBossNpc = bossNpc;
  player.path = [];
  player.targetPin = null;
  SoundFX.oink();
  const modal = document.getElementById('boss-dialog-modal');
  const titleEl = document.getElementById('boss-dialog-title');
  const desc = document.getElementById('boss-dialog-text');
  const roster = document.getElementById('boss-dialog-roster');
  const acceptBtn = document.getElementById('btn-boss-accept');
  if (acceptBtn) acceptBtn.textContent = bossNpc === 'champion' ? '👑 開始聯盟挑戰' : '⚔️ 接受挑戰';

  const cvs = document.getElementById('boss-portrait-canvas');
  if (cvs) {
    const dpr = window.devicePixelRatio || 1;
    cvs.width = 96 * dpr;
    cvs.height = 96 * dpr;
    const c = cvs.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, 96, 96);
    if (bossNpc === 'champion') {
      drawChampionMaster(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'genepig', 68, 56, 0.78, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'sherry') {
      drawSnowSherry(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'aurofox', 68, 56, 0.78, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'prof') {
      drawProfStone(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'gemmole', 68, 56, 0.80, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'ahai') {
      drawFisherAhai(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'bladeotter', 68, 56, 0.80, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'dojo') {
      drawDojoMaster(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'thunder_cloud', 68, 56, 0.82, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'leo') {
      drawRangerLeo(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'flufflord', 68, 56, 0.78, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'amei') {
      drawOnsenAmei(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'steamhog', 68, 56, 0.80, { time: 0.4, facing: -1 });
    } else {
      drawFarmerBobbi(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'mushroom_king', 68, 56, 0.85, { time: 0.4, facing: -1 });
    }
  }

  const hardNote = isHardModeActive() ? ' 🔥[二週目Lv.22-25]' : '';
  if (bossNpc === 'champion') {
    titleEl.textContent = '👑 Oinklings 冠軍聯盟總決賽';
    desc.textContent = state.championTrophy
      ? '歡迎衛冕冠軍再次踏上冠軍神殿王座！要重新挑戰四大天王與阿爾法大師的 5 連戰嗎？'
      : '歡迎來到神聖的冠軍神殿！連續擊敗四大屬性天王與神秘總冠軍・阿爾法大師，即可登上 Oinklings 最高殿堂！';
    roster.innerHTML = `聯盟賽制：4 位屬性天王 ＋ 神秘總冠軍 (共 5 場連續 3v3)${hardNote}<br>※ 戰間不自動補血，可使用蜂蜜蘋果與切換隊友；不可逃跑`;
  } else if (bossNpc === 'sherry') {
    titleEl.textContent = '❄️ 極光守護者・雪莉';
    desc.textContent = state.chapter7Badge
      ? '能在冰天雪地中獲得【極光大師徽章】，你的夥伴真的好溫暖！想再切磋一次嗎？'
      : '歡迎來到極光冰晶雪原的暖呼呼圓頂冰屋！想拿下最後一枚【極光大師徽章】前往冠軍神殿，先接下我的極寒試煉吧！';
    roster.innerHTML = `頭目陣容：#038 九尾極光狐 → #040 冰川紳士企鵝 → #042 霜甲巨熊 (Lv.${applyHardModeLevel(18, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'prof') {
    titleEl.textContent = '⛏️ 地底考古學家・博士';
    desc.textContent = state.chapter6Badge
      ? '太精彩了，【晶洞大師徽章】的持有者！要再和我研究地底晶洞的對戰共鳴嗎？'
      : '喔！居然能穿越黑暗來到水晶地底洞窟最深處！讓我用發掘自晶脈的三隻夥伴測試你的實力吧！';
    roster.innerHTML = `頭目陣容：#028 紫晶翼蝠 → #030 寶石礦工鼴 → #032 熔岩晶螺 (Lv.${applyHardModeLevel(16, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'ahai') {
    titleEl.textContent = '💎 湖畔尋寶客・阿海';
    desc.textContent = state.chapter5Badge
      ? '哈哈，拿到【星湖大師徽章】的尋寶高手又來啦！想再跟我過幾招嗎？'
      : '噓……湖底的水結晶正閃閃發亮呢！不過既然能走到星光湖畔的棧橋盡頭，就來一場水波與星光的 3v3 對決吧！';
    roster.innerHTML = `頭目陣容：#022 浪花劍客獺 → #024 雷鳴大蟾蜍 → #026 占卜大貓頭鷹 (Lv.${applyHardModeLevel(15, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'dojo') {
    titleEl.textContent = '🥋 道場館主・阿拳';
    desc.textContent = state.chapter4Badge
      ? '喝哈！獲得【道場大師徽章】的武道家，想再次磨練你與夥伴的配招節奏嗎？'
      : '歡迎來到新手村技能道場！自由配招只是基本功，能擊敗我三隻 Lv.13 王牌進階豬豬，才有資格拿走【道場大師徽章】！';
    roster.innerHTML = `頭目陣容：#002 菇王豬 → #006 海浪豬 → #008 雷雲豬 (Lv.${applyHardModeLevel(13, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'leo') {
    titleEl.textContent = '🌲 森林管理員・里歐';
    desc.textContent = state.chapter3Badge
      ? '嗨，拿到【橡果大師徽章】的森林守護者！想再次挑戰我與森之王牌小動物的全力對戰嗎？'
      : '歡迎來到迷霧橡果森林的陽光空地！這裡住著敏銳又強大的森之小動物，先接下我三隻 Lv.14 王牌夥伴的試煉吧！';
    roster.innerHTML = `頭目陣容：#016 蓬尾大將軍 → #018 月光疾風兔 → #020 鋼針刺蝟王 (Lv.${applyHardModeLevel(14, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'amei') {
    titleEl.textContent = '♨️ 溫泉老闆娘・阿梅';
    desc.textContent = state.chapter2Badge
      ? '哎呀，拿到【溫泉大師徽章】的貴客又回來泡湯啦！想再和我的溫泉王牌豬豬熱情切磋嗎？'
      : '歡迎光臨熔岩溫泉鄉的奇蹟大湯屋！想贏得湯屋最高的榮譽徽章，先來接下我三隻 Lv.12 王牌豬豬的暖呼呼試煉吧！';
    roster.innerHTML = `頭目陣容：#004 熔岩野豬 → #012 硫磺野豬 → #014 蒸氣巨豬 (Lv.${applyHardModeLevel(12, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else {
    titleEl.textContent = '👒 果園守護者・老農波比';
    desc.textContent = state.chapter1Badge
      ? '哈哈，拿著【松露大師徽章】的訓練家！想再次與我三隻進化型王牌豬豬切磋嗎？'
      : '呵呵！能穿越奇異果樹來到秘密果園深處，很有兩下子嘛！準備好迎接「果園守護者」的三隻 Lv.10 進化型王牌豬豬試煉了嗎？';
    roster.innerHTML = `頭目陣容：#002 菇王豬 → #006 海浪豬 → #004 熔岩野豬 (Lv.${applyHardModeLevel(10, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  }
  modal.classList.remove('hidden');
}

function openAltarDialog(altar) {
  if (!altar) return;
  activeAltarChallenge = altar;
  player.path = [];
  player.targetPin = null;
  SoundFX.evolve();
  const sp = SPECIES_DB[altar.speciesId];
  const modal = document.getElementById('boss-dialog-modal');
  const titleEl = document.getElementById('boss-dialog-title');
  const desc = document.getElementById('boss-dialog-text');
  const roster = document.getElementById('boss-dialog-roster');
  const acceptBtn = document.getElementById('btn-boss-accept');
  if (acceptBtn) acceptBtn.textContent = '✨ 挑戰神獸';

  const cvs = document.getElementById('boss-portrait-canvas');
  if (cvs) {
    renderPiggyPortrait(cvs, altar.speciesId, 96, false, null);
  }
  const lv = applyHardModeLevel(altar.level, true);
  titleEl.textContent = `🌟 ${altar.altarName}`;
  desc.textContent = altar.desc;
  roster.innerHTML = `傳說神獸：${sp.dexNo} ${sp.name} (${formatElementLabels(sp)} · Lv.${lv})<br>※ 可在戰鬥中丟出【🍙 香甜松露】嘗試收服！`;
  modal.classList.remove('hidden');
}


/* =========================================================================
   8. 慢節奏回合制戰鬥與屬性連鎖引擎（含雙屬性、14大種族被動、8種攜帶道具、冰封/絕對零度、神獸祭壇與冠軍聯盟）
   ========================================================================= */


const battle = {
  activeWildRef: null,
  isBoss: false,
  bossNpc: 'bobbi',
  altarKey: null,
  championStageIndex: 0,
  bossQueue: [],
  bossIndex: 0,
  enemy: null,
  turnNumber: 1,
  phase: 'PLAYER_INPUT',
  playerOffset: { x: 0, y: 0 },
  enemyOffset: { x: 0, y: 0 },
  playerFlash: 0,
  enemyFlash: 0,
  shakeTime: 0,
  shakeIntensity: 0,
  particles: [],
  comboVfx: [],
  fxQueue: [],
  truffleAnim: null,
  sentToRanchMsg: '',
  isDreamMaze: false,
  isDreamBoss: false,
  dreamBlessings: [],
  dreamCellIndex: -1,
  isCustomGym: false,
  customGymRule: null,
  customGymChallengerName: '',
  customGymBackup: null,
  fullscreenVfx: null
};

function isStatusImmune(creature) {
  return Boolean(creature && creature.speciesId === 'yuyubun');
}


function restoreCustomGymPartyIfNeeded() {
  if (!battle.customGymBackup) return;
  const backup = battle.customGymBackup;
  const tempAll = [...state.party];
  const syncPig = (orig) => {
    const t = tempAll.find(x => x.uid === orig.uid);
    if (!t) return;
    orig.speciesId = t.speciesId;
    orig.name = t.name;
    orig.level = t.level;
    orig.xp = t.xp;
    orig.xpNext = t.xpNext;
    orig.skills = [...t.skills];
    orig.learnedPool = [...(t.learnedPool || [])];
    recalcPiggyStats(orig, true);
    orig.hp = orig.maxHp;
    orig.status = null;
    orig.shieldTurns = 0;
    orig.statStage = 0;
  };
  backup.party.forEach(syncPig);
  backup.ranchPigs.forEach(syncPig);
  state.party = backup.party;
  state.ranchPigs = backup.ranchPigs;
  state.activeIndex = Math.min(backup.activeIndex || 0, Math.max(0, state.party.length - 1));
  battle.customGymBackup = null;
}

function getBossDisplayInfo(bossNpc, championStageIndex = 0) {
  if (bossNpc === 'champion') {
    const stage = CHAMPION_LEAGUE_STAGES[championStageIndex] || CHAMPION_LEAGUE_STAGES[0];
    const shortName = (stage.title.split('・')[1] || stage.title).replace(/^.*?\s/, '');
    return { owner: `${shortName}的`, title: stage.title };
  }
  const map = {
    bobbi:  { owner: '波比的', title: '老農波比' },
    amei:   { owner: '阿梅的', title: '溫泉老闆娘阿梅' },
    leo:    { owner: '里歐的', title: '森林管理員里歐' },
    dojo:   { owner: '阿拳的', title: '道場館主阿拳' },
    ahai:   { owner: '阿海的', title: '湖畔尋寶客阿海' },
    prof:   { owner: '博士的', title: '地底考古學家博士' },
    sherry: { owner: '雪莉的', title: '極光守護者雪莉' }
  };
  return map[bossNpc] || map.bobbi;
}


let autoBattleTimer = null;
function battleDelay(ms) {
  return state.battleSpeed2x ? Math.max(70, Math.round(ms * 0.5)) : ms;
}

function updateBattleSpeedAutoUI() {
  const sBtn = document.getElementById('btn-battle-speed2x');
  const aBtn = document.getElementById('btn-battle-auto');
  if (sBtn) {
    sBtn.classList.toggle('active', Boolean(state.battleSpeed2x));
    sBtn.setAttribute('aria-pressed', state.battleSpeed2x ? 'true' : 'false');
    sBtn.textContent = state.battleSpeed2x ? '⏩ 2x 開' : '⏩ 2x';
  }
  if (aBtn) {
    aBtn.classList.toggle('active', Boolean(state.battleAuto));
    aBtn.setAttribute('aria-pressed', state.battleAuto ? 'true' : 'false');
    aBtn.textContent = state.battleAuto ? '🤖 自動中' : '🤖 自動';
  }
}

function resetBattleRuntime() {
  clearTimeout(autoBattleTimer);
  autoBattleTimer = null;
  battle.turnNumber = 1;
  battle.phase = 'PLAYER_INPUT';
  battle.playerOffset = { x: 0, y: 0 };
  battle.enemyOffset = { x: 0, y: 0 };
  battle.playerFlash = 0;
  battle.enemyFlash = 0;
  battle.shakeTime = 0;
  battle.shakeIntensity = 0;
  battle.particles = [];
  battle.comboVfx = [];
  battle.fxQueue = [];
  battle.truffleAnim = null;
  battle.fullscreenVfx = null;
  resetBattleCardHpAnim();
  state.party.forEach(p => { p.status = null; p.shieldTurns = 0; p.statStage = 0; });
  if (battle.enemy) battle.enemy.statStage = 0;
}

/* =========================================================================
   8.0 戰鬥卡片 HP 流暢扣減／回血跳動動畫 ＋ 多樣化 Canvas 連鎖與合體技動態特效
   ========================================================================= */

const battleCardHpAnim = {
  enemy: { unitKey: null, displayHp: 0, targetHp: 0, maxHp: 1, rafId: 0, clearTimer: 0, deltaTimer: 0 },
  player: { unitKey: null, displayHp: 0, targetHp: 0, maxHp: 1, rafId: 0, clearTimer: 0, deltaTimer: 0 },
  arena: {}
};

function resetBattleCardHpAnim() {
  ['enemy', 'player'].forEach(side => {
    const slot = battleCardHpAnim[side];
    if (slot.rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(slot.rafId);
    clearTimeout(slot.clearTimer);
    clearTimeout(slot.deltaTimer);
    slot.unitKey = null;
    slot.displayHp = 0;
    slot.targetHp = 0;
    slot.maxHp = 1;
    slot.rafId = 0;
  });
}

function resetArenaCardHpAnim() {
  Object.values(battleCardHpAnim.arena).forEach(slot => {
    if (slot.rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(slot.rafId);
    clearTimeout(slot.clearTimer);
    clearTimeout(slot.deltaTimer);
  });
  battleCardHpAnim.arena = {};
}

function triggerRetriggerClass(el, cls, clearOthers = []) {
  if (!el || !el.classList) return;
  clearOthers.forEach(c => el.classList.remove(c));
  el.classList.remove(cls);
  if (typeof el.offsetWidth === 'number') void el.offsetWidth;
  el.classList.add(cls);
}

function animateCardHpState(slot, unitKey, actualHp, maxHp, dom, formatHpText) {
  const safeMax = Math.max(1, maxHp || 1);
  const safeHp = Math.max(0, Math.min(safeMax, Math.round(actualHp || 0)));
  const pct = Math.max(0, Math.min(100, Math.round((safeHp / safeMax) * 100)));
  const { cardEl, fillEl, trailEl, textEl, deltaEl } = dom;

  if (fillEl) {
    fillEl.style.width = pct + '%';
    fillEl.style.background = pct > 50 ? '#55B874' : pct > 25 ? '#F2B84B' : '#E56343';
  }

  // 初次顯示或切換角色：直接貼齊目前 HP，不做跨隻動畫
  if (slot.unitKey !== unitKey || slot.maxHp !== safeMax) {
    if (slot.rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(slot.rafId);
    slot.rafId = 0;
    clearTimeout(slot.clearTimer);
    clearTimeout(slot.deltaTimer);
    slot.unitKey = unitKey;
    slot.maxHp = safeMax;
    slot.displayHp = safeHp;
    slot.targetHp = safeHp;
    if (fillEl) {
      fillEl.style.transition = 'none';
      fillEl.style.width = pct + '%';
      if (typeof fillEl.offsetWidth === 'number') void fillEl.offsetWidth;
      fillEl.style.transition = '';
    }
    if (trailEl) {
      trailEl.classList.remove('heal-preview');
      trailEl.style.transition = 'none';
      trailEl.style.width = pct + '%';
      if (typeof trailEl.offsetWidth === 'number') void trailEl.offsetWidth;
      trailEl.style.transition = '';
    }
    if (textEl) {
      textEl.classList.remove('hp-num-dmg', 'hp-num-heal');
      textEl.textContent = formatHpText(safeHp, safeMax);
    }
    if (deltaEl) {
      deltaEl.classList.remove('dmg', 'heal');
      deltaEl.textContent = '';
    }
    if (cardEl) cardEl.classList.remove('card-hit', 'card-heal');
    return;
  }

  const prevTarget = slot.targetHp;
  if (safeHp === prevTarget) {
    if (!slot.rafId && textEl) {
      textEl.textContent = formatHpText(safeHp, safeMax);
    }
    return;
  }

  const delta = safeHp - prevTarget;
  const isHeal = delta > 0;
  slot.targetHp = safeHp;

  if (trailEl) {
    if (isHeal) {
      trailEl.classList.add('heal-preview');
      trailEl.style.width = pct + '%';
    } else {
      trailEl.classList.remove('heal-preview');
      trailEl.style.width = pct + '%';
    }
  }

  if (cardEl) {
    triggerRetriggerClass(cardEl, isHeal ? 'card-heal' : 'card-hit', ['card-hit', 'card-heal']);
  }
  if (textEl) {
    triggerRetriggerClass(textEl, isHeal ? 'hp-num-heal' : 'hp-num-dmg', ['hp-num-dmg', 'hp-num-heal']);
  }
  if (deltaEl) {
    deltaEl.textContent = isHeal ? `+${delta}` : `${delta}`;
    triggerRetriggerClass(deltaEl, isHeal ? 'heal' : 'dmg', ['dmg', 'heal']);
    clearTimeout(slot.deltaTimer);
    slot.deltaTimer = setTimeout(() => {
      if (deltaEl.classList) deltaEl.classList.remove('dmg', 'heal');
    }, 880);
  }

  clearTimeout(slot.clearTimer);
  slot.clearTimer = setTimeout(() => {
    if (cardEl && cardEl.classList) cardEl.classList.remove('card-hit', 'card-heal');
    if (textEl && textEl.classList) textEl.classList.remove('hp-num-dmg', 'hp-num-heal');
  }, 540);

  if (slot.rafId && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(slot.rafId);
    slot.rafId = 0;
  }

  const startHp = Number.isFinite(slot.displayHp) ? slot.displayHp : prevTarget;
  const duration = state.battleSpeed2x ? 260 : 420;
  const nowFn = (typeof performance !== 'undefined' && performance.now) ? () => performance.now() : () => Date.now();
  const startTime = nowFn();

  if (typeof requestAnimationFrame !== 'function') {
    slot.displayHp = safeHp;
    if (textEl) textEl.textContent = formatHpText(safeHp, safeMax);
    return;
  }

  const step = (ts) => {
    const t = Math.min(1, Math.max(0, (ts - startTime) / duration));
    const eased = 1 - Math.pow(1 - t, 3);
    const cur = startHp + (safeHp - startHp) * eased;
    slot.displayHp = cur;
    if (textEl) textEl.textContent = formatHpText(Math.round(cur), safeMax);
    if (t < 1) {
      slot.rafId = requestAnimationFrame(step);
    } else {
      slot.displayHp = safeHp;
      slot.rafId = 0;
      if (textEl) textEl.textContent = formatHpText(safeHp, safeMax);
    }
  };
  slot.rafId = requestAnimationFrame(step);
}

function buildElementHitParticles(element, cx, cy, count = 10) {
  const paletteMap = {
    fire: ['#FFF3B0', '#FF9F1C', '#FF5722', '#E63946'],
    electric: ['#FFFFFF', '#FFE66D', '#FFD166', '#5CE1E6'],
    water: ['#FFFFFF', '#90E0EF', '#48B9F0', '#0096C7'],
    ice: ['#FFFFFF', '#D8F8FF', '#7CE0F4', '#4EA8DE'],
    grass: ['#E9FCEB', '#8CE99A', '#55B874', '#2D9A59'],
    earth: ['#F4D58D', '#D4A373', '#BC6C25', '#8C5E3C'],
    psychic: ['#FFF0F6', '#FF9ECA', '#C77DFF', '#9D4EDD'],
    normal: ['#FFFDF8', '#FFE082', '#FFB74D', '#E5A93B']
  };
  const cols = paletteMap[element] || paletteMap.normal;
  const particles = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const spd = 65 + Math.random() * 115;
    particles.push({
      x: cx + (Math.random() - 0.5) * 14,
      y: cy + (Math.random() - 0.5) * 14,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (element === 'fire' ? 28 : 10),
      size: 3 + Math.random() * 4,
      color: cols[i % cols.length],
      shape: element === 'ice' ? 'diamond' : element === 'grass' ? 'leaf' : element === 'water' ? 'drop' : 'dot',
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 8,
      drag: 0.92
    });
  }
  return particles;
}

function createComboVfxEntry(kind, xRatio, yRatio, opts = {}) {
  const baseLife = kind === 'lightning_web' ? 0.92
    : kind === 'flame_burst' ? 0.96
    : kind === 'absolute_zero' ? 1.02
    : kind.startsWith('unison_') ? 1.25
    : kind === 'heal_aura' ? 0.85
    : 0.56;
  const maxLife = opts.duration || baseLife;
  const entry = {
    kind,
    xRatio,
    yRatio,
    life: maxLife,
    maxLife,
    element: opts.element || 'normal',
    seed: Math.random() * 100,
    jitterTimer: 0,
    allies: opts.allies || null,
    enemies: opts.enemies || null,
    bolts: [],
    particles: [],
    meteors: []
  };

  if (kind === 'lightning_web' || kind === 'unison_thunder_fire') {
    const nodeCount = 8;
    const nodes = [];
    for (let i = 0; i < nodeCount; i++) {
      const ang = (i / nodeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      nodes.push({
        ang,
        rx: 46 + Math.random() * 24,
        ry: 32 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2
      });
    }
    entry.nodes = nodes;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 135;
      entry.particles.push({
        x: 0, y: 0,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        size: 2.4 + Math.random() * 2.8,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#FFE066' : '#5CE1E6',
        drag: 0.91
      });
    }
  }
  if (kind === 'flame_burst' || kind === 'unison_thunder_fire' || kind === 'unison_meteor') {
    const emberCount = kind.startsWith('unison_') ? 30 : 22;
    for (let i = 0; i < emberCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 155;
      entry.particles.push({
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 36,
        size: 3 + Math.random() * 5,
        color: i % 4 === 0 ? '#FFF6B3' : i % 3 === 0 ? '#FFB703' : i % 2 === 0 ? '#FF6B35' : '#E63946',
        isSmoke: i % 5 === 0,
        drag: 0.93
      });
    }
    if (kind === 'unison_meteor') {
      const targets = opts.enemies || [{ xRatio: 0.62, yRatio: 0.32 }, { xRatio: 0.80, yRatio: 0.40 }];
      for (let i = 0; i < 6; i++) {
        const tgt = targets[i % targets.length];
        entry.meteors.push({
          delay: i * 0.085,
          duration: 0.34,
          startX: tgt.xRatio - 0.24 - Math.random() * 0.10,
          startY: -0.14 - Math.random() * 0.08,
          endX: tgt.xRatio + (Math.random() - 0.5) * 0.06,
          endY: tgt.yRatio + (Math.random() - 0.5) * 0.05,
          radius: 11 + Math.random() * 6
        });
      }
    }
  } else if (kind === 'absolute_zero' || kind === 'unison_aurora') {
    const shardCount = kind === 'unison_aurora' ? 24 : 18;
    for (let i = 0; i < shardCount; i++) {
      const a = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 55 + Math.random() * 115;
      entry.particles.push({
        x: 0, y: 0,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        size: 4 + Math.random() * 5,
        rot: a,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#A5F3FC' : '#5CE1E6',
        drag: 0.92
      });
    }
  } else if (kind === 'unison_verdant') {
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      entry.particles.push({
        x: (Math.random() - 0.5) * 32,
        y: (Math.random() - 0.5) * 24,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 4 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        color: i % 3 === 0 ? '#90E0EF' : i % 2 === 0 ? '#72EFDD' : '#55B874',
        shape: i % 3 === 0 ? 'drop' : 'leaf',
        drag: 0.94
      });
    }
  } else if (kind === 'unison_bounce' || kind === 'unison_miracle') {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const spd = 75 + Math.random() * 130;
      entry.particles.push({
        x: 0, y: 0,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        color: i % 3 === 0 ? '#FFF6B3' : i % 2 === 0 ? '#FF9ECA' : '#FFD166',
        shape: 'star',
        drag: 0.92
      });
    }
  } else if (kind === 'heal_aura') {
    for (let i = 0; i < 12; i++) {
      entry.particles.push({
        x: (Math.random() - 0.5) * 46,
        y: 12 + Math.random() * 16,
        vx: (Math.random() - 0.5) * 18,
        vy: -(42 + Math.random() * 48),
        size: 3 + Math.random() * 3.5,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#8CE99A' : '#55B874',
        isCross: i % 2 === 0,
        drag: 0.98
      });
    }
  } else if (kind === 'element_hit') {
    entry.particles = buildElementHitParticles(entry.element, 0, 0, opts.count || 9);
  }

  return entry;
}

function spawnBattleComboVfx(kind, xRatio, yRatio, opts = {}) {
  if (!battle.comboVfx) battle.comboVfx = [];
  battle.comboVfx.push(createComboVfxEntry(kind, xRatio, yRatio, opts));
}

function spawnArenaComboVfx(kind, xRatio, yRatio, opts = {}) {
  if (!arenaState.vfx) arenaState.vfx = [];
  arenaState.vfx.push(createComboVfxEntry(kind, xRatio, yRatio, opts));
}

function triggerArenaShake(intensity = 8, duration = 0.34) {
  arenaState.shakeIntensity = Math.max(arenaState.shakeIntensity || 0, intensity);
  arenaState.shakeTime = Math.max(arenaState.shakeTime || 0, duration);
}

function drawJaggedBolt(ctx, x1, y1, x2, y2, segments, displace, seedVal) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const jitter = Math.sin(seedVal * 13.7 + i * 7.3) * displace * Math.sin(t * Math.PI);
    ctx.lineTo(x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawMiniStarPath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.32, -r * 0.32);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.32, r * 0.32);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.32, r * 0.32);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.32, -r * 0.32);
  ctx.closePath();
}

function renderComboVfxList(ctx, list, w, h, dt, time) {
  if (!list || list.length === 0) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const v = list[i];
    v.life -= dt;
    if (v.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    const progress = 1 - (v.life / v.maxLife);
    const fadeOut = v.life < 0.28 ? (v.life / 0.28) : 1;
    const fadeIn = progress < 0.1 ? (progress / 0.1) : 1;
    const alpha = Math.max(0, Math.min(1, fadeOut * fadeIn));
    const cx = w * v.xRatio;
    const cy = h * v.yRatio;

    v.particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag || 0.94;
      p.vy *= p.drag || 0.94;
      if (p.vRot) p.rot += p.vRot * dt;
    });

    ctx.save();
    ctx.globalAlpha = alpha;

    if (v.kind === 'lightning_web') {
      const crackleStep = Math.floor((time + v.seed) * 22);
      const webScale = 0.65 + Math.min(1, progress * 2.2) * 0.45;
      const flashR = 54 * (1 - progress * 0.55);
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(12, flashR));
      glow.addColorStop(0, 'rgba(255, 252, 210, 0.72)');
      glow.addColorStop(0.5, 'rgba(92, 225, 230, 0.34)');
      glow.addColorStop(1, 'rgba(92, 225, 230, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(12, flashR), 0, Math.PI * 2);
      ctx.fill();

      // 擴散電擊環
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.78)';
      ctx.lineWidth = 2.6 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.ellipse(cx, cy, (24 + progress * 58), (16 + progress * 40), 0, 0, Math.PI * 2);
      ctx.stroke();

      // 雷電網節點與交錯電弧
      const pts = (v.nodes || []).map((nd, idx) => ({
        x: cx + Math.cos(nd.ang + time * 0.8) * nd.rx * webScale,
        y: cy + Math.sin(nd.ang + time * 0.8) * nd.ry * webScale,
        seed: crackleStep + idx * 3.1
      }));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let j = 0; j < pts.length; j++) {
        const a = pts[j];
        const b = pts[(j + 1) % pts.length];
        const opp = pts[(j + 3) % pts.length];
        ctx.strokeStyle = 'rgba(92, 225, 230, 0.85)';
        ctx.lineWidth = 4.2;
        drawJaggedBolt(ctx, a.x, a.y, b.x, b.y, 5, 9, a.seed);
        if (j % 2 === 0) {
          ctx.strokeStyle = 'rgba(255, 214, 102, 0.9)';
          ctx.lineWidth = 3.2;
          drawJaggedBolt(ctx, a.x, a.y, opp.x, opp.y, 6, 12, a.seed + 9.4);
        }
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        drawJaggedBolt(ctx, a.x, a.y, b.x, b.y, 5, 9, a.seed);
        if (j % 2 === 0) {
          drawJaggedBolt(ctx, a.x, a.y, opp.x, opp.y, 6, 12, a.seed + 9.4);
        }
      }
      pts.forEach(pt => {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // 電光火花粒子
      v.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(cx + p.x, cy + p.y, p.size * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (v.kind === 'flame_burst') {
      const blastR = 18 + Math.sin(Math.min(1, progress * 1.35) * Math.PI * 0.5) * 58;
      const fireGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, blastR);
      fireGrad.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
      fireGrad.addColorStop(0.38, 'rgba(255, 166, 43, 0.78)');
      fireGrad.addColorStop(0.72, 'rgba(230, 57, 70, 0.42)');
      fireGrad.addColorStop(1, 'rgba(230, 57, 70, 0)');
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, blastR, 0, Math.PI * 2);
      ctx.fill();

      // 爆破火焰花瓣舌鋒
      const petals = 10;
      ctx.fillStyle = 'rgba(255, 118, 46, 0.72)';
      ctx.beginPath();
      for (let k = 0; k < petals * 2; k++) {
        const ang = (k / (petals * 2)) * Math.PI * 2 + progress * 1.5;
        const rad = (k % 2 === 0 ? blastR * 0.95 : blastR * 0.48) * (0.9 + Math.sin(time * 18 + k) * 0.12);
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad * 0.85;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // 衝擊波圓環
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.85)';
      ctx.lineWidth = Math.max(1, 4.2 * (1 - progress));
      ctx.beginPath();
      ctx.ellipse(cx, cy, 20 + progress * 72, 14 + progress * 50, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 飛濺火星與煙霧
      v.particles.forEach(p => {
        if (p.isSmoke) {
          ctx.fillStyle = 'rgba(95, 72, 66, 0.34)';
          ctx.beginPath();
          ctx.arc(cx + p.x, cy + p.y - progress * 22, p.size * (1.2 + progress * 0.9), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(cx + p.x, cy + p.y, Math.max(1.2, p.size * (1 - progress * 0.55)), 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else if (v.kind === 'absolute_zero') {
      const hexR = 24 + Math.min(1, progress * 1.8) * 34;
      const frostGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, hexR * 1.4);
      frostGlow.addColorStop(0, 'rgba(224, 251, 255, 0.78)');
      frostGlow.addColorStop(0.6, 'rgba(124, 224, 244, 0.36)');
      frostGlow.addColorStop(1, 'rgba(124, 224, 244, 0)');
      ctx.fillStyle = frostGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, hexR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // 旋轉六角冰晶法陣
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 1.5);
      ctx.strokeStyle = '#B8F2FF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const px = Math.cos(ang) * hexR;
        const py = Math.sin(ang) * hexR;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // 6 根尖銳冰柱
      for (let s = 0; s < 6; s++) {
        ctx.save();
        ctx.rotate((s / 6) * Math.PI * 2);
        ctx.fillStyle = s % 2 === 0 ? 'rgba(225, 252, 255, 0.88)' : 'rgba(124, 224, 244, 0.8)';
        ctx.beginPath();
        ctx.moveTo(0, -hexR * 0.35);
        ctx.lineTo(6, -hexR * 0.75);
        ctx.lineTo(0, -hexR * 1.18);
        ctx.lineTo(-6, -hexR * 0.75);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      v.particles.forEach(p => {
        ctx.save();
        ctx.translate(cx + p.x, cy + p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.45, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    } else if (v.kind === 'unison_thunder_fire') {
      const allies = v.allies || [{ xRatio: 0.20, yRatio: 0.64 }, { xRatio: 0.38, yRatio: 0.72 }];
      const enemies = v.enemies || [{ xRatio: 0.62, yRatio: 0.32 }, { xRatio: 0.80, yRatio: 0.40 }];
      const tgt = { x: w * 0.71, y: h * 0.36 };
      if (progress < 0.62) {
        const beamAlpha = Math.sin((progress / 0.62) * Math.PI);
        allies.forEach((al, idx) => {
          const sx = w * al.xRatio;
          const sy = h * al.yRatio;
          ctx.save();
          ctx.globalAlpha = alpha * beamAlpha;
          ctx.lineCap = 'round';
          ctx.strokeStyle = idx === 0 ? 'rgba(255, 118, 46, 0.85)' : 'rgba(92, 225, 230, 0.88)';
          ctx.lineWidth = 10;
          drawJaggedBolt(ctx, sx, sy, tgt.x, tgt.y, 7, 14, Math.floor(time * 24) + idx * 5);
          ctx.strokeStyle = '#FFFDF5';
          ctx.lineWidth = 4;
          drawJaggedBolt(ctx, sx, sy, tgt.x, tgt.y, 7, 14, Math.floor(time * 24) + idx * 5);
          ctx.restore();
        });
      }
      enemies.forEach((en, idx) => {
        const ex = w * en.xRatio;
        const ey = h * en.yRatio;
        const ringR = 16 + progress * 60;
        const grad = ctx.createRadialGradient(ex, ey, 4, ex, ey, ringR);
        grad.addColorStop(0, 'rgba(255, 248, 200, 0.85)');
        grad.addColorStop(0.5, idx % 2 === 0 ? 'rgba(255, 125, 55, 0.55)' : 'rgba(92, 225, 230, 0.55)');
        grad.addColorStop(1, 'rgba(255, 125, 55, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(ex, ey, ringR, 0, Math.PI * 2); ctx.fill();
      });
      v.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(tgt.x + p.x, tgt.y + p.y, Math.max(1.4, p.size * (1 - progress * 0.45)), 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (v.kind === 'unison_verdant') {
      const allies = v.allies || [{ xRatio: 0.20, yRatio: 0.64 }, { xRatio: 0.38, yRatio: 0.72 }];
      const enemies = v.enemies || [{ xRatio: 0.62, yRatio: 0.32 }, { xRatio: 0.80, yRatio: 0.40 }];
      const ex = w * 0.71;
      const ey = h * 0.36;
      // 敵陣翠綠漩渦
      ctx.strokeStyle = 'rgba(85, 184, 116, 0.72)';
      ctx.lineWidth = 3.5;
      for (let r = 0; r < 2; r++) {
        ctx.beginPath();
        ctx.ellipse(ex, ey, (28 + progress * 68) * (1 + r * 0.25), (18 + progress * 40) * (1 + r * 0.25), progress * 2 + r, 0, Math.PI * 1.65);
        ctx.stroke();
      }
      enemies.forEach(en => {
        const g = ctx.createRadialGradient(w * en.xRatio, h * en.yRatio, 4, w * en.xRatio, h * en.yRatio, 48);
        g.addColorStop(0, 'rgba(130, 245, 180, 0.55)');
        g.addColorStop(1, 'rgba(85, 184, 116, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(w * en.xRatio, h * en.yRatio, 48, 0, Math.PI * 2); ctx.fill();
      });
      // 我方治癒光環
      allies.forEach(al => {
        const ax = w * al.xRatio;
        const ay = h * al.yRatio;
        ctx.strokeStyle = 'rgba(114, 239, 221, 0.82)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(ax, ay + 12 - progress * 26, 26 + progress * 14, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      v.particles.forEach(p => {
        ctx.save();
        ctx.translate(ex + p.x, ey + p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.25, p.size * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (v.kind === 'unison_bounce' || v.kind === 'unison_miracle') {
      const allies = v.allies || [{ xRatio: 0.20, yRatio: 0.64 }, { xRatio: 0.38, yRatio: 0.72 }];
      const ex = w * 0.71;
      const ey = h * 0.36;
      if (progress < 0.55) {
        const p = progress / 0.55;
        allies.forEach((al, idx) => {
          const sx = w * al.xRatio;
          const sy = h * al.yRatio;
          const mx = sx + (ex - sx) * p;
          const my = sy + (ey - sy) * p - Math.sin(p * Math.PI) * 78;
          ctx.fillStyle = idx === 0 ? 'rgba(255, 209, 102, 0.85)' : 'rgba(255, 130, 175, 0.85)';
          ctx.beginPath(); ctx.arc(mx, my, 9 * (1 - p * 0.35), 0, Math.PI * 2); ctx.fill();
        });
      }
      for (let r = 0; r < 2; r++) {
        ctx.strokeStyle = r === 0 ? 'rgba(255, 209, 102, 0.88)' : 'rgba(255, 140, 185, 0.72)';
        ctx.lineWidth = Math.max(1.2, 4.5 * (1 - progress));
        ctx.beginPath();
        ctx.ellipse(ex, ey, 22 + progress * (76 + r * 26), 14 + progress * (42 + r * 14), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      v.particles.forEach(p => {
        ctx.save();
        ctx.translate(ex + p.x, ey + p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        drawMiniStarPath(ctx, p.size);
        ctx.fill();
        ctx.restore();
      });
    } else if (v.kind === 'unison_aurora') {
      const enemies = v.enemies || [{ xRatio: 0.62, yRatio: 0.32 }, { xRatio: 0.80, yRatio: 0.40 }];
      const aur = ctx.createLinearGradient(0, h * 0.14, w, h * 0.48);
      aur.addColorStop(0, 'rgba(114, 239, 221, 0.45)');
      aur.addColorStop(0.5, 'rgba(165, 135, 255, 0.52)');
      aur.addColorStop(1, 'rgba(124, 224, 244, 0.45)');
      ctx.fillStyle = aur;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.18 + Math.sin(time * 4) * 10);
      ctx.quadraticCurveTo(w * 0.5, h * 0.04, w, h * 0.22 + Math.cos(time * 4) * 10);
      ctx.lineTo(w, h * 0.44);
      ctx.quadraticCurveTo(w * 0.5, h * 0.26, 0, h * 0.40);
      ctx.closePath();
      ctx.fill();

      enemies.forEach(en => {
        const ex = w * en.xRatio;
        const ey = h * en.yRatio;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(time * 2.2);
        ctx.strokeStyle = '#90E0EF';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const ang = (s / 6) * Math.PI * 2;
          const r = 34;
          if (s === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      });
      v.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(w * 0.71 + p.x, h * 0.36 + p.y, Math.max(1.5, p.size * 0.45), 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (v.kind === 'unison_meteor') {
      const elapsed = progress * v.maxLife;
      v.meteors.forEach(m => {
        if (elapsed < m.delay) return;
        const mp = Math.min(1, (elapsed - m.delay) / m.duration);
        const mx = w * (m.startX + (m.endX - m.startX) * mp);
        const my = h * (m.startY + (m.endY - m.startY) * mp);
        if (mp < 1) {
          ctx.strokeStyle = 'rgba(255, 130, 46, 0.85)';
          ctx.lineWidth = m.radius * 0.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx - 26, my - 34);
          ctx.stroke();
          ctx.fillStyle = '#FFE066';
          ctx.beginPath(); ctx.arc(mx, my, m.radius * 0.65, 0, Math.PI * 2); ctx.fill();
        } else {
          const after = Math.min(1, (elapsed - m.delay - m.duration) / 0.45);
          ctx.strokeStyle = `rgba(255, 110, 50, ${0.85 * (1 - after)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(w * m.endX, h * m.endY, 14 + after * 42, 8 + after * 24, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      v.particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(w * 0.71 + p.x, h * 0.36 + p.y, Math.max(1.4, p.size * (1 - progress * 0.4)), 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (v.kind === 'heal_aura') {
      const ringGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
      ringGrad.addColorStop(0, 'rgba(130, 245, 180, 0.42)');
      ringGrad.addColorStop(1, 'rgba(85, 184, 116, 0)');
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(114, 239, 175, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 14 - progress * 34, 28 + progress * 10, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      v.particles.forEach(p => {
        const px = cx + p.x;
        const py = cy + p.y;
        ctx.fillStyle = p.color;
        if (p.isCross) {
          ctx.fillRect(px - p.size * 0.7, py - 1.2, p.size * 1.4, 2.4);
          ctx.fillRect(px - 1.2, py - p.size * 0.7, 2.4, p.size * 1.4);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else if (v.kind === 'element_hit') {
      const ringColorMap = {
        fire: 'rgba(255, 118, 46, 0.78)',
        electric: 'rgba(255, 214, 102, 0.82)',
        water: 'rgba(72, 185, 240, 0.78)',
        ice: 'rgba(124, 224, 244, 0.82)',
        grass: 'rgba(85, 184, 116, 0.78)',
        earth: 'rgba(188, 108, 37, 0.75)',
        psychic: 'rgba(199, 125, 255, 0.82)',
        normal: 'rgba(255, 209, 102, 0.75)'
      };
      ctx.strokeStyle = ringColorMap[v.element] || ringColorMap.normal;
      ctx.lineWidth = Math.max(1.2, 3.2 * (1 - progress));
      ctx.beginPath();
      ctx.arc(cx, cy, 12 + progress * 36, 0, Math.PI * 2);
      ctx.stroke();

      v.particles.forEach(p => {
        ctx.save();
        ctx.translate(cx + p.x, cy + p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.55, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size * 0.55, 0);
          ctx.closePath(); ctx.fill();
        } else if (p.shape === 'leaf') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.2, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1.2, p.size * (1 - progress * 0.35)), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    ctx.restore();
  }
}

function updateAndDrawBattleComboVfx(ctx, w, h, animDt, time) {
  renderComboVfxList(ctx, battle.comboVfx, w, h, animDt, time);
}

function updateAndDrawArenaComboVfx(ctx, w, h, dt, time) {
  renderComboVfxList(ctx, arenaState.vfx, w, h, dt, time);
}

function startBattle(wildObj) {
  state.mode = 'BATTLE';
  battle.isBoss = false;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = [];
  battle.bossIndex = 0;
  battle.sentToRanchMsg = '';
  battle.activeWildRef = wildObj;
  battle.enemy = createPiggyInstance(wildObj.speciesId, wildObj.level, Boolean(wildObj.isShiny));
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();

  state.dexSeen.add(wildObj.speciesId);
  saveGameState(false);

  if (getLeadPiggy().hp <= 0) {
    const aliveIdx = state.party.findIndex(p => p.hp > 0);
    if (aliveIdx >= 0) state.activeIndex = aliveIdx;
  }

  SoundFX.oink();
  if (battle.enemy.isShiny) setTimeout(() => SoundFX.evolve(), battleDelay(160));
  else setTimeout(() => SoundFX.encounter(), battleDelay(160));

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(
      battle.enemy.isShiny
        ? `✨ 好幸運！野生的【閃光${battle.enemy.name}】閃耀登場了！`
        : `野生的【${battle.enemy.name}】跳出來了！請選擇行動！`
    );
    flash.classList.remove('active');
  }, battleDelay(220));
}

function startBossBattle(bossNpc = activeBossNpc) {
  state.mode = 'BATTLE';
  battle.isBoss = true;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.bossNpc = bossNpc;
  battle.championStageIndex = 0;
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';

  let rawTeam;
  if (bossNpc === 'champion') {
    rawTeam = CHAMPION_LEAGUE_STAGES[0].team;
  } else if (bossNpc === 'sherry') {
    rawTeam = SHERRY_BOSS_TEAM;
  } else if (bossNpc === 'prof') {
    rawTeam = PROF_BOSS_TEAM;
  } else if (bossNpc === 'ahai') {
    rawTeam = AHAI_BOSS_TEAM;
  } else if (bossNpc === 'dojo') {
    rawTeam = DOJO_BOSS_TEAM;
  } else if (bossNpc === 'leo') {
    rawTeam = LEO_BOSS_TEAM;
  } else if (bossNpc === 'amei') {
    rawTeam = [
      { speciesId: 'lava_boar', level: 12 },
      { speciesId: 'sulfboar',  level: 12 },
      { speciesId: 'steamhog',  level: 12 }
    ];
  } else {
    rawTeam = [
      { speciesId: 'mushroom_king', level: 10 },
      { speciesId: 'wave_pig',      level: 10 },
      { speciesId: 'lava_boar',     level: 10 }
    ];
  }

  battle.bossQueue = rawTeam.map(t => createPiggyInstance(t.speciesId, applyHardModeLevel(t.level, true)));
  battle.bossIndex = 0;
  battle.enemy = battle.bossQueue[0];
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();

  state.dexSeen.add(battle.enemy.speciesId);
  saveGameState(false);

  if (getLeadPiggy().hp <= 0) {
    const aliveIdx = state.party.findIndex(p => p.hp > 0);
    if (aliveIdx >= 0) state.activeIndex = aliveIdx;
  }

  SoundFX.oink();
  setTimeout(() => SoundFX.encounter(), battleDelay(160));

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('boss-dialog-modal').classList.add('hidden');
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    const { title } = getBossDisplayInfo(bossNpc, 0);
    setBattleLog(
      bossNpc === 'champion'
        ? `👑 ${title} 登場！派出了第 1 隻王牌【${battle.enemy.name}】！`
        : `⚔️ ${title}派出了第 1 隻王牌【${battle.enemy.name}】！`
    );
    flash.classList.remove('active');
  }, battleDelay(220));
}

function startAltarBattle(altar) {
  if (!altar) return;
  state.mode = 'BATTLE';
  battle.isBoss = false;
  battle.altarKey = altar.key;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = [];
  battle.bossIndex = 0;
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';
  const lv = applyHardModeLevel(altar.level, true);
  battle.enemy = createPiggyInstance(altar.speciesId, lv, false);
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();

  state.dexSeen.add(altar.speciesId);
  saveGameState(false);

  if (getLeadPiggy().hp <= 0) {
    const aliveIdx = state.party.findIndex(p => p.hp > 0);
    if (aliveIdx >= 0) state.activeIndex = aliveIdx;
  }

  SoundFX.evolve();
  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('boss-dialog-modal').classList.add('hidden');
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(`🌟 【${altar.altarName}】的傳說神獸【${battle.enemy.name}】降臨了！可用香甜松露嘗試收服！`);
    flash.classList.remove('active');
  }, battleDelay(220));
}

function setBattleLog(msg) {
  document.getElementById('battle-log').textContent = msg;
}

function getEstimatedCatchRate() {
  if (!battle.enemy) return 0.4;
  const missingRatio = 1 - (battle.enemy.hp / battle.enemy.maxHp);
  const statusBonus = battle.enemy.status ? 0.16 : 0;
  const base = battle.altarKey ? 0.24 : 0.35;
  const rate = base + missingRatio * 0.48 + statusBonus;
  return Math.min(0.95, Math.max(0.18, rate));
}

function formatFighterStatusHtml(pig) {
  const tags = [];
  if (pig.heldItem && HELD_ITEMS_DB[pig.heldItem]) {
    const it = HELD_ITEMS_DB[pig.heldItem];
    tags.push(`<span class="held-item-pill">${it.icon} ${it.name}</span>`);
  }
  if (pig.status && STATUS_INFO[pig.status.type]) {
    tags.push(`<span class="status-tag ${STATUS_INFO[pig.status.type].className}">${STATUS_INFO[pig.status.type].label}</span>`);
  }
  if ((pig.shieldTurns || 0) > 0) {
    tags.push(`<span class="status-tag status-shield">🛡️ 護盾(${pig.shieldTurns})</span>`);
  }
  if ((pig.statStage || 0) > 0) {
    tags.push(`<span class="status-tag status-shield">⬆️ +${pig.statStage * 15}%</span>`);
  }
  return tags.join(' ');
}

function renderBattleUI() {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  if (!playerPig || !enemyPig) return;

  const { owner: bossOwner, title: bossTitle } = getBossDisplayInfo(battle.bossNpc, battle.championStageIndex);
  document.getElementById('enemy-name').textContent = battle.isCustomGym
    ? `${battle.customGymChallengerName || '踢館者'} · ${enemyPig.name} (${battle.bossIndex + 1}/${battle.bossQueue.length})`
    : battle.isDreamMaze
    ? (battle.isDreamBoss ? `🌀 ${NIGHTMARE_GUARDIAN_CONFIG.title}` : `💤 夢境幻獸 ${enemyPig.name}`)
    : battle.isBoss
    ? (battle.bossNpc === 'champion'
        ? `${bossTitle} · ${enemyPig.name} (${battle.bossIndex + 1}/3)`
        : `${bossOwner} ${enemyPig.name} (${battle.bossIndex + 1}/3)`)
    : battle.altarKey
    ? `🌟 神獸 ${enemyPig.name}`
    : `${enemyPig.isShiny ? '✨ 閃光' : '野生'}${enemyPig.name}`;
  document.getElementById('enemy-meta').textContent = `${formatElementLabels(enemyPig)} · Lv.${enemyPig.level}`;
  const enemyKey = `${enemyPig.uid || enemyPig.speciesId}_${battle.bossIndex}_${battle.championStageIndex}_${enemyPig.maxHp}`;
  animateCardHpState(
    battleCardHpAnim.enemy,
    enemyKey,
    enemyPig.hp,
    enemyPig.maxHp,
    {
      cardEl: document.getElementById('enemy-fighter-card'),
      fillEl: document.getElementById('enemy-hp-bar'),
      trailEl: document.getElementById('enemy-hp-trail'),
      textEl: document.getElementById('enemy-hp-text'),
      deltaEl: document.getElementById('enemy-hp-delta')
    },
    (hpVal, maxVal) => `HP ${hpVal}/${maxVal}`
  );
  document.getElementById('enemy-status-slot').innerHTML = formatFighterStatusHtml(enemyPig);

  document.getElementById('player-name').textContent = (playerPig.isShiny ? '✨ ' : '') + playerPig.name;
  document.getElementById('player-meta').textContent = `${formatElementLabels(playerPig)} · Lv.${playerPig.level}`;
  const playerKey = `${playerPig.uid || playerPig.speciesId}_${playerPig.maxHp}`;
  animateCardHpState(
    battleCardHpAnim.player,
    playerKey,
    playerPig.hp,
    playerPig.maxHp,
    {
      cardEl: document.getElementById('player-fighter-card'),
      fillEl: document.getElementById('player-hp-bar'),
      trailEl: document.getElementById('player-hp-trail'),
      textEl: document.getElementById('player-hp-text'),
      deltaEl: document.getElementById('player-hp-delta')
    },
    (hpVal, maxVal) => `HP ${hpVal}/${maxVal}`
  );
  document.getElementById('player-status-slot').innerHTML = formatFighterStatusHtml(playerPig);

  const grid = document.getElementById('skill-grid');
  grid.innerHTML = '';
  const locked = battle.phase !== 'PLAYER_INPUT';

  playerPig.skills.forEach(skillId => {
    const sk = SKILLS_DB[skillId];
    if (!sk) return;
    const el = ELEMENT_INFO[sk.element];
    const effMult = sk.power > 0 ? getTypeEffectiveness(sk.element, enemyPig) : 1.0;

    let comboText = '';
    if (sk.power === 0) {
      comboText = sk.shieldTurns ? '🛡️ 減傷護盾＆回血' : '💚 回復體力＆狀態';
    } else if (enemyPig.status?.type === 'wet' && sk.element === 'ice') {
      comboText = '🧊 連鎖：絕對零度！';
    } else if (enemyPig.status?.type === 'wet' && (sk.element === 'electric' || sk.paralyzeIfWet)) {
      comboText = '⚡ 連鎖：感電麻痺！';
    } else if (enemyPig.status?.type === 'flammable' && sk.element === 'fire') {
      comboText = '🔥 連鎖：爆燃引爆！';
    } else if (effMult >= 2.0) {
      comboText = '✨ 雙倍克制！';
    } else if (effMult > 1.05) {
      comboText = '✨ 效果絕佳！';
    } else if (sk.priority) {
      comboText = '💨 先制出招！';
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-btn' + (comboText.includes('連鎖') ? ' combo-ready' : '');
    btn.disabled = locked;
    btn.innerHTML = `
      <div class="skill-top">
        <span class="skill-name">${sk.name}</span>
        <span class="skill-type-label ${el.badgeClass}">${el.label}</span>
      </div>
      <div class="skill-desc">${sk.desc}</div>
      ${comboText ? `<div class="skill-combo-hint">${comboText}</div>` : ''}
    `;
    btn.addEventListener('click', () => executePlayerSkill(sk));
    grid.appendChild(btn);
  });

  const noCatchOrFlee = battle.isBoss || battle.isDreamMaze || battle.isCustomGym;
  const catchBtn = document.getElementById('btn-catch');
  catchBtn.disabled = locked || noCatchOrFlee || state.bag.truffles <= 0;
  document.getElementById('catch-rate-hint').textContent = battle.isCustomGym
    ? '守館戰不可捕捉'
    : battle.isDreamMaze
    ? '夢境內不可捕捉'
    : battle.isBoss
    ? '頭目戰不可捕捉'
    : `剩餘 ${state.bag.truffles} · 成功率 ${Math.round(getEstimatedCatchRate() * 100)}%`;

  document.getElementById('btn-battle-team').disabled = locked;
  document.getElementById('battle-apple-hint').textContent = battle.isDreamMaze ? `單人領隊 · 蘋果 ×${state.bag.apples}` : `蘋果 ×${state.bag.apples}`;
  document.getElementById('btn-flee').disabled = locked || noCatchOrFlee;
  const mapReturnHint = {
    starlight_lake: '返回星光湖畔',
    crystal_cavern: '返回水晶洞窟',
    aurora_snowfield: '返回極光雪原',
    champion_hall: '返回冠軍神殿',
    acorn_woods: '返回橡果森林',
    lava_spa: '返回溫泉鄉',
    village: '返回村莊'
  }[state.currentMap] || '返回地圖';
  document.getElementById('flee-sub-hint').textContent = battle.isCustomGym
    ? '守館戰不可逃跑'
    : battle.isDreamMaze
    ? '夢境試煉不可逃跑'
    : battle.isBoss
    ? '頭目戰不可逃跑'
    : mapReturnHint;
  if (state.mode === 'BATTLE' && battle.phase === 'PLAYER_INPUT' && state.battleAuto) {
    scheduleAutoBattleTurn();
  }
}

function getEffectiveSpeed(creature, skill = null, turnNumber = battle.turnNumber) {
  let spd = (creature.spd || 11) * (1 + 0.15 * (creature.statStage || 0));
  const spTrait = getSpeciesTrait(creature);
  if (turnNumber === 1 && spTrait.firstTurnSpdMult) {
    spd *= spTrait.firstTurnSpdMult;
  }
  if (creature.status?.type === 'slowed') {
    spd *= 0.6;
  }
  if (creature.status?.type === 'frost' && !spTrait.immuneFrost) {
    spd *= 0.70;
  }
  if (battle.isCustomGym && battle.customGymRule === 'turbo') {
    spd *= 1.5;
  }
  return spd + (skill?.priority || 0) * 1000;
}

function computeAttack(attacker, defender, skill) {
  if (!skill.power || skill.power <= 0) {
    let healAmount = 0;
    let healBoosted = false;
    let teamHealedCount = 0;
    if (skill.teamHealPct) {
      if (attacker !== battle.enemy) {
        state.party.forEach(ally => {
          if (ally.hp > 0) {
            const rawH = Math.max(6, Math.round(ally.maxHp * skill.teamHealPct));
            const hRes = applyHealingWithTrait(ally, rawH);
            ally.status = null;
            if (ally === attacker) {
              healAmount = hRes.healAmount;
              healBoosted = hRes.boosted;
            }
            teamHealedCount += 1;
          }
        });
      } else {
        const rawH = Math.max(6, Math.round(attacker.maxHp * skill.teamHealPct));
        const hRes = applyHealingWithTrait(attacker, rawH);
        healAmount = hRes.healAmount;
        healBoosted = hRes.boosted;
        attacker.status = null;
        teamHealedCount = 1;
      }
    } else if (skill.healPct) {
      const rawHeal = Math.max(5, Math.round(attacker.maxHp * skill.healPct));
      const hRes = applyHealingWithTrait(attacker, rawHeal);
      healAmount = hRes.healAmount;
      healBoosted = hRes.boosted;
    }
    if (skill.clearStatus) {
      attacker.status = null;
    }
    if (skill.shieldTurns) {
      attacker.shieldTurns = Math.max(attacker.shieldTurns || 0, skill.shieldTurns + 1);
    }
    let statBoosted = 0;
    if (skill.statBoostStage) {
      attacker.statStage = Math.min(4, (attacker.statStage || 0) + skill.statBoostStage);
      statBoosted = skill.statBoostStage;
    }
    return {
      isSupport: true,
      healAmount,
      healBoosted,
      teamHealedCount,
      statBoosted,
      cleared: Boolean(skill.clearStatus || skill.teamHealPct),
      shieldAdded: Boolean(skill.shieldTurns)
    };
  }

  // 攜帶道具：避雷針徽章完全免疫電系傷害
  if (defender.heldItem === 'lightning_rod' && skill.element === 'electric') {
    return {
      isSupport: false,
      damage: 0,
      immuneMsg: '⚡ 避雷針徽章吸收了電擊，完全沒有受到傷害！'
    };
  }

  const atkTrait = getSpeciesTrait(attacker);
  const defTrait = getSpeciesTrait(defender);
  const mult = getTypeEffectiveness(skill.element, defender);
  let effectivenessMsg = '';
  if (mult >= 2.0) {
    effectivenessMsg = '效果超級絕佳！！';
  } else if (mult > 1.05) {
    effectivenessMsg = '效果絕佳！';
  } else if (mult < 0.95) {
    effectivenessMsg = '效果不太理想…';
  }

  let critChance = 0.10 + ((attacker.spd || 11) - (defender.spd || 11)) * 0.008;
  if (atkTrait.auroraCritBonus && (isNightMode() || state.currentMap === 'aurora_snowfield')) {
    critChance += atkTrait.auroraCritBonus;
  }
  if (atkTrait.id === 'bat') critChance += 0.08;
  if (attacker.heldItem === 'lucky_carrot') {
    critChance += atkTrait.id === 'rabbit' ? 0.38 : 0.28;
  }
  if (battle.isDreamMaze && attacker !== battle.enemy && battle.dreamBlessings.includes('crit_25')) {
    critChance += 0.25;
  }
  critChance = Math.min(0.75, Math.max(0.06, critChance));
  const isCrit = Math.random() < critChance;
  const critMult = isCrit ? 1.35 : 1.0;

  let effAtk = attacker.atk * (1 + 0.15 * (attacker.statStage || 0));
  let effDef = defender.def;
  let ignoredDefBuffs = false;
  if (!skill.ignoreDefBuffs) {
    if ((defender.statStage || 0) > 0) effDef *= (1 + 0.15 * defender.statStage);
    if (defender.heldItem === 'heavy_rock') effDef *= 1.20;
  } else {
    if ((defender.statStage || 0) > 0 || (defender.shieldTurns || 0) > 0 || defender.heldItem === 'heavy_rock' || defTrait.allDamageMult) {
      ignoredDefBuffs = true;
    }
  }
  if (skill.contact && atkTrait.armorPierceRatio) {
    effDef *= (1 - atkTrait.armorPierceRatio);
  }

  const rawBase = skill.power * (effAtk / Math.max(6, effDef));
  let damage = Math.max(4, Math.round(rawBase * mult * critMult * (0.94 + Math.random() * 0.12)));

  // 進攻端種族被動特性
  if (atkTrait.waterContactMult && (skill.element === 'water' || skill.element === 'ice' || skill.contact)) {
    damage = Math.round(damage * atkTrait.waterContactMult);
  }
  if (atkTrait.statusSkillMult && (skill.inflictStatus || skill.paralyzeIfWet)) {
    damage = Math.round(damage * atkTrait.statusSkillMult);
  }
  if (atkTrait.nightPowerMult && (isNightMode() || state.currentMap === 'crystal_cavern')) {
    damage = Math.round(damage * atkTrait.nightPowerMult);
  }
  if (atkTrait.electricRangedMult && (skill.element === 'electric' || !skill.contact)) {
    damage = Math.round(damage * atkTrait.electricRangedMult);
  }
  if (atkTrait.auroraPowerMult && (isNightMode() || state.currentMap === 'aurora_snowfield')) {
    damage = Math.round(damage * atkTrait.auroraPowerMult);
  }
  if (atkTrait.iceWaterMult && (skill.element === 'ice' || skill.element === 'water')) {
    damage = Math.round(damage * atkTrait.iceWaterMult);
  }
  if (atkTrait.mythicAtkMult) {
    damage = Math.round(damage * atkTrait.mythicAtkMult);
  }

  // 夢境迷宮祝福卡加成 & 自訂道館場地規則加成
  if (battle.isDreamMaze) {
    if (attacker !== battle.enemy && battle.dreamBlessings.includes('atk_up_30')) {
      damage = Math.round(damage * 1.30);
    }
    if (defender !== battle.enemy && battle.dreamBlessings.includes('shield_25')) {
      damage = Math.max(3, Math.round(damage * 0.75));
    }
  }
  if (battle.isCustomGym) {
    if (battle.customGymRule === 'storm' && (skill.element === 'water' || skill.element === 'electric')) {
      damage = Math.round(damage * 1.25);
    } else if (battle.customGymRule === 'turbo') {
      damage = Math.round(damage * 1.25);
    }
  }

  // 進攻端攜帶道具加成
  if (attacker.heldItem === 'ancient_acorn') {
    damage = Math.round(damage * (atkTrait.id === 'squirrel' ? 1.22 : 1.15));
  } else if (attacker.heldItem === 'glow_ore') {
    damage = Math.round(damage * 1.05);
  }

  // 防守端種族被動特性減傷
  let thickFatTriggered = false;
  if (!skill.ignoreDefBuffs && (skill.element === 'fire' || skill.element === 'water') && defTrait.fireWaterDamageMult) {
    damage = Math.max(3, Math.round(damage * defTrait.fireWaterDamageMult));
    thickFatTriggered = true;
  }
  if (!skill.ignoreDefBuffs && defTrait.allDamageMult) {
    damage = Math.max(3, Math.round(damage * defTrait.allDamageMult));
  }

  // 屬性連鎖反應：潮濕+電=感電麻痺 / 易燃+火=爆燃 / 潮濕+冰=絕對零度
  let comboTriggered = null;
  if (defender.status?.type === 'wet' && (skill.element === 'electric' || skill.paralyzeIfWet)) {
    damage = Math.round(damage * 1.5) + 6;
    if (!isStatusImmune(defender)) defender.status = { type: 'paralyzed', turns: 1 };
    comboTriggered = 'shock';
  } else if (defender.status?.type === 'flammable' && skill.element === 'fire') {
    damage = Math.round(damage * 1.8) + 8;
    defender.status = null;
    comboTriggered = 'blast';
  } else if (defender.status?.type === 'wet' && skill.element === 'ice') {
    damage = Math.round(damage * 1.65) + 8;
    if (!isStatusImmune(defender)) defender.status = { type: 'frozen', turns: 1 };
    comboTriggered = 'absolute_zero';
  }

  let shieldBlocked = false;
  if (!skill.ignoreDefBuffs && (defender.shieldTurns || 0) > 0) {
    damage = Math.max(3, Math.round(damage * 0.6));
    shieldBlocked = true;
  }

  const prevHp = defender.hp;
  let bondSurvived = false;
  if (defender !== battle.enemy && prevHp > 1 && prevHp - damage <= 0 && (defender.affection || 0) >= 3 && Math.random() < 0.25) {
    defender.hp = 1;
    bondSurvived = true;
  } else {
    defender.hp = Math.max(0, prevHp - damage);
  }

  // 貝殼鈴鐺吸血 + 夢境櫻花汲取祝福 + 攻擊附帶回血招式
  let lifestealHeal = 0;
  if (attacker.heldItem === 'shell_bell' && damage > 0 && attacker.hp > 0) {
    const h = Math.max(2, Math.round(damage * 0.10));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + h);
    lifestealHeal += h;
  }
  if (battle.isDreamMaze && attacker !== battle.enemy && battle.dreamBlessings.includes('vampire_15') && damage > 0 && attacker.hp > 0) {
    const h = Math.max(2, Math.round(damage * 0.15));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + h);
    lifestealHeal += h;
  }
  let skillHealAmount = 0;
  if (skill.healPct && attacker.hp > 0) {
    const hRes = applyHealingWithTrait(attacker, Math.max(3, Math.round(attacker.maxHp * skill.healPct)));
    skillHealAmount = hRes.healAmount;
  }

  // 刺蝟族被動特性【尖刺外皮】：受到近距離物理接觸攻擊時反彈 15% 傷害
  let reflectDamage = 0;
  if (skill.contact && defTrait.contactReflectRatio && damage > 0) {
    reflectDamage = Math.max(2, Math.round(damage * defTrait.contactReflectRatio));
    attacker.hp = Math.max(0, attacker.hp - reflectDamage);
  }

  // 附帶護盾的攻擊招式（如：鐵壁反擊）
  let shieldAdded = false;
  if (skill.shieldTurns && attacker.hp > 0) {
    attacker.shieldTurns = Math.max(attacker.shieldTurns || 0, skill.shieldTurns + 1);
    shieldAdded = true;
  }

  let statusApplied = null;
  let statusBlockedByWish = false;
  const candidateStatus = skill.dualStatusPool
    ? skill.dualStatusPool[Math.floor(Math.random() * skill.dualStatusPool.length)]
    : skill.inflictStatus;
  if (!comboTriggered && candidateStatus && defender.hp > 0) {
    if (isStatusImmune(defender)) {
      statusBlockedByWish = true;
    } else {
      const blockedFrost = candidateStatus === 'frost' && defTrait.immuneFrost;
      if (!blockedFrost && Math.random() <= (skill.statusChance || 1)) {
        defender.status = {
          type: candidateStatus,
          turns: STATUS_INFO[candidateStatus].turns
        };
        statusApplied = candidateStatus;
      }
    }
  }

  return {
    isSupport: false,
    damage,
    bondSurvived,
    isCrit,
    effectivenessMsg,
    comboTriggered,
    statusApplied,
    statusBlockedByWish,
    ignoredDefBuffs,
    shieldBlocked,
    shieldAdded,
    thickFatTriggered,
    reflectDamage,
    lifestealHeal,
    skillHealAmount
  };
}

function pickBossSkill(enemyPig, playerPig) {
  const candidates = enemyPig.skills.map(id => SKILLS_DB[id]).filter(Boolean);
  if (enemyPig.hp < enemyPig.maxHp * 0.42) {
    const healMove = candidates.find(s => s.power === 0 && s.healPct);
    if (healMove && Math.random() < 0.65) return healMove;
  }
  if (playerPig.status?.type === 'wet') {
    const comboMove = candidates.find(s => s.element === 'electric' || s.paralyzeIfWet || s.element === 'ice');
    if (comboMove) return comboMove;
  }
  if (playerPig.status?.type === 'flammable') {
    const fire = candidates.find(s => s.element === 'fire' && s.power > 0);
    if (fire) return fire;
  }
  if (!playerPig.status && Math.random() < 0.65) {
    const statusSkill = candidates.find(s => s.inflictStatus);
    if (statusSkill) return statusSkill;
  }
  const superMove = candidates.find(s => s.power > 0 && getTypeEffectiveness(s.element, playerPig) > 1.05);
  if (superMove && Math.random() < 0.75) return superMove;
  const dmgMoves = candidates.filter(s => s.power > 0);
  const pool = dmgMoves.length > 0 && Math.random() < 0.8 ? dmgMoves : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickEnemySkill(enemyPig, playerPig) {
  if (battle.isBoss) return pickBossSkill(enemyPig, playerPig);
  const candidates = enemyPig.skills.map(id => SKILLS_DB[id]).filter(Boolean);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function chooseBestAutoSkill(playerPig, enemyPig) {
  const candidates = (playerPig.skills || []).map(id => SKILLS_DB[id]).filter(Boolean);
  if (candidates.length === 0) return null;

  if (playerPig.hp < playerPig.maxHp * 0.30) {
    const pureHeal = candidates.find(s => s.power === 0 && (s.healPct || s.teamHealPct));
    if (pureHeal) return pureHeal;
    const drainHeal = candidates.find(s => (s.healPct || s.teamHealPct) && s.power > 0);
    if (drainHeal) return drainHeal;
  }

  if (enemyPig.status?.type === 'wet') {
    const comboMoves = candidates
      .filter(s => s.power > 0 && (s.element === 'electric' || s.paralyzeIfWet || s.element === 'ice'))
      .sort((a, b) => b.power - a.power);
    if (comboMoves.length > 0 && !(enemyPig.heldItem === 'lightning_rod' && comboMoves[0].element === 'electric')) {
      return comboMoves[0];
    }
  }

  if (enemyPig.status?.type === 'flammable') {
    const fireMoves = candidates
      .filter(s => s.power > 0 && s.element === 'fire')
      .sort((a, b) => b.power - a.power);
    if (fireMoves.length > 0) return fireMoves[0];
  }

  const offensive = candidates.filter(s => s.power > 0);
  if (offensive.length > 0) {
    let best = offensive[0];
    let bestScore = -1;
    offensive.forEach(s => {
      if (enemyPig.heldItem === 'lightning_rod' && s.element === 'electric') return;
      const mult = getTypeEffectiveness(s.element, enemyPig);
      let score = s.power * mult * (s.priority ? 1.12 : 1.0);
      if (!enemyPig.status && s.inflictStatus) score += 6;
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    });
    return best;
  }

  return candidates[0];
}

function scheduleAutoBattleTurn() {
  clearTimeout(autoBattleTimer);
  autoBattleTimer = null;
  if (!state.battleAuto || state.mode !== 'BATTLE' || battle.phase !== 'PLAYER_INPUT') return;
  const partyModal = document.getElementById('party-modal');
  if (partyModal && !partyModal.classList.contains('hidden')) return;

  autoBattleTimer = setTimeout(() => {
    autoBattleTimer = null;
    if (!state.battleAuto || state.mode !== 'BATTLE' || battle.phase !== 'PLAYER_INPUT') return;
    const pModal = document.getElementById('party-modal');
    if (pModal && !pModal.classList.contains('hidden')) return;
    const playerPig = getLeadPiggy();
    const enemyPig = battle.enemy;
    if (!playerPig || !enemyPig || playerPig.hp <= 0 || enemyPig.hp <= 0) return;
    const sk = chooseBestAutoSkill(playerPig, enemyPig);
    if (sk) executePlayerSkill(sk);
  }, battleDelay(420));
}

function performPlayerAction(skill, onDone) {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;

  if (playerPig.status?.type === 'paralyzed' || playerPig.status?.type === 'sleep' || playerPig.status?.type === 'frozen') {
    const reason = playerPig.status.type === 'frozen'
      ? `🧊 ${playerPig.name} 被絕對零度冰封，這回合無法行動！`
      : playerPig.status.type === 'sleep'
      ? `💤 ${playerPig.name} 睡得香甜，這回合跳過了行動！`
      : `⚡ ${playerPig.name} 因感電麻痺而動彈不得！`;
    setBattleLog(reason);
    playerPig.status = null;
    SoundFX.hit();
    renderBattleUI();
    setTimeout(onDone, battleDelay(900));
    return;
  }

  setBattleLog(`${playerPig.name} 使出了「${skill.name}」！`);
  if (skill.power > 0) battle.playerOffset = { x: 26, y: -12 };

  setTimeout(() => {
    battle.playerOffset = { x: 0, y: 0 };
    if (skill.fullscreenVfx) {
      triggerBattleFullscreenVfx(skill.fullscreenVfx);
      triggerBattleShake(8, 0.45);
      SoundFX.evolve();
    }
    const res = computeAttack(playerPig, enemyPig, skill);

    if (res.immuneMsg) {
      SoundFX.tap();
      spawnBattleFx('⚡ 吸收免疫！', 0.72, 0.24, '#E0A81E', 'crit');
      setBattleLog(res.immuneMsg);
      renderBattleUI();
      setTimeout(onDone, battleDelay(900));
      return;
    }

    if (res.isSupport) {
      SoundFX.heal();
      if (res.healAmount > 0) {
        spawnBattleParticles('heart', 0.28, 0.72, 10);
        spawnBattleComboVfx('heal_aura', 0.28, 0.76);
        spawnBattleFx(`+${res.healAmount}${res.healBoosted ? ' 💚' : ''}`, 0.28, 0.60, '#55B874', 'crit');
      }
      if (res.shieldAdded) {
        spawnBattleParticles('star', 0.28, 0.72, 6);
        spawnBattleFx('🛡️ 護盾展開！', 0.28, 0.50, '#FF9F68', 'combo');
      }
      if (res.statBoosted) {
        spawnBattleParticles('star', 0.28, 0.72, 8);
        spawnBattleFx('✨ 全能力提升！', 0.28, 0.44, '#FF75A0', 'combo');
      }
      const parts = [];
      if (res.teamHealedCount > 1) parts.push(`全隊回復 50% 體力`);
      else if (res.healAmount > 0) parts.push(`回復了 ${res.healAmount} 點體力`);
      if (res.cleared) parts.push('淨化異常狀態');
      if (res.shieldAdded) parts.push('展開減傷護盾');
      if (res.statBoosted) parts.push('全能力大幅提升');
      setBattleLog(`${playerPig.name} 的「${skill.name}」${parts.join('並')}！`);
      renderBattleUI();
      setTimeout(onDone, battleDelay(950));
      return;
    }

    battle.enemyFlash = 1.0;
    const isSuperOrCrit = res.isCrit || res.effectivenessMsg.includes('絕佳');

    if (res.comboTriggered) {
      state.stats.combos = (state.stats.combos || 0) + 1;
      if (typeof trackBountyProgress === 'function') trackBountyProgress('trigger_combo', 1);
      if (typeof checkAchievements === 'function') checkAchievements();
    }
    if (res.effectivenessMsg && res.effectivenessMsg.includes('絕佳')) {
      if (typeof trackBountyProgress === 'function') trackBountyProgress('super_hit', 1);
    }

    if (res.comboTriggered === 'shock') {
      SoundFX.combo();
      triggerHaptic([35, 25, 60]);
      triggerBattleShake(9, 0.36);
      spawnBattleParticles('spark', 0.72, 0.44, 10);
      spawnBattleComboVfx('lightning_web', 0.72, 0.47, { element: 'electric' });
      spawnBattleFx('⚡ 感電麻痺！！', 0.72, 0.22, '#FFD166', 'combo');
      spawnBattleFx(`-${res.damage}`, 0.72, 0.36, '#FFD166', 'crit');
      setBattleLog(`⚡ 連鎖反應【感電麻痺】！對 ${enemyPig.name} 造成 ${res.damage} 傷害並使其麻痺！${res.reflectDamage ? `（🦔 尖刺反彈 ${res.reflectDamage}）` : ''}`);
    } else if (res.comboTriggered === 'blast') {
      SoundFX.combo();
      triggerHaptic([35, 25, 60]);
      triggerBattleShake(10, 0.38);
      spawnBattleParticles('spark', 0.72, 0.44, 12);
      spawnBattleComboVfx('flame_burst', 0.72, 0.47, { element: 'fire' });
      spawnBattleFx('🔥 爆燃引爆！！', 0.72, 0.22, '#FF7B47', 'combo');
      spawnBattleFx(`-${res.damage}`, 0.72, 0.36, '#FFD166', 'crit');
      setBattleLog(`🔥 連鎖反應【爆燃】！引爆易燃狀態造成 ${res.damage} 巨額傷害！${res.reflectDamage ? `（🦔 尖刺反彈 ${res.reflectDamage}）` : ''}`);
    } else if (res.comboTriggered === 'absolute_zero') {
      SoundFX.combo();
      triggerHaptic([40, 25, 65]);
      triggerBattleShake(10, 0.38);
      spawnBattleParticles('star', 0.72, 0.44, 12);
      spawnBattleComboVfx('absolute_zero', 0.72, 0.47, { element: 'ice' });
      spawnBattleFx('🧊 絕對零度！！', 0.72, 0.22, '#7CE0F4', 'combo');
      spawnBattleFx(`-${res.damage}`, 0.72, 0.36, '#7CE0F4', 'crit');
      setBattleLog(`🧊 連鎖反應【絕對零度】！將 ${enemyPig.name} 瞬間冰封並造成 ${res.damage} 傷害！${res.reflectDamage ? `（🦔 尖刺反彈 ${res.reflectDamage}）` : ''}`);
    } else {
      if (isSuperOrCrit) {
        SoundFX.superHit();
        triggerHaptic(35);
        triggerBattleShake(6.5, 0.24);
        spawnBattleParticles('star', 0.72, 0.44, 6);
        spawnBattleComboVfx('element_hit', 0.72, 0.47, { element: skill.element, count: 12 });
      } else {
        SoundFX.hit();
        spawnBattleParticles('spark', 0.72, 0.44, 4);
        spawnBattleComboVfx('element_hit', 0.72, 0.47, { element: skill.element, count: 7 });
      }
      spawnBattleFx(
        `-${res.damage}${res.isCrit ? '!' : ''}`,
        0.72, 0.34,
        isSuperOrCrit ? '#FFD166' : '#E56343',
        isSuperOrCrit ? 'crit' : 'normal'
      );
      if (res.isCrit) {
        spawnBattleFx('💥 暴擊！', 0.72, 0.20, '#FFD166', 'crit');
      } else if (res.effectivenessMsg) {
        spawnBattleFx(res.effectivenessMsg, 0.72, 0.20, res.effectivenessMsg.includes('絕佳') ? '#FFD166' : '#B8A89E', res.effectivenessMsg.includes('絕佳') ? 'crit' : 'normal');
      }
      let msg = `${playerPig.name} 的「${skill.name}」造成 ${res.damage} 傷害！`;
      if (res.ignoredDefBuffs) msg += '（✨ 無視防禦加成！）';
      if (res.thickFatTriggered) msg += '（🐷 厚脂肪減傷）';
      if (res.shieldBlocked) msg += '（護盾減傷）';
      if (res.shieldAdded) {
        spawnBattleFx('🛡️ 鐵壁！', 0.28, 0.50, '#9C6B3B', 'crit');
        msg += ' 🛡️ 展開鐵壁！';
      }
      if (res.isCrit) msg += ' 💥 暴擊命中！';
      if (res.effectivenessMsg) msg += ` ${res.effectivenessMsg}`;
      if (res.statusApplied) msg += ` 敵人陷入了【${STATUS_INFO[res.statusApplied].label}】！`;
      if (res.statusBlockedByWish) msg += ' 🌟 敵方【星願守護】免疫負面狀態！';
      if (res.reflectDamage > 0) msg += ` 🦔 敵方尖刺外皮反彈了 ${res.reflectDamage} 傷害！`;
      setBattleLog(msg);
    }

    const totalSelfHeal = (res.lifestealHeal || 0) + (res.skillHealAmount || 0);
    if (totalSelfHeal > 0 && playerPig.hp > 0) {
      spawnBattleComboVfx('heal_aura', 0.28, 0.76);
      spawnBattleFx(`+${totalSelfHeal}`, 0.28, 0.56, '#55B874', 'normal');
    }
    if (res.reflectDamage > 0) {
      battle.playerFlash = 0.85;
      spawnBattleFx(`🦔 -${res.reflectDamage}`, 0.28, 0.58, '#8D6E63', 'crit');
    }

    renderBattleUI();
    setTimeout(onDone, battleDelay(950));
  }, battleDelay(240));
}

function performEnemyAction(sk, onDone) {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const { owner: bossOwner } = getBossDisplayInfo(battle.bossNpc, battle.championStageIndex);
  const enemyTitle = battle.isBoss ? `${bossOwner} ${enemyPig.name}` : battle.altarKey ? `神獸 ${enemyPig.name}` : `野生${enemyPig.name}`;

  if (enemyPig.status?.type === 'paralyzed' || enemyPig.status?.type === 'sleep' || enemyPig.status?.type === 'frozen') {
    const reason = enemyPig.status.type === 'frozen'
      ? `🧊 ${enemyTitle} 被絕對零度冰封，這回合無法行動！`
      : enemyPig.status.type === 'sleep'
      ? `💤 ${enemyTitle} 正在沉睡，這回合無法行動！`
      : `⚡ ${enemyTitle} 因感電麻痺，這回合無法行動！`;
    setBattleLog(reason);
    enemyPig.status = null;
    renderBattleUI();
    setTimeout(onDone, battleDelay(900));
    return;
  }

  setBattleLog(`${enemyTitle} 使出了「${sk.name}」！`);
  if (sk.power > 0) battle.enemyOffset = { x: -26, y: 12 };

  setTimeout(() => {
    battle.enemyOffset = { x: 0, y: 0 };
    if (sk.fullscreenVfx) {
      triggerBattleFullscreenVfx(sk.fullscreenVfx);
      triggerBattleShake(7, 0.42);
    }
    const res = computeAttack(enemyPig, playerPig, sk);

    if (res.immuneMsg) {
      SoundFX.tap();
      spawnBattleFx('⚡ 免疫！', 0.28, 0.54, '#E0A81E', 'crit');
      setBattleLog(`我方攜帶的【避雷針徽章】吸收了 ${enemyTitle} 的電擊！`);
      renderBattleUI();
      setTimeout(onDone, battleDelay(900));
      return;
    }

    if (res.isSupport) {
      SoundFX.heal();
      if (res.healAmount > 0) {
        spawnBattleParticles('heart', 0.72, 0.44, 7);
        spawnBattleComboVfx('heal_aura', 0.72, 0.47);
        spawnBattleFx(`+${res.healAmount}${res.healBoosted ? ' 💚' : ''}`, 0.72, 0.32, '#55B874', 'crit');
      }
      if (res.shieldAdded) {
        spawnBattleParticles('star', 0.72, 0.44, 6);
        spawnBattleFx('🛡️ 護盾展開！', 0.72, 0.22, '#FF9F68', 'combo');
      }
      if (res.statBoosted) {
        spawnBattleParticles('star', 0.72, 0.44, 7);
        spawnBattleFx('✨ 能力提升！', 0.72, 0.16, '#FF75A0', 'combo');
      }
      setBattleLog(`${enemyTitle} 使用「${sk.name}」強化了自身！`);
      renderBattleUI();
      setTimeout(onDone, battleDelay(900));
      return;
    }

    battle.playerFlash = 1.0;
    const isSuperOrCrit = res.isCrit || res.effectivenessMsg.includes('絕佳');

    if (res.comboTriggered) {
      SoundFX.combo();
      triggerHaptic([40, 25, 55]);
      triggerBattleShake(9, 0.35);
      spawnBattleParticles('spark', 0.28, 0.72, 10);
      const vfxKind = res.comboTriggered === 'shock'
        ? 'lightning_web'
        : res.comboTriggered === 'absolute_zero'
        ? 'absolute_zero'
        : 'flame_burst';
      spawnBattleComboVfx(vfxKind, 0.28, 0.76, { element: sk.element });
      const comboBanner = res.comboTriggered === 'shock'
        ? '⚡ 感電麻痺！！'
        : res.comboTriggered === 'absolute_zero'
        ? '🧊 絕對零度！！'
        : '🔥 爆燃引爆！！';
      spawnBattleFx(comboBanner, 0.28, 0.54, res.comboTriggered === 'absolute_zero' ? '#7CE0F4' : '#FF7B47', 'combo');
    } else if (isSuperOrCrit) {
      SoundFX.superHit();
      triggerHaptic(30);
      triggerBattleShake(6, 0.24);
      spawnBattleParticles('spark', 0.28, 0.72, 6);
      spawnBattleComboVfx('element_hit', 0.28, 0.76, { element: sk.element, count: 11 });
    } else {
      SoundFX.hit();
      spawnBattleComboVfx('element_hit', 0.28, 0.76, { element: sk.element, count: 7 });
    }
    spawnBattleFx(
      `-${res.damage}${res.isCrit ? '!' : ''}`,
      0.28, 0.66,
      isSuperOrCrit ? '#FFD166' : '#E56343',
      isSuperOrCrit ? 'crit' : 'normal'
    );

    let msg = `${enemyTitle} 的「${sk.name}」造成 ${res.damage} 傷害！`;
    if (res.ignoredDefBuffs) msg += '（✨ 無視防禦加成！）';
    if (res.thickFatTriggered) msg += '（🐷 厚脂肪減傷！）';
    if (res.shieldBlocked) msg += '（護盾減傷！）';
    if (res.shieldAdded) {
      spawnBattleFx('🛡️ 鐵壁！', 0.72, 0.22, '#9C6B3B', 'crit');
      msg += ' 🛡️ 張開鐵壁！';
    }
    if (res.isCrit) msg += ' 💥 暴擊！';
    if (res.effectivenessMsg) msg += ` ${res.effectivenessMsg}`;
    if (res.statusApplied) msg += ` 我方陷入了【${STATUS_INFO[res.statusApplied].label}】！`;
    if (res.statusBlockedByWish) msg += ' 🌟 我方【星願守護】免疫負面狀態！';
    const totalEnemyHeal = (res.lifestealHeal || 0) + (res.skillHealAmount || 0);
    if (totalEnemyHeal > 0 && enemyPig.hp > 0) {
      spawnBattleComboVfx('heal_aura', 0.72, 0.47);
      spawnBattleFx(`+${totalEnemyHeal}`, 0.72, 0.28, '#55B874', 'normal');
    }
    if (res.reflectDamage > 0) {
      battle.enemyFlash = 0.85;
      spawnBattleFx(`🦔 -${res.reflectDamage}`, 0.72, 0.26, '#8D6E63', 'crit');
      msg += ` 🦔 尖刺外皮反彈 ${res.reflectDamage} 傷害！`;
    }
    if (res.bondSurvived) {
      SoundFX.evolve();
      triggerHaptic([25, 25, 45]);
      spawnBattleParticles('heart', 0.28, 0.72, 10);
      spawnBattleFx('💖 羈絆毅力！', 0.28, 0.48, '#FF5D8F', 'combo');
      msg = `💖 ${playerPig.name} 為了回應你的愛意，硬是撐住了攻擊！`;
    }
    setBattleLog(msg);
    renderBattleUI();
    setTimeout(onDone, battleDelay(900));
  }, battleDelay(240));
}

function executePlayerSkill(skill) {
  if (battle.phase !== 'PLAYER_INPUT') return;
  battle.phase = 'ANIMATING';
  renderBattleUI();

  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const enemySk = pickEnemySkill(enemyPig, playerPig);

  const playerSpd = getEffectiveSpeed(playerPig, skill, battle.turnNumber);
  const enemySpd = getEffectiveSpeed(enemyPig, enemySk, battle.turnNumber);
  let enemyFirst = enemySpd > playerSpd;

  const pQuick = playerPig.heldItem === 'quick_claw' && Math.random() < 0.35;
  const eQuick = enemyPig.heldItem === 'quick_claw' && Math.random() < 0.35;
  if (pQuick && !eQuick) {
    enemyFirst = false;
    spawnBattleFx('🐾 先制之爪！', 0.28, 0.44, '#D65A68', 'crit');
  } else if (eQuick && !pQuick) {
    enemyFirst = true;
    spawnBattleFx('🐾 先制之爪！', 0.72, 0.14, '#D65A68', 'crit');
  } else if (battle.turnNumber === 1) {
    if (!enemyFirst && getSpeciesTrait(playerPig).firstTurnSpdMult) {
      spawnBattleFx('🐰 飛毛腿先制！', 0.28, 0.48, '#73BA65', 'crit');
    } else if (enemyFirst && getSpeciesTrait(enemyPig).firstTurnSpdMult) {
      spawnBattleFx('🐰 飛毛腿搶攻！', 0.72, 0.18, '#73BA65', 'crit');
    }
  }

  if (enemyFirst) {
    performEnemyAction(enemySk, () => {
      if (playerPig.hp <= 0) handlePlayerFainted();
      else if (enemyPig.hp <= 0) handleBattleVictory();
      else {
        performPlayerAction(skill, () => {
          if (enemyPig.hp <= 0) handleBattleVictory();
          else if (playerPig.hp <= 0) handlePlayerFainted();
          else finishTurnCycle();
        });
      }
    });
  } else {
    performPlayerAction(skill, () => {
      if (enemyPig.hp <= 0) handleBattleVictory();
      else if (playerPig.hp <= 0) handlePlayerFainted();
      else {
        performEnemyAction(enemySk, () => {
          if (playerPig.hp <= 0) handlePlayerFainted();
          else if (enemyPig.hp <= 0) handleBattleVictory();
          else finishTurnCycle();
        });
      }
    });
  }
}

function runEnemyTurn() {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const sk = pickEnemySkill(enemyPig, playerPig);
  performEnemyAction(sk, () => {
    if (playerPig.hp <= 0) handlePlayerFainted();
    else if (enemyPig.hp <= 0) handleBattleVictory();
    else finishTurnCycle();
  });
}

function finishTurnCycle() {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const poisonEvents = [];

  // 攜帶道具：黃金松露 + 鈺鈺兔【星願守護】 + 夢境安眠暖流 + 自訂道館場地規則
  [
    { pig: playerPig, xRatio: 0.28, yRatio: 0.60, isPlayer: true },
    { pig: enemyPig, xRatio: 0.72, yRatio: 0.30, isPlayer: false }
  ].forEach(({ pig, xRatio, yRatio, isPlayer }) => {
    if (!pig || pig.hp <= 0) return;
    let healedTurn = false;
    if (pig.hp < pig.maxHp && pig.heldItem === 'gold_truffle') {
      const pct = getSpeciesGroup(pig) === 'pig' ? 0.15 : 0.10;
      const heal = Math.max(2, Math.round(pig.maxHp * pct));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`🍄 +${heal}`, xRatio, yRatio, '#E5A93B', 'normal');
      healedTurn = true;
    }
    if (pig.speciesId === 'yuyubun' && pig.hp < pig.maxHp) {
      const heal = Math.max(3, Math.round(pig.maxHp * 0.10));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`🌟 星願 +${heal}`, xRatio, yRatio - 0.06, '#FF75A0', 'normal');
      healedTurn = true;
    }
    if (isPlayer && battle.isDreamMaze && battle.dreamBlessings.includes('regen_10') && pig.hp < pig.maxHp) {
      const heal = Math.max(3, Math.round(pig.maxHp * 0.10));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`✨ 暖流 +${heal}`, xRatio, yRatio - 0.11, '#8CE99A', 'normal');
      healedTurn = true;
    }
    if (battle.isCustomGym && battle.customGymRule === 'regen' && pig.hp < pig.maxHp) {
      const heal = Math.max(3, Math.round(pig.maxHp * 0.12));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`🌿 +${heal}`, xRatio, yRatio - 0.11, '#55B874', 'normal');
      healedTurn = true;
    }
    if (healedTurn) {
      spawnBattleComboVfx('heal_aura', isPlayer ? 0.28 : 0.72, isPlayer ? 0.76 : 0.47);
    }
    if (battle.isCustomGym && battle.customGymRule === 'storm' && !pig.status && !isStatusImmune(pig) && Math.random() < 0.50) {
      pig.status = { type: 'wet', turns: STATUS_INFO.wet.turns };
      spawnBattleFx('⛈️ 潮濕！', xRatio, yRatio - 0.08, '#48B9F0', 'normal');
    }
  });

  if (enemyPig && enemyPig.hp > 0 && enemyPig.status?.type === 'poison') {
    const dmg = Math.max(4, Math.round(enemyPig.maxHp / 8));
    enemyPig.hp = Math.max(0, enemyPig.hp - dmg);
    spawnBattleFx(`☠️ -${dmg}`, 0.72, 0.34, '#9B51E0', 'crit');
    poisonEvents.push(`${enemyPig.name} 因硫磺中毒失去 ${dmg} HP`);
  }
  if (playerPig && playerPig.hp > 0 && playerPig.status?.type === 'poison') {
    const dmg = Math.max(4, Math.round(playerPig.maxHp / 8));
    playerPig.hp = Math.max(0, playerPig.hp - dmg);
    spawnBattleFx(`☠️ -${dmg}`, 0.28, 0.66, '#9B51E0', 'crit');
    poisonEvents.push(`${playerPig.name} 因硫磺中毒失去 ${dmg} HP`);
  }

  [playerPig, enemyPig].forEach(p => {
    if (!p) return;
    if (p.status && p.status.type !== 'paralyzed' && p.status.type !== 'sleep' && p.status.type !== 'frozen') {
      p.status.turns -= 1;
      if (p.status.turns <= 0) p.status = null;
    }
    if ((p.shieldTurns || 0) > 0) p.shieldTurns -= 1;
  });

  battle.turnNumber += 1;
  renderBattleUI();

  if (poisonEvents.length > 0) {
    SoundFX.hit();
    setBattleLog(`☠️ ${poisonEvents.join(' · ')}！`);
    setTimeout(() => {
      if (enemyPig && enemyPig.hp <= 0) handleBattleVictory();
      else if (playerPig && playerPig.hp <= 0) handlePlayerFainted();
      else {
        battle.phase = 'PLAYER_INPUT';
        renderBattleUI();
      }
    }, battleDelay(850));
    return;
  }

  battle.phase = 'PLAYER_INPUT';
  renderBattleUI();
}

function rollBattleLootDrops() {
  const dropTruffles = Math.random() < 0.75 ? (Math.random() < 0.3 ? 2 : 1) : 0;
  const dropBerries = Math.random() < 0.75 ? (Math.random() < 0.3 ? 2 : 1) : 0;
  const finalTruffles = dropTruffles === 0 && dropBerries === 0 ? 1 : dropTruffles;
  state.bag.wildTruffles += finalTruffles;
  state.bag.sweetBerries += dropBerries;

  const dropTags = [];
  if (finalTruffles > 0) dropTags.push(`🌰×${finalTruffles}`);
  if (dropBerries > 0) dropTags.push(`🫐×${dropBerries}`);

  // 中後期地圖與頭目戰有機會掉落元素進化石與攜帶道具
  const stonePoolMaps = ['acorn_woods', 'starlight_lake', 'crystal_cavern', 'aurora_snowfield', 'champion_hall'];
  const stoneChance = battle.isBoss ? 0.35 : stonePoolMaps.includes(state.currentMap) ? (isHardModeActive() ? 0.25 : 0.16) : 0;
  if (stoneChance > 0 && Math.random() < stoneChance) {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const st = EVO_STONES_DB[stId];
    if (st) {
      state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + 1;
      dropTags.push(`${st.icon}${st.name}`);
    }
  }

  const itemChance = battle.isBoss ? 0.25 : (state.currentMap === 'crystal_cavern' || state.currentMap === 'aurora_snowfield') ? 0.12 : 0;
  if (itemChance > 0 && Math.random() < itemChance) {
    const itemId = HELD_ITEM_ORDER[Math.floor(Math.random() * HELD_ITEM_ORDER.length)];
    const it = HELD_ITEMS_DB[itemId];
    if (it) {
      state.bag.heldItems[itemId] = (state.bag.heldItems[itemId] || 0) + 1;
      dropTags.push(`${it.icon}${it.name}`);
    }
  }

  return dropTags.length > 0 ? ` 獲得戰利品 ${dropTags.join(' ')}！` : '';
}

function handleBattleVictory() {
  battle.phase = 'END';
  const lead = getLeadPiggy();
  const gainedXp = (battle.isBoss ? 24 : 12) + battle.enemy.level * 5;
  const { leveledUp, evolvedToName } = awardPiggyXp(lead, gainedXp, true);
  const dropStr = rollBattleLootDrops();

  let lvMsg = '';
  if (evolvedToName) {
    SoundFX.evolve();
    triggerHaptic([40, 30, 40, 30, 80]);
    spawnBattleParticles('star', 0.28, 0.72, 14);
    spawnBattleParticles('heart', 0.28, 0.72, 8);
    spawnBattleFx(`✨ 進化：${evolvedToName}！`, 0.32, 0.56, '#FFD166', 'combo');
    lvMsg = ` ✨ 進化成了【${evolvedToName}】！`;
  } else if (leveledUp) {
    SoundFX.evolve();
    spawnBattleParticles('star', 0.28, 0.72, 10);
    spawnBattleFx(`🎉 Lv.${lead.level}！`, 0.30, 0.58, '#FFD166', 'crit');
    lvMsg = ` 🎉 ${lead.name} 升到 Lv.${lead.level} 了！`;
  } else {
    SoundFX.catchWin();
  }

  if (battle.isDreamMaze) {
    if (typeof dreamMazeState !== 'undefined' && dreamMazeState.cells[battle.dreamCellIndex]) {
      dreamMazeState.cells[battle.dreamCellIndex].cleared = true;
    }
    if (battle.isDreamBoss) {
      state.dreamMazeCleared = (state.dreamMazeCleared || 0) + 1;
      const stoneId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
      const stoneObj = EVO_STONES_DB[stoneId];
      state.bag.evoStones[stoneId] = (state.bag.evoStones[stoneId] || 0) + 1;
      state.bag.miracleFruits += 1;
      state.bag.wildTruffles += 2;
      state.stats.wins = (state.stats.wins || 0) + 1;
      if (typeof checkAchievements === 'function') checkAchievements();
      setBattleLog(`🏆 擊敗夢魘守衛！獲得 ${stoneObj.icon}${stoneObj.name}、🌟奇蹟果實×1、🌰野生松露×2！${lvMsg}`);
      setTimeout(() => endBattleToMap(true, false), battleDelay(1450));
    } else {
      state.stats.wins = (state.stats.wins || 0) + 1;
      if (typeof checkAchievements === 'function') checkAchievements();
      setBattleLog(`💤 擊退了夢境幻獸【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
      setTimeout(() => endBattleToMap(true, false), battleDelay(1200));
    }
    return;
  }

  if (battle.isCustomGym) {
    if (battle.bossIndex < battle.bossQueue.length - 1) {
      setBattleLog(`守衛成功擊敗踢館者的【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}`);
      setTimeout(() => {
        battle.bossIndex += 1;
        battle.enemy = battle.bossQueue[battle.bossIndex];
        battle.turnNumber = 1;
        battle.enemy.statStage = 0;
        state.dexSeen.add(battle.enemy.speciesId);
        battle.phase = 'PLAYER_INPUT';
        SoundFX.oink();
        setTimeout(() => SoundFX.encounter(), battleDelay(150));
        renderBattleUI();
        setBattleLog(`⚔️ ${battle.customGymChallengerName} 派出了第 ${battle.bossIndex + 1} 隻【${battle.enemy.name}】！`);
      }, battleDelay(1300));
      return;
    }

    state.customGym.winStreak = (state.customGym.winStreak || 0) + 1;
    state.customGym.totalWins = (state.customGym.totalWins || 0) + 1;
    const stoneId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const stoneObj = EVO_STONES_DB[stoneId];
    state.bag.evoStones[stoneId] = (state.bag.evoStones[stoneId] || 0) + 1;
    state.bag.wildTruffles += 2;
    if (state.customGym.winStreak % 3 === 0) state.bag.miracleFruits += 1;
    if (state.customGym.winStreak === 5) state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
    state.stats.wins = (state.stats.wins || 0) + 1;
    if (typeof trackBountyProgress === 'function') trackBountyProgress('win_any', 1);
    if (typeof checkAchievements === 'function') checkAchievements();
    setBattleLog(`🏛️ 榮譽道館守衛大獲全勝（連勝 ${state.customGym.winStreak} 場）！獲得 ${stoneObj.icon}${stoneObj.name} 與 🌰×2！${lvMsg}`);
    setTimeout(() => endBattleToMap(true, false), battleDelay(1450));
    return;
  }

  if (battle.isBoss) {
    const { owner: bossOwner, title: bossTitle } = getBossDisplayInfo(battle.bossNpc, battle.championStageIndex);
    if (battle.bossIndex < battle.bossQueue.length - 1) {
      setBattleLog(`打敗了${bossOwner}【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
      setTimeout(() => {
        battle.bossIndex += 1;
        battle.enemy = battle.bossQueue[battle.bossIndex];
        battle.turnNumber = 1;
        state.dexSeen.add(battle.enemy.speciesId);
        battle.phase = 'PLAYER_INPUT';
        SoundFX.oink();
        setTimeout(() => SoundFX.encounter(), battleDelay(150));
        renderBattleUI();
        setBattleLog(`⚔️ ${bossTitle}派出了第 ${battle.bossIndex + 1} 隻王牌【${battle.enemy.name}】！`);
      }, battleDelay(1350));
      return;
    }

    if (battle.bossNpc === 'champion' && battle.championStageIndex < CHAMPION_LEAGUE_STAGES.length - 1) {
      setBattleLog(`🎉 擊敗了【${bossTitle}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
      setTimeout(() => {
        battle.championStageIndex += 1;
        const nextStage = CHAMPION_LEAGUE_STAGES[battle.championStageIndex];
        battle.bossQueue = nextStage.team.map(t => createPiggyInstance(t.speciesId, applyHardModeLevel(t.level, true)));
        battle.bossIndex = 0;
        battle.enemy = battle.bossQueue[0];
        battle.turnNumber = 1;
        state.dexSeen.add(battle.enemy.speciesId);
        battle.phase = 'PLAYER_INPUT';
        SoundFX.evolve();
        renderBattleUI();
        setBattleLog(`👑 緊接著【${nextStage.title}】登場，派出第 1 隻王牌【${battle.enemy.name}】！`);
      }, battleDelay(1500));
      return;
    }

    if (battle.bossNpc === 'champion') state.championTrophy = true;
    else if (battle.bossNpc === 'sherry') state.chapter7Badge = true;
    else if (battle.bossNpc === 'prof') state.chapter6Badge = true;
    else if (battle.bossNpc === 'ahai') state.chapter5Badge = true;
    else if (battle.bossNpc === 'dojo') state.chapter4Badge = true;
    else if (battle.bossNpc === 'leo') state.chapter3Badge = true;
    else if (battle.bossNpc === 'amei') state.chapter2Badge = true;
    else state.chapter1Badge = true;

    state.stats.wins = (state.stats.wins || 0) + 1;
    if (typeof trackBountyProgress === 'function') trackBountyProgress('win_any', 1);
    if (typeof checkAchievements === 'function') checkAchievements();

    setBattleLog(`🏆 擊敗了${bossTitle}最後的王牌【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
    setTimeout(() => endBattleToMap(true, battle.bossNpc), battleDelay(1450));
    return;
  }

  state.stats.wins = (state.stats.wins || 0) + 1;
  if (typeof trackBountyProgress === 'function') {
    if (!battle.altarKey) trackBountyProgress('win_wild', 1);
    trackBountyProgress('win_any', 1);
  }
  if (typeof checkAchievements === 'function') checkAchievements();

  setBattleLog(`${battle.altarKey ? '傳說神獸 ' : '野生'}${battle.enemy.name} 退去或倒下了！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
  setTimeout(() => endBattleToMap(true, false), battleDelay(1350));
}

function handlePlayerFainted() {
  if (battle.isDreamMaze) {
    setBattleLog(`💤 ${getLeadPiggy().name} 在夢境迷宮力竭醒來了！先回到村莊治癒泉水休息吧～`);
    setTimeout(() => {
      state.currentMap = 'village';
      player.x = 7 * TILE_SIZE + TILE_SIZE / 2;
      player.y = 3 * TILE_SIZE + TILE_SIZE / 2;
      triggerHealingFountain();
      player.path = [];
      player.trail = [];
      endBattleToMap(false, false);
    }, battleDelay(1200));
    return;
  }
  const aliveIdx = state.party.findIndex(p => p.hp > 0);
  if (aliveIdx >= 0) {
    if (state.battleAuto) {
      let bestIdx = aliveIdx;
      let bestRatio = -1;
      state.party.forEach((p, idx) => {
        if (p.hp > 0) {
          const ratio = p.hp / Math.max(1, p.maxHp);
          if (ratio > bestRatio) { bestRatio = ratio; bestIdx = idx; }
        }
      });
      state.activeIndex = bestIdx;
      SoundFX.oink();
      setBattleLog(`🤖 自動換手：派出【${state.party[bestIdx].name}】上場接戰！`);
      battle.phase = 'PLAYER_INPUT';
      renderBattleUI();
      return;
    }
    setBattleLog(`${getLeadPiggy().name} 累倒了！請從「切換 / 回復」派出下一隻夥伴！`);
    battle.phase = 'PLAYER_INPUT';
    renderBattleUI();
    openPartyModal(true);
  } else {
    if (battle.isCustomGym) {
      state.customGym.winStreak = 0;
      setBattleLog(`🏛️ 道館守衛隊全員力盡…連勝紀錄歸零，回到榮譽道館重新整裝吧！`);
      setTimeout(() => endBattleToMap(false, false), battleDelay(1200));
      return;
    }
    setBattleLog(
      state.currentMap === 'acorn_woods'
        ? '所有夥伴都累倒了，趕快回到林間治癒湧泉休息！'
        : state.currentMap === 'lava_spa'
        ? '所有夥伴都累倒了，趕快回到奇蹟溫泉湯池休息！'
        : state.currentMap === 'starlight_lake'
        ? '所有夥伴都累倒了，趕快回到湖畔淨水泉休息！'
        : state.currentMap === 'crystal_cavern'
        ? '所有夥伴都累倒了，趕快回到地底晶泉休息！'
        : state.currentMap === 'aurora_snowfield'
        ? '所有夥伴都累倒了，趕快回到極光治癒湧泉休息！'
        : '所有夥伴都沒體力了，趕快回到新手村治癒泉水休息！'
    );
    setTimeout(() => {
      if (state.currentMap === 'acorn_woods') {
        player.x = FOREST_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (FOREST_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerForestHealingSpring();
      } else if (state.currentMap === 'lava_spa') {
        player.x = 10 * TILE_SIZE + TILE_SIZE / 2;
        player.y = 10 * TILE_SIZE + TILE_SIZE / 2;
        triggerSpaHealingPool();
      } else if (state.currentMap === 'starlight_lake') {
        player.x = LAKE_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (LAKE_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerLakeHealingSpring();
      } else if (state.currentMap === 'crystal_cavern') {
        player.x = CAVERN_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (CAVERN_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerCavernHealingSpring();
      } else if (state.currentMap === 'aurora_snowfield') {
        player.x = SNOW_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (SNOW_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerSnowHealingSpring();
      } else {
        if (state.currentMap === 'champion_hall') state.currentMap = 'village';
        player.x = 7 * TILE_SIZE + TILE_SIZE / 2;
        player.y = 3 * TILE_SIZE + TILE_SIZE / 2;
        triggerHealingFountain();
      }
      player.path = [];
      player.trail = [];
      endBattleToMap(false, false);
    }, battleDelay(1200));
  }
}

document.getElementById('btn-catch').addEventListener('click', () => {
  if (battle.phase !== 'PLAYER_INPUT' || battle.isBoss || state.bag.truffles <= 0) return;
  battle.phase = 'ANIMATING';
  state.bag.truffles -= 1;
  SoundFX.catchTry();
  renderBattleUI();
  setBattleLog('你丟出了香甜松露！對方正在好奇地嗅嗅看…');

  const rate = getEstimatedCatchRate();
  const caught = Math.random() <= rate;
  battle.truffleAnim = { t: 0, caught };

  setTimeout(() => {
    battle.truffleAnim = null;
    if (caught) {
      SoundFX.catchWin();
      triggerHaptic([30, 40, 60]);
      const newPig = battle.enemy;
      newPig.status = null;
      newPig.shieldTurns = 0;
      newPig.hp = Math.max(Math.round(newPig.maxHp * 0.6), newPig.hp);
      state.dexCaught.add(newPig.speciesId);
      if (newPig.isShiny) state.dexShiny.add(newPig.speciesId);
      if (battle.altarKey && !state.caughtAltars.includes(battle.altarKey)) {
        state.caughtAltars.push(battle.altarKey);
      }
      const shinyPrefix = newPig.isShiny ? '✨閃光' : '';

      if (state.party.length < MAX_PARTY_SIZE) {
        state.party.push(newPig);
        setBattleLog(`🎉 太棒了！成功收服了【${shinyPrefix}${newPig.name}】並加入隨行隊伍！`);
      } else {
        state.ranchPigs.push(newPig);
        battle.sentToRanchMsg = `🏡 已將新夥伴【${shinyPrefix}${newPig.name}】傳送回新手村的豬豬牧場！`;
        setBattleLog(`🏡 成功收服了【${shinyPrefix}${newPig.name}】！已將新夥伴傳送回新手村的豬豬牧場！`);
      }
      state.stats.catches = (state.stats.catches || 0) + 1;
      state.stats.wins = (state.stats.wins || 0) + 1;
      if (typeof trackBountyProgress === 'function') {
        if (!battle.altarKey) trackBountyProgress('catch_wild', 1);
        trackBountyProgress('win_any', 1);
      }
      if (typeof checkAchievements === 'function') checkAchievements();

      battle.phase = 'END';
      setTimeout(() => endBattleToMap(true, false), battleDelay(1450));
    } else {
      setBattleLog(`💨 啊！${battle.enemy.name} 吃完松露後又精神抖擻地跳出來了！`);
      setTimeout(() => runEnemyTurn(), battleDelay(850));
    }
  }, battleDelay(1150));
});

document.getElementById('btn-flee').addEventListener('click', () => {
  if (battle.phase !== 'PLAYER_INPUT' || battle.isBoss) return;
  SoundFX.tap();
  setBattleLog('順利溜走了！');
  battle.phase = 'END';
  setTimeout(() => endBattleToMap(false, false), battleDelay(380));
});

function showChapterClearModal(bossNpc) {
  const modal = document.getElementById('chapter-clear-modal');
  const titleEl = document.getElementById('chapter-clear-title');
  const badgeTitleEl = document.getElementById('chapter-clear-badge-title');
  const descEl = document.getElementById('chapter-clear-desc');
  const badgeCvs = document.getElementById('master-badge-canvas');
  const hardBtn = document.getElementById('btn-champion-hardmode-toggle');

  if (bossNpc === 'champion') {
    titleEl.textContent = '👑 Oinklings 總冠軍誕生！！';
    badgeTitleEl.textContent = '獲得最高榮譽【👑 冠軍獎盃】';
    descEl.textContent = '你連續突破四大天王並戰勝了神秘總冠軍・阿爾法大師！已解鎖「二週目困難模式 (Lv.18-25)」與更多高難度挑戰，也能去世界各地收服全部 52 隻完整圖鑑！';
    drawMasterBadge(badgeCvs, 'champion');
  } else if (bossNpc === 'sherry') {
    titleEl.textContent = '❄️ 第七章通關！極光大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【極光大師徽章】';
    descEl.textContent = '你擊敗了極光守護者・雪莉！若集齊全 7 枚徽章，世界各地的四季神獸祭壇與新手村北側【冠軍神殿】將正式為你敞開大門！';
    drawMasterBadge(badgeCvs, 'aurora');
  } else if (bossNpc === 'prof') {
    titleEl.textContent = '💎 第六章通關！晶洞大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【晶洞大師徽章】';
    descEl.textContent = '你擊敗了地底考古學家・博士與他的礦脈王牌！接著可前往星光湖畔北側探索第七章【極光冰晶雪原】！';
    drawMasterBadge(badgeCvs, 'cavern');
  } else if (bossNpc === 'ahai') {
    titleEl.textContent = '🌊 第五章通關！星湖大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【星湖大師徽章】';
    descEl.textContent = '你成功擊敗了湖畔尋寶客・阿海！接著可往湖畔北側通往【極光雪原】，或由熔岩溫泉南側潛入【水晶地底洞窟】！';
    drawMasterBadge(badgeCvs, 'lake');
  } else if (bossNpc === 'dojo') {
    titleEl.textContent = '🥋 道場試煉通關！武道大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【道場大師徽章】';
    descEl.textContent = '你擊敗了道場館主・阿拳與他的三隻王牌進化豬豬！繼續帶著你的夥伴前往世界各處挑戰剩下的道館徽章吧！';
    drawMasterBadge(badgeCvs, 'dojo');
  } else if (bossNpc === 'leo') {
    titleEl.textContent = '🌲 第三章通關！橡果大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【橡果大師徽章】';
    descEl.textContent = '你成功擊敗了森林管理員・里歐與他的森之王牌小動物！繼續挑戰新手村道場館主、星光湖畔、水晶洞窟與極光雪原吧！';
    drawMasterBadge(badgeCvs, 'acorn');
  } else if (bossNpc === 'amei') {
    titleEl.textContent = '♨️ 第二章通關！溫泉大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【溫泉大師徽章】';
    descEl.textContent = '你成功擊敗了熔岩溫泉鄉的老闆娘阿梅！除了新手村西側的【迷霧橡果森林】，溫泉鄉南側還有通往【水晶地底洞窟】的入口喔！';
    drawMasterBadge(badgeCvs, 'spa');
  } else {
    titleEl.textContent = '🎉 第一章通關！恭喜！';
    badgeTitleEl.textContent = '獲得榮譽徽章【松露大師徽章】';
    descEl.textContent = '你成功擊敗了果園守護者・老農波比的三隻王牌進化豬豬！接下來還可以前往【熔岩溫泉鄉】、【迷霧橡果森林】與【星光靜謐湖畔】繼續冒險！';
    drawMasterBadge(badgeCvs, 'truffle');
  }

  if (hardBtn) {
    hardBtn.classList.toggle('hidden', bossNpc !== 'champion');
    hardBtn.classList.toggle('active', Boolean(state.hardMode));
    hardBtn.textContent = state.hardMode
      ? '🔥 二週目困難模式：已開啟 (Lv.18-25)'
      : '🔥 開啟二週目困難模式 (Lv.18-25)';
  }

  modal.classList.remove('hidden');
  SoundFX.evolve();
  triggerHaptic([45, 30, 50, 30, 90]);
}

function endBattleToMap(defeatedOrCaught, clearedBossNpc = false) {
  clearTimeout(autoBattleTimer);
  autoBattleTimer = null;

  const wasDreamMaze = battle.isDreamMaze;
  const wasDreamBoss = battle.isDreamBoss;
  const wasCustomGym = battle.isCustomGym;

  if (defeatedOrCaught && battle.activeWildRef) {
    battle.activeWildRef.active = false;
    battle.activeWildRef.respawnTimer = 6.5;
  } else if (battle.activeWildRef) {
    player.y = Math.min((MAP_ROWS - 2) * TILE_SIZE, player.y + 34);
    player.path = [];
  }

  if ((battle.isBoss || battle.altarKey) && !defeatedOrCaught) {
    player.bossPromptCooldown = 3.0;
  }

  if (battle.customGymBackup) {
    restoreCustomGymPartyIfNeeded();
  }

  state.party.forEach(p => { p.status = null; p.shieldTurns = 0; p.statStage = 0; });
  battle.isBoss = false;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.fullscreenVfx = null;
  battle.comboVfx = [];
  resetBattleCardHpAnim();

  state.mode = 'EXPLORE';
  ChiptuneBGM.syncTrack();
  document.getElementById('battle-screen').classList.add('hidden');
  document.getElementById('explore-screen').classList.remove('hidden');
  updateExploreHud();
  refreshTitleScreen();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();

  if (battle.sentToRanchMsg) {
    const msg = battle.sentToRanchMsg;
    battle.sentToRanchMsg = '';
    showToast(msg);
  }

  if (wasDreamMaze) {
    if (defeatedOrCaught) {
      if (wasDreamBoss && typeof dreamMazeState !== 'undefined') {
        dreamMazeState.victory = true;
      }
      document.getElementById('dream-maze-modal').classList.remove('hidden');
      if (typeof renderDreamMazeModal === 'function') renderDreamMazeModal();
      if (wasDreamBoss && state.quests?.xiaoyou === 2) {
        showToast('🎀 已通過「夢境迷宮」考驗！回櫻花樹下找小悠領取【#053 鈺鈺兔】吧！');
      }
    } else {
      document.getElementById('dream-maze-modal').classList.add('hidden');
      showToast('💤 領隊在夢境中力竭醒來了，已回到村莊泉水旁休息！');
    }
  } else if (wasCustomGym) {
    if (typeof openCustomGymModal === 'function') openCustomGymModal();
    showToast(
      defeatedOrCaught
        ? `🏛️ 守館成功！目前連勝 ${state.customGym.winStreak} 場！`
        : '🏛️ 守館惜敗，連勝紀錄歸零，換個陣容再來挑戰！'
    );
  }

  if (clearedBossNpc) {
    showChapterClearModal(clearedBossNpc === true ? 'bobbi' : clearedBossNpc);
  }
  processPendingSkillLearns();
}



// 戰鬥相關 UI 按鈕事件綁定

document.getElementById('btn-battle-team').addEventListener('click', () => {
  if (battle.phase !== 'PLAYER_INPUT') return;
  SoundFX.tap();
  openPartyModal(false);
});

const speed2xBtn = document.getElementById('btn-battle-speed2x');
if (speed2xBtn) {
  speed2xBtn.addEventListener('click', () => {
    SoundFX.tap();
    state.battleSpeed2x = !state.battleSpeed2x;
    updateBattleSpeedAutoUI();
    saveGameState(true);
    showToast(state.battleSpeed2x ? '⏩ 已開啟 2 倍速戰鬥！' : '⏩ 已恢復標準戰鬥速度');
  });
}

const battleAutoBtn = document.getElementById('btn-battle-auto');
if (battleAutoBtn) {
  battleAutoBtn.addEventListener('click', () => {
    SoundFX.tap();
    state.battleAuto = !state.battleAuto;
    updateBattleSpeedAutoUI();
    saveGameState(true);
    if (state.battleAuto) {
      showToast('🤖 已開啟智慧自動戰鬥！系統將自動選擇最佳技能');
      scheduleAutoBattleTurn();
    } else {
      clearTimeout(autoBattleTimer);
      autoBattleTimer = null;
      showToast('🤖 已關閉自動戰鬥，改回手動指令');
    }
  });
}


document.getElementById('btn-boss-decline').addEventListener('click', () => {
  SoundFX.tap();
  activeAltarChallenge = null;
  player.bossPromptCooldown = 4.0;
  document.getElementById('boss-dialog-modal').classList.add('hidden');
});
document.getElementById('btn-boss-accept').addEventListener('click', () => {
  if (activeAltarChallenge) {
    const altar = activeAltarChallenge;
    activeAltarChallenge = null;
    startAltarBattle(altar);
  } else {
    startBossBattle(activeBossNpc);
  }
});
document.getElementById('btn-chapter-clear-ok').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('chapter-clear-modal').classList.add('hidden');
});

battleCanvas.addEventListener('pointerdown', () => {
  if (state.mode === 'BATTLE') SoundFX.oink();
});


const arenaState = {
  active: false,
  phase: 'IDLE', // 'ALLY_INPUT' | 'ANIMATING' | 'END'
  tierId: ARENA_TIERS_DB[0].id,
  allies: [],
  enemies: [],
  activeActorIdx: 0,
  unisonUsed: false,
  effects: [],
  vfx: [],
  shakeTime: 0,
  shakeIntensity: 0
};

function detectUnisonCombo(a1, a2) {
  if (!a1 || !a2 || a1.hp <= 0 || a2.hp <= 0) return null;
  const e1 = getCreatureElements(a1);
  const e2 = getCreatureElements(a2);
  const g1 = getSpeciesGroup(a1);
  const g2 = getSpeciesGroup(a2);

  for (const combo of UNISON_COMBOS_DB) {
    if (combo.condType === 'elements') {
      const [x, y] = combo.pair;
      if ((e1.includes(x) && e2.includes(y)) || (e1.includes(y) && e2.includes(x))) return combo;
    } else if (combo.condType === 'groups') {
      const [x, y] = combo.pair;
      if ((g1 === x && g2 === y) || (g1 === y && g2 === x)) return combo;
    }
  }
  return UNISON_COMBOS_DB.find(c => c.condType === 'any') || null;
}

function openArenaModal() {
  const alive = state.party.filter(p => p.hp > 0);
  if (alive.length < 2) {
    showToast('⚔️ 雙打 2v2 競技場至少需要隊伍中有 2 隻體力充沛的夥伴喔！');
    player.arenaPromptCooldown = 3.0;
    return;
  }
  player.path = [];
  player.targetPin = null;
  SoundFX.battleStart();
  startArenaTier(arenaState.tierId || ARENA_TIERS_DB[0].id);
  document.getElementById('arena-modal').classList.remove('hidden');
  resizeCanvases();
}

function startArenaTier(tierId) {
  const tier = ARENA_TIERS_DB.find(t => t.id === tierId) || ARENA_TIERS_DB[0];
  arenaState.tierId = tier.id;
  const aliveParty = state.party.filter(p => p.hp > 0).slice(0, 2);

  arenaState.allies = aliveParty.map(p => ({
    uid: p.uid,
    refPig: p,
    speciesId: p.speciesId,
    name: p.name,
    element: p.element,
    subElement: p.subElement || null,
    speciesGroup: p.speciesGroup || getSpeciesGroup(p),
    level: p.level,
    hp: p.hp,
    maxHp: p.maxHp,
    atk: p.atk,
    def: p.def,
    spd: p.spd,
    skills: [...p.skills],
    heldItem: p.heldItem,
    isShiny: p.isShiny,
    affection: p.affection || 0,
    renderOpts: getPigRenderOpts(p),
    status: null,
    shieldTurns: 0,
    lunge: 0
  }));

  const lv = applyHardModeLevel(tier.level, true);
  arenaState.enemies = tier.enemies.map(e => {
    const inst = createPiggyInstance(e.speciesId, lv, false);
    return {
      ...inst,
      renderOpts: getPigRenderOpts(inst),
      lunge: 0
    };
  });

  arenaState.active = true;
  arenaState.phase = 'ALLY_INPUT';
  arenaState.activeActorIdx = 0;
  arenaState.unisonUsed = false;
  arenaState.effects = [];
  arenaState.vfx = [];
  arenaState.shakeTime = 0;
  arenaState.shakeIntensity = 0;
  resetArenaCardHpAnim();

  document.getElementById('arena-log').textContent = `⚔️ 挑戰【${tier.name}】！先由 ${arenaState.allies[0].name} 行動，亦可直接發動【✨ 聯手合體技】！`;
  renderArenaUI();
}

function renderArenaUI() {
  const tierSel = document.getElementById('arena-tier-selector');
  if (tierSel) {
    tierSel.innerHTML = '';
    ARENA_TIERS_DB.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-action-btn' + (arenaState.tierId === t.id ? ' lead' : '');
      btn.style.fontSize = '10.5px';
      btn.style.minHeight = '28px';
      btn.textContent = t.name.slice(0, 4);
      btn.addEventListener('click', () => {
        if (arenaState.phase === 'ANIMATING') return;
        SoundFX.tap();
        startArenaTier(t.id);
      });
      tierSel.appendChild(btn);
    });
  }

  const tier = ARENA_TIERS_DB.find(t => t.id === arenaState.tierId) || ARENA_TIERS_DB[0];
  document.getElementById('arena-tier-label').textContent = `⚔️ ${tier.name}（${tier.subtitle}）`;

  const renderHudStrip = (el, units, isAlly) => {
    if (!el) return;
    const prefix = isAlly ? 'ally' : 'enemy';
    const sig = units.map((u, idx) => `${u.uid || u.speciesId}_${idx}`).join('|');
    if (el.dataset.arenaSig !== sig) {
      el.dataset.arenaSig = sig;
      el.innerHTML = units.map((u, idx) => {
        const pct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, u.maxHp)) * 100)));
        return `
          <div class="arena-mini-card" data-slot="${idx}">
            <span class="card-hp-delta"></span>
            <div style="display:flex;justify-content:space-between;gap:4px;">
              <span>${u.name} Lv.${u.level}</span>
              <span class="tabular-nums hp-num-anim arena-unit-hp-text">${u.hp}/${u.maxHp}</span>
            </div>
            <div class="battle-hp-track" style="height:6px;margin-top:3px;">
              <div class="battle-hp-trail" style="width:${pct}%;"></div>
              <div class="battle-hp-fill" style="width:${pct}%;"></div>
            </div>
            <div class="arena-unit-status" style="font-size:10px;color:#B85000;margin-top:2px;display:none;"></div>
          </div>
        `;
      }).join('');
    }

    const cards = el.querySelectorAll('.arena-mini-card');
    units.forEach((u, idx) => {
      const cardEl = cards[idx];
      if (!cardEl) return;
      const activeTurn = isAlly && arenaState.phase === 'ALLY_INPUT' && idx === arenaState.activeActorIdx && u.hp > 0;
      cardEl.classList.toggle('active-turn', Boolean(activeTurn));
      const st = u.status ? (STATUS_INFO[u.status.type]?.label || '') : '';
      const stEl = cardEl.querySelector('.arena-unit-status');
      if (stEl) {
        stEl.textContent = st;
        stEl.style.display = st ? '' : 'none';
      }
      const animKey = `${prefix}_${idx}_${arenaState.tierId}`;
      if (!battleCardHpAnim.arena[animKey]) {
        battleCardHpAnim.arena[animKey] = {
          unitKey: null, displayHp: 0, targetHp: 0, maxHp: 1, rafId: 0, clearTimer: 0, deltaTimer: 0
        };
      }
      animateCardHpState(
        battleCardHpAnim.arena[animKey],
        `${u.uid || u.speciesId}_${u.maxHp}`,
        u.hp,
        u.maxHp,
        {
          cardEl,
          fillEl: cardEl.querySelector('.battle-hp-fill'),
          trailEl: cardEl.querySelector('.battle-hp-trail'),
          textEl: cardEl.querySelector('.arena-unit-hp-text'),
          deltaEl: cardEl.querySelector('.card-hp-delta')
        },
        (hpVal, maxVal) => `${hpVal}/${maxVal}`
      );
    });
  };

  renderHudStrip(document.getElementById('arena-enemy-hud'), arenaState.enemies, false);
  renderHudStrip(document.getElementById('arena-ally-hud'), arenaState.allies, true);

  const unisonBtn = document.getElementById('btn-arena-unison');
  const combo = detectUnisonCombo(arenaState.allies[0], arenaState.allies[1]);
  if (unisonBtn) {
    const canUnison = Boolean(combo && !arenaState.unisonUsed && arenaState.phase === 'ALLY_INPUT');
    unisonBtn.classList.toggle('hidden', !canUnison);
    if (canUnison) {
      unisonBtn.textContent = `${combo.icon} 聯手合體技【${combo.name}】！`;
    }
  }

  const grid = document.getElementById('arena-skill-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const actor = arenaState.allies[arenaState.activeActorIdx];
  if (!actor || actor.hp <= 0) return;

  (actor.skills || []).forEach(skId => {
    const sk = SKILLS_DB[skId];
    if (!sk) return;
    const elInfo = ELEMENT_INFO[sk.element];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-btn';
    btn.disabled = arenaState.phase !== 'ALLY_INPUT';
    btn.innerHTML = `
      <div class="skill-top">
        <span class="skill-name">${sk.name}</span>
        <span class="skill-type-label ${elInfo.badgeClass}">${elInfo.label}</span>
      </div>
      <div class="skill-desc">${sk.desc}</div>
    `;
    btn.addEventListener('click', () => executeArenaAllySkill(skId));
    grid.appendChild(btn);
  });
}

function computeArenaAttack(attacker, defender, skill) {
  if (!skill.power || skill.power <= 0) {
    let healAmount = 0;
    if (skill.healPct) {
      const res = applyHealingWithTrait(attacker, Math.max(6, Math.round(attacker.maxHp * skill.healPct)));
      healAmount = res.healAmount;
    }
    if (skill.clearStatus) attacker.status = null;
    if (skill.shieldTurns) attacker.shieldTurns = Math.max(attacker.shieldTurns || 0, skill.shieldTurns + 1);
    return { isSupport: true, healAmount };
  }
  const mult = getTypeEffectiveness(skill.element, defender);
  const atkTrait = getSpeciesTrait(attacker);
  const defTrait = getSpeciesTrait(defender);
  let effDef = defender.def;
  if (skill.contact && atkTrait.armorPierceRatio) effDef *= (1 - atkTrait.armorPierceRatio);
  let damage = Math.max(5, Math.round(skill.power * (attacker.atk / Math.max(6, effDef)) * mult * (0.94 + Math.random() * 0.12)));
  if (defTrait.allDamageMult) damage = Math.max(3, Math.round(damage * defTrait.allDamageMult));

  let comboTriggered = null;
  if (defender.status?.type === 'wet' && (skill.element === 'electric' || skill.paralyzeIfWet)) {
    damage = Math.round(damage * 1.45) + 6;
    defender.status = { type: 'paralyzed', turns: 1 };
    comboTriggered = '感電麻痺';
  } else if (defender.status?.type === 'flammable' && skill.element === 'fire') {
    damage = Math.round(damage * 1.7) + 8;
    defender.status = null;
    comboTriggered = '爆燃';
  } else if (defender.status?.type === 'wet' && skill.element === 'ice') {
    damage = Math.round(damage * 1.55) + 7;
    defender.status = { type: 'frozen', turns: 1 };
    comboTriggered = '絕對零度';
  }

  if ((defender.shieldTurns || 0) > 0) damage = Math.max(3, Math.round(damage * 0.65));
  defender.hp = Math.max(0, defender.hp - damage);

  if (!comboTriggered && skill.inflictStatus && defender.hp > 0 && Math.random() <= (skill.statusChance || 1)) {
    defender.status = { type: skill.inflictStatus, turns: STATUS_INFO[skill.inflictStatus].turns };
  }
  return { isSupport: false, damage, mult, comboTriggered };
}

function checkArenaEndState() {
  const aliveEnemies = arenaState.enemies.filter(e => e.hp > 0);
  const aliveAllies = arenaState.allies.filter(a => a.hp > 0);

  if (aliveEnemies.length === 0) {
    arenaState.phase = 'END';
    const tier = ARENA_TIERS_DB.find(t => t.id === arenaState.tierId) || ARENA_TIERS_DB[0];
    state.stats.arenaWins = (state.stats.arenaWins || 0) + 1;
    let xpEach = 70;
    if (tier.id === 'rookie_duo') {
      state.bag.wildTruffles += 2;
      xpEach = 70;
    } else if (tier.id === 'storm_duo') {
      state.bag.wildTruffles += 3;
      state.bag.miracleFruits += 1;
      xpEach = 115;
    } else {
      state.bag.heldItems.gold_truffle = (state.bag.heldItems.gold_truffle || 0) + 1;
      state.bag.miracleFruits += 1;
      state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
      xpEach = 175;
    }
    arenaState.allies.forEach(a => {
      if (a.refPig) {
        a.refPig.hp = Math.max(1, a.hp);
        awardPiggyXp(a.refPig, xpEach, true);
      }
    });
    SoundFX.evolve();
    triggerHaptic([35, 25, 65]);
    updateExploreHud();
    saveGameState(true);
    if (typeof checkAchievements === 'function') checkAchievements();
    document.getElementById('arena-log').textContent = `🏆 雙打勝利！獲得 ${tier.rewardDesc}！（可點右上角挑戰更高組別或退出）`;
    renderArenaUI();
    return true;
  }

  if (aliveAllies.length === 0) {
    arenaState.phase = 'END';
    arenaState.allies.forEach(a => { if (a.refPig) a.refPig.hp = 1; });
    SoundFX.hit();
    updateExploreHud();
    saveGameState(true);
    document.getElementById('arena-log').textContent = '💫 我方雙打夥伴都力竭了（保留 1 HP）！先回治癒泉水休息再來挑戰！';
    renderArenaUI();
    return true;
  }
  return false;
}

function advanceArenaTurn() {
  if (checkArenaEndState()) return;
  const nextAliveIdx = arenaState.allies.findIndex((a, idx) => idx > arenaState.activeActorIdx && a.hp > 0);
  if (nextAliveIdx >= 0) {
    arenaState.activeActorIdx = nextAliveIdx;
    arenaState.phase = 'ALLY_INPUT';
    document.getElementById('arena-log').textContent += ` ｜ 輪到【${arenaState.allies[nextAliveIdx].name}】行動！`;
    renderArenaUI();
  } else {
    setTimeout(runArenaEnemyPhase, battleDelay(700));
  }
}

function executeArenaAllySkill(skillId) {
  if (arenaState.phase !== 'ALLY_INPUT') return;
  const actor = arenaState.allies[arenaState.activeActorIdx];
  const target = arenaState.enemies.find(e => e.hp > 0);
  const sk = SKILLS_DB[skillId];
  if (!actor || !target || !sk) return;

  arenaState.phase = 'ANIMATING';
  actor.lunge = 1;
  renderArenaUI();

  if (actor.status?.type === 'frozen' || actor.status?.type === 'paralyzed') {
    const stName = actor.status.type === 'frozen' ? '冰凍' : '麻痺';
    actor.status.turns -= 1;
    if (actor.status.turns <= 0) actor.status = null;
    SoundFX.tap();
    document.getElementById('arena-log').textContent = `❄️ ${actor.name} 因${stName}暫時無法行動！`;
    setTimeout(advanceArenaTurn, battleDelay(650));
    return;
  }

  const res = computeArenaAttack(actor, target, sk);
  const allySlots = [ { x: 0.20, y: 0.64 }, { x: 0.38, y: 0.72 } ];
  const enemySlots = [ { x: 0.62, y: 0.32 }, { x: 0.80, y: 0.40 } ];
  const targetIdx = Math.max(0, arenaState.enemies.indexOf(target));
  const tPos = enemySlots[targetIdx] || enemySlots[0];
  const aPos = allySlots[arenaState.activeActorIdx] || allySlots[0];

  if (res.isSupport) {
    SoundFX.heal();
    spawnArenaComboVfx('heal_aura', aPos.x, aPos.y);
    if (res.healAmount > 0) {
      arenaState.effects.push({ xRatio: aPos.x, yRatio: aPos.y - 0.08, text: `+${res.healAmount}`, color: '#2E9B54', life: 0.9 });
    }
    document.getElementById('arena-log').textContent = `✨ ${actor.name} 施展【${sk.name}】${res.healAmount ? `回復了 ${res.healAmount} HP` : '提升了守護狀態'}！`;
  } else {
    if (res.comboTriggered) {
      state.stats.combos = (state.stats.combos || 0) + 1;
      if (typeof trackBountyProgress === 'function') trackBountyProgress('trigger_combo', 1);
      if (typeof checkAchievements === 'function') checkAchievements();
      SoundFX.combo();
      triggerArenaShake(8, 0.34);
      const vfxKind = res.comboTriggered === '感電麻痺'
        ? 'lightning_web'
        : res.comboTriggered === '爆燃'
        ? 'flame_burst'
        : 'absolute_zero';
      spawnArenaComboVfx(vfxKind, tPos.x, tPos.y, { element: sk.element });
      arenaState.effects.push({ xRatio: tPos.x, yRatio: tPos.y - 0.10, text: `✨${res.comboTriggered}！`, color: '#FFD166', life: 1.05 });
    } else {
      SoundFX.hit();
      spawnArenaComboVfx('element_hit', tPos.x, tPos.y, { element: sk.element, count: 9 });
    }
    arenaState.effects.push({ xRatio: tPos.x, yRatio: tPos.y - 0.02, text: `-${res.damage}`, color: '#FF5B3B', life: 0.9 });
    document.getElementById('arena-log').textContent = `${actor.name} 的【${sk.name}】對 ${target.name} 造成 ${res.damage} 點傷害${res.comboTriggered ? `（🔥 ${res.comboTriggered}！）` : ''}！`;
  }
  renderArenaUI();
  setTimeout(advanceArenaTurn, battleDelay(700));
}

function executeArenaUnison() {
  if (arenaState.phase !== 'ALLY_INPUT' || arenaState.unisonUsed) return;
  const combo = detectUnisonCombo(arenaState.allies[0], arenaState.allies[1]);
  if (!combo) return;

  arenaState.phase = 'ANIMATING';
  arenaState.unisonUsed = true;
  arenaState.allies.forEach(a => { a.lunge = 1.4; });
  state.stats.combos = (state.stats.combos || 0) + 1;
  if (typeof trackBountyProgress === 'function') trackBountyProgress('trigger_combo', 1);
  if (typeof checkAchievements === 'function') checkAchievements();

  const flash = document.getElementById('arena-flash-overlay');
  if (flash) {
    flash.style.background = `radial-gradient(circle, rgba(255,252,220,0.95) 0%, ${combo.flashColor} 100%)`;
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 420);
  }
  SoundFX.unison();
  triggerHaptic([40, 25, 60, 25, 80]);
  triggerArenaShake(10, 0.45);

  const allySlots = [ { x: 0.20, y: 0.64 }, { x: 0.38, y: 0.72 } ];
  const enemySlots = [ { x: 0.62, y: 0.32 }, { x: 0.80, y: 0.40 } ];
  const unisonVfxMap = {
    overload_thunder_fire: 'unison_thunder_fire',
    life_verdant_symphony: 'unison_verdant',
    piggy_bunny_bounce: 'unison_bounce',
    aurora_star_prison: 'unison_aurora',
    magma_meteor_slam: 'unison_meteor',
    miracle_duo_rush: 'unison_miracle'
  };
  const unisonKind = unisonVfxMap[combo.id] || 'unison_miracle';
  spawnArenaComboVfx(unisonKind, 0.71, 0.36, { allies: allySlots, enemies: enemySlots, element: combo.element });

  const totalAtk = Math.round((arenaState.allies[0].atk + arenaState.allies[1].atk) * 0.65);
  const dmgList = [];
  arenaState.enemies.forEach((en, idx) => {
    if (en.hp <= 0) return;
    const mult = getTypeEffectiveness(combo.element, en);
    const dmg = Math.max(14, Math.round(combo.power * (totalAtk / Math.max(8, en.def)) * mult));
    en.hp = Math.max(0, en.hp - dmg);
    if (combo.inflictStatus && en.hp > 0) {
      en.status = { type: combo.inflictStatus, turns: STATUS_INFO[combo.inflictStatus].turns };
    }
    const ePos = enemySlots[idx] || enemySlots[0];
    if (combo.id === 'overload_thunder_fire') {
      spawnArenaComboVfx('lightning_web', ePos.x, ePos.y, { duration: 0.85 });
      spawnArenaComboVfx('flame_burst', ePos.x, ePos.y, { duration: 0.88 });
    } else if (combo.id === 'magma_meteor_slam') {
      spawnArenaComboVfx('flame_burst', ePos.x, ePos.y, { duration: 0.92 });
    } else if (combo.id === 'aurora_star_prison') {
      spawnArenaComboVfx('absolute_zero', ePos.x, ePos.y, { duration: 0.96 });
    }
    dmgList.push(`${en.name} -${dmg}`);
    arenaState.effects.push({ xRatio: 0.62 + idx * 0.16, yRatio: 0.28 + idx * 0.08, text: `💥-${dmg}`, color: '#D93B1F', life: 1.1 });
  });

  if (combo.healAllyPct) {
    arenaState.allies.forEach((al, idx) => {
      if (al.hp > 0) {
        const h = Math.max(6, Math.round(al.maxHp * combo.healAllyPct));
        al.hp = Math.min(al.maxHp, al.hp + h);
        const aPos = allySlots[idx] || allySlots[0];
        spawnArenaComboVfx('heal_aura', aPos.x, aPos.y);
        arenaState.effects.push({ xRatio: aPos.x, yRatio: aPos.y - 0.08, text: `+${h}`, color: '#2E9B54', life: 1.0 });
      }
    });
  }

  document.getElementById('arena-log').textContent = `${combo.icon} 發動超華麗合體技【${combo.name}】！${combo.desc}（${dmgList.join('、')}）`;
  renderArenaUI();
  setTimeout(() => {
    if (!checkArenaEndState()) setTimeout(runArenaEnemyPhase, battleDelay(550));
  }, battleDelay(950));
}

function runArenaEnemyPhase() {
  if (checkArenaEndState()) return;
  const activeEnemies = arenaState.enemies.filter(e => e.hp > 0);
  let idx = 0;

  const stepEnemy = () => {
    if (checkArenaEndState()) return;
    if (idx >= activeEnemies.length) {
      arenaState.allies.forEach(a => { if (a.shieldTurns > 0) a.shieldTurns -= 1; });
      const firstAlive = arenaState.allies.findIndex(a => a.hp > 0);
      arenaState.activeActorIdx = Math.max(0, firstAlive);
      arenaState.phase = 'ALLY_INPUT';
      document.getElementById('arena-log').textContent = `輪到我方【${arenaState.allies[arenaState.activeActorIdx].name}】行動！`;
      renderArenaUI();
      return;
    }

    const en = activeEnemies[idx++];
    if (en.status?.type === 'frozen' || en.status?.type === 'paralyzed') {
      en.status.turns -= 1;
      if (en.status.turns <= 0) en.status = null;
      document.getElementById('arena-log').textContent = `⚡ ${en.name} 因異常狀態無法動彈！`;
      setTimeout(stepEnemy, battleDelay(580));
      return;
    }

    const aliveAllies = arenaState.allies.filter(a => a.hp > 0);
    if (aliveAllies.length === 0) { checkArenaEndState(); return; }
    const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const skId = en.skills[Math.floor(Math.random() * en.skills.length)] || 'leaf_nudge';
    const sk = SKILLS_DB[skId] || SKILLS_DB.leaf_nudge;

    en.lunge = 1;
    const res = computeArenaAttack(en, target, sk);
    const allySlots = [ { x: 0.20, y: 0.64 }, { x: 0.38, y: 0.72 } ];
    const enemySlots = [ { x: 0.62, y: 0.32 }, { x: 0.80, y: 0.40 } ];
    if (res.isSupport) {
      SoundFX.heal();
      const eIdx = Math.max(0, arenaState.enemies.indexOf(en));
      const ePos = enemySlots[eIdx] || enemySlots[0];
      spawnArenaComboVfx('heal_aura', ePos.x, ePos.y);
      document.getElementById('arena-log').textContent = `敵方 ${en.name} 使用【${sk.name}】！`;
    } else {
      const tIdx = Math.max(0, arenaState.allies.indexOf(target));
      const aPos = allySlots[tIdx] || allySlots[0];
      if (res.comboTriggered) {
        SoundFX.combo();
        triggerArenaShake(7, 0.30);
        const vfxKind = res.comboTriggered === '感電麻痺'
          ? 'lightning_web'
          : res.comboTriggered === '爆燃'
          ? 'flame_burst'
          : 'absolute_zero';
        spawnArenaComboVfx(vfxKind, aPos.x, aPos.y, { element: sk.element });
      } else {
        SoundFX.hit();
        spawnArenaComboVfx('element_hit', aPos.x, aPos.y, { element: sk.element, count: 7 });
      }
      arenaState.effects.push({ xRatio: aPos.x, yRatio: aPos.y - 0.02, text: `-${res.damage}`, color: '#C93622', life: 0.9 });
      document.getElementById('arena-log').textContent = `敵方 ${en.name} 使出【${sk.name}】，對 ${target.name} 造成 ${res.damage} 點傷害${res.comboTriggered ? `（🔥 ${res.comboTriggered}！）` : ''}！`;
    }
    renderArenaUI();
    setTimeout(stepEnemy, battleDelay(650));
  };

  stepEnemy();
}


document.getElementById('btn-arena-unison').addEventListener('click', executeArenaUnison);
document.getElementById('btn-arena-exit').addEventListener('click', () => {
  SoundFX.tap();
  arenaState.active = false;
  player.arenaPromptCooldown = 3.2;
  arenaState.allies.forEach(a => {
    if (a.refPig) a.refPig.hp = Math.max(1, Math.min(a.refPig.maxHp, a.hp));
  });
  document.getElementById('arena-modal').classList.add('hidden');
  updateExploreHud();
  saveGameState(true);
  processPendingSkillLearns();
});


/* -------------------------------------------------------------------------
   9.17 v5.5「玩家自訂榮譽道館」(Custom Gym Builder & 3v3 守館戰)
   ------------------------------------------------------------------------- */
function getCustomGymTier(streak = 0) {
  let picked = CUSTOM_GYM_TIERS[0];
  CUSTOM_GYM_TIERS.forEach(t => {
    if (streak >= t.minStreak) picked = t;
  });
  return picked;
}

function ensureCustomGymDefenders() {
  const allOwned = [...state.party, ...state.ranchPigs];
  const uidMap = new Map(allOwned.map(p => [p.uid, p]));
  state.customGym.defenders = (state.customGym.defenders || []).filter(uid => uidMap.has(uid)).slice(0, 3);
  if (state.customGym.defenders.length === 0) {
    allOwned.slice(0, 3).forEach(p => state.customGym.defenders.push(p.uid));
  }
}

function openCustomGymModal() {
  player.path = [];
  player.targetPin = null;
  ensureCustomGymDefenders();
  renderCustomGymModal();
  SoundFX.tap();
  document.getElementById('custom-gym-modal').classList.remove('hidden');
}

function renderCustomGymModal() {
  ensureCustomGymDefenders();
  const allOwned = [...state.party, ...state.ranchPigs];
  const uidMap = new Map(allOwned.map(p => [p.uid, p]));
  const streak = state.customGym.winStreak || 0;
  const tier = getCustomGymTier(streak);

  document.getElementById('custom-gym-tier-title').textContent = `${tier.icon} ${tier.name}`;
  document.getElementById('custom-gym-streak-text').textContent =
    `目前連勝 ${streak} 場 · 累計守館 ${state.customGym.totalWins || 0} 勝 · ${tier.desc}`;
  document.getElementById('custom-gym-tier-badge').textContent = tier.icon;

  const slotsEl = document.getElementById('custom-gym-slots');
  slotsEl.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const uid = state.customGym.defenders[i];
    const pig = uid ? uidMap.get(uid) : null;
    const slotBtn = document.createElement('button');
    slotBtn.type = 'button';
    slotBtn.className = 'custom-gym-slot' + (pig ? ' filled' : '');
    if (pig) {
      slotBtn.innerHTML = `
        <canvas width="44" height="44" style="width:44px;height:44px;"></canvas>
        <div style="font-size:11.5px;font-weight:900;color:var(--ink-main);">${pig.isShiny ? '✨' : ''}${pig.name}</div>
        <div class="tabular-nums" style="font-size:10.5px;color:var(--ink-muted);">Lv.${pig.level} · 點擊移除</div>
      `;
      renderPiggyPortrait(slotBtn.querySelector('canvas'), pig.speciesId, 44, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
      slotBtn.addEventListener('click', () => {
        SoundFX.tap();
        state.customGym.defenders.splice(i, 1);
        saveGameState(false);
        renderCustomGymModal();
      });
    } else {
      slotBtn.innerHTML = `<span style="font-size:20px;">➕</span><span>守衛位 ${i + 1}</span>`;
    }
    slotsEl.appendChild(slotBtn);
  }

  const rosterEl = document.getElementById('custom-gym-roster');
  rosterEl.innerHTML = '';
  allOwned.forEach(pig => {
    const assigned = state.customGym.defenders.includes(pig.uid);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (assigned ? ' selected' : '');
    chip.innerHTML = `
      <canvas width="28" height="28" style="width:28px;height:28px;"></canvas>
      <span>${pig.isShiny ? '✨' : ''}${pig.name} Lv.${pig.level}</span>
    `;
    renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 28, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      if (assigned) {
        state.customGym.defenders = state.customGym.defenders.filter(id => id !== pig.uid);
      } else {
        if (state.customGym.defenders.length >= 3) {
          state.customGym.defenders.shift();
        }
        state.customGym.defenders.push(pig.uid);
      }
      saveGameState(false);
      renderCustomGymModal();
    });
    rosterEl.appendChild(chip);
  });

  const rulesEl = document.getElementById('custom-gym-rules');
  rulesEl.innerHTML = '';
  CUSTOM_GYM_RULE_ORDER.forEach(ruleId => {
    const r = CUSTOM_GYM_RULES_DB[ruleId];
    const active = state.customGym.rule === ruleId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'custom-gym-rule-btn' + (active ? ' active' : '');
    btn.innerHTML = `
      <div>
        <div style="font-size:12.5px;font-weight:900;">${r.icon} ${r.name}</div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${r.desc}</div>
      </div>
      <span>${active ? '✅' : '○'}</span>
    `;
    btn.addEventListener('click', () => {
      SoundFX.tap();
      state.customGym.rule = ruleId;
      saveGameState(false);
      renderCustomGymModal();
    });
    rulesEl.appendChild(btn);
  });

  const startBtn = document.getElementById('btn-start-custom-gym');
  startBtn.disabled = state.customGym.defenders.length === 0;
}

function startCustomGymDefenseBattle() {
  ensureCustomGymDefenders();
  const allOwned = [...state.party, ...state.ranchPigs];
  const uidMap = new Map(allOwned.map(p => [p.uid, p]));
  const pickedOrig = state.customGym.defenders.map(uid => uidMap.get(uid)).filter(Boolean);
  if (pickedOrig.length === 0) {
    showToast('請先指派至少 1 位守衛夥伴再開放踢館！');
    return;
  }

  // 建立備份，並用健康狀態的守衛副本進入 3v3 守館戰
  battle.customGymBackup = {
    party: state.party,
    ranchPigs: state.ranchPigs,
    activeIndex: state.activeIndex
  };
  const defenderCopies = pickedOrig.map(orig => ({
    ...orig,
    skills: [...orig.skills],
    learnedPool: [...(orig.learnedPool || orig.skills)],
    hp: orig.maxHp,
    status: null,
    shieldTurns: 0,
    statStage: 0
  }));
  state.party = defenderCopies;
  state.activeIndex = 0;

  const avgLv = Math.round(defenderCopies.reduce((s, p) => s + p.level, 0) / defenderCopies.length);
  const challengerLv = Math.min(28, Math.max(8, avgLv + Math.min(5, Math.floor((state.customGym.winStreak || 0) / 2))));
  const pool = SPECIES_ORDER.filter(id => id !== 'yuyubun');
  const challengerTeam = [0, 1, 2].map(() => {
    const spId = pool[Math.floor(Math.random() * pool.length)];
    return createPiggyInstance(spId, applyHardModeLevel(challengerLv, true), Math.random() < 0.10);
  });

  state.mode = 'BATTLE';
  battle.isBoss = true;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = true;
  battle.customGymRule = state.customGym.rule || 'regen';
  battle.customGymChallengerName = CUSTOM_GYM_CHALLENGER_NAMES[Math.floor(Math.random() * CUSTOM_GYM_CHALLENGER_NAMES.length)];
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = challengerTeam;
  battle.bossIndex = 0;
  battle.enemy = challengerTeam[0];
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();
  state.dexSeen.add(battle.enemy.speciesId);

  SoundFX.oink();
  setTimeout(() => SoundFX.encounter(), battleDelay(150));

  const ruleObj = CUSTOM_GYM_RULES_DB[battle.customGymRule] || CUSTOM_GYM_RULES_DB.regen;
  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('custom-gym-modal').classList.add('hidden');
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(`🏛️ ${battle.customGymChallengerName} 踢館來襲！道館規則【${ruleObj.icon} ${ruleObj.name}】啟動！`);
    flash.classList.remove('active');
  }, battleDelay(210));
}


const closeCustomGymBtn = document.getElementById('btn-close-custom-gym');
if (closeCustomGymBtn) {
  closeCustomGymBtn.addEventListener('click', () => {
    SoundFX.tap();
    player.customGymPromptCooldown = 3.2;
    document.getElementById('custom-gym-modal').classList.add('hidden');
  });
}
const startCustomGymBtn = document.getElementById('btn-start-custom-gym');
if (startCustomGymBtn) {
  startCustomGymBtn.addEventListener('click', () => {
    SoundFX.tap();
    startCustomGymDefenseBattle();
  });
}
