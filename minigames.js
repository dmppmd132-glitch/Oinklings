/* =========================================================================
   Oinklings 牧場與休閒小遊戲模組 (minigames.js)
   依賴：./data.js、./render.js、./battle.js
   包含：豬豬牧場編成與家具、5×5 挖寶、攜帶道具/進化石、料理與節奏音遊、
         特寫撫摸親密度、熱氣球遠征、浣熊商人、拍立得相機、DIY 美容院、
         森林障礙賽跑、湖畔尋寶圖鑑、6×6 奇幻夢境迷宮
   ========================================================================= */

let ranchActors = [];
let ranchHearts = [];
const ranchExpandedUids = new Set();
let activeRanchTab = 'team';

function syncRanchActors() {
  const prevMap = new Map(ranchActors.map(a => [a.uid, a]));
  const displayPigs = state.ranchPigs.length > 0 ? state.ranchPigs : state.party;
  ranchActors = displayPigs.map((pig, i) => {
    const old = prevMap.get(pig.uid);
    if (old) {
      old.pig = pig;
      return old;
    }
    const rx = 0.16 + ((i * 0.23) % 0.68);
    const ry = 0.56 + ((i * 0.17) % 0.28);
    return {
      uid: pig.uid,
      pig,
      xRatio: rx,
      yRatio: ry,
      targetXRatio: rx,
      targetYRatio: ry,
      targetFurnId: null,
      activeFurnId: null,
      furnHeartTimer: 0,
      facing: i % 2 === 0 ? 1 : -1,
      waitTimer: 0.8 + i * 0.6,
      jumpTimer: 0
    };
  });
}

function updateRanchDigBadge() {
  const badge = document.getElementById('ranch-dig-badge');
  if (badge) {
    badge.textContent = state.digAttempts > 0 ? `(${state.digAttempts}次)` : '';
  }
}

function switchRanchTab(tabName) {
  const validTabs = ['team', 'decor', 'expedition', 'salon', 'dig'];
  activeRanchTab = validTabs.includes(tabName) ? tabName : 'team';

  const tabMap = {
    team:       { btn: document.getElementById('ranch-tab-btn-team'),       pane: document.getElementById('ranch-tab-team') },
    decor:      { btn: document.getElementById('ranch-tab-btn-decor'),      pane: document.getElementById('ranch-tab-decor') },
    expedition: { btn: document.getElementById('ranch-tab-btn-expedition'), pane: document.getElementById('ranch-tab-expedition') },
    salon:      { btn: document.getElementById('ranch-tab-btn-salon'),      pane: document.getElementById('ranch-tab-salon') },
    dig:        { btn: document.getElementById('ranch-tab-btn-dig'),        pane: document.getElementById('ranch-tab-dig') }
  };

  Object.entries(tabMap).forEach(([k, obj]) => {
    const active = activeRanchTab === k;
    if (obj.btn) {
      obj.btn.classList.toggle('active', active);
      obj.btn.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (obj.pane) {
      obj.pane.classList.toggle('hidden', !active);
    }
  });

  const stageWrap = document.getElementById('ranch-stage-wrap');
  const hideStage = activeRanchTab === 'dig' || activeRanchTab === 'salon';
  if (stageWrap) stageWrap.classList.toggle('hidden', hideStage);

  if (activeRanchTab === 'dig') {
    if (!state.digBoard && state.digAttempts > 0) {
      startNewDigBoard(true);
    } else {
      renderRanchDigTab();
    }
  } else if (activeRanchTab === 'decor') {
    renderRanchDecorTab();
    resizeCanvases();
  } else if (activeRanchTab === 'expedition') {
    if (typeof renderRanchExpeditionTab === 'function') renderRanchExpeditionTab();
    resizeCanvases();
  } else if (activeRanchTab === 'salon') {
    if (typeof renderDiySalonTab === 'function') renderDiySalonTab();
  } else {
    renderRanchLists();
    resizeCanvases();
  }
}

document.getElementById('ranch-tab-btn-team').addEventListener('click', () => {
  SoundFX.tap();
  switchRanchTab('team');
});
const ranchDecorTabBtn = document.getElementById('ranch-tab-btn-decor');
if (ranchDecorTabBtn) {
  ranchDecorTabBtn.addEventListener('click', () => {
    SoundFX.tap();
    switchRanchTab('decor');
  });
}
const ranchExpTabBtn = document.getElementById('ranch-tab-btn-expedition');
if (ranchExpTabBtn) {
  ranchExpTabBtn.addEventListener('click', () => {
    SoundFX.tap();
    switchRanchTab('expedition');
  });
}
const ranchSalonTabBtn = document.getElementById('ranch-tab-btn-salon');
if (ranchSalonTabBtn) {
  ranchSalonTabBtn.addEventListener('click', () => {
    SoundFX.tap();
    switchRanchTab('salon');
  });
}
document.getElementById('ranch-tab-btn-dig').addEventListener('click', () => {
  SoundFX.tap();
  switchRanchTab('dig');
});

function renderRanchDecorTab() {
  const walletEl = document.getElementById('ranch-decor-wallet');
  const listEl = document.getElementById('ranch-decor-list');
  if (!walletEl || !listEl) return;

  const goldCount = state.bag.heldItems?.gold_truffle || 0;
  walletEl.innerHTML = `
    <span>🌰 野生松露 ×${state.bag.wildTruffles}</span>
    <span>🍄 黃金松露 ×${goldCount}</span>
    <span>🛋️ 已擺放 ${(state.ranchFurniturePlaced || []).length}/${RANCH_FURNITURE_ORDER.length}</span>
  `;

  listEl.innerHTML = '';
  RANCH_FURNITURE_ORDER.forEach(fid => {
    const f = RANCH_FURNITURE_DB[fid];
    if (!f) return;
    const owned = (state.ranchFurnitureOwned || []).includes(fid);
    const placed = (state.ranchFurniturePlaced || []).includes(fid);
    const needWild = f.cost.wildTruffles || 0;
    const needGold = f.cost.goldTruffle || 0;
    const specialOnly = Boolean(f.trophyOnly || f.questOnly);
    const canAfford = !specialOnly && state.bag.wildTruffles >= needWild && goldCount >= needGold;

    const costTags = [];
    if (needWild > 0) costTags.push(`🌰×${needWild}`);
    if (needGold > 0) costTags.push(`🍄黃金松露×${needGold}`);

    const card = document.createElement('div');
    card.className = 'ranch-furniture-card' + (placed ? ' placed' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div style="font-size:14.5px;font-weight:900;">${f.icon} ${f.name}</div>
        <span style="font-size:11.5px;font-weight:800;color:${owned ? '#2D7A47' : 'var(--ink-muted)'};">
          ${placed ? '✨ 牧場擺放中' : owned ? '📦 已解鎖收起' : f.trophyOnly ? '🏆 森林賽跑第 1 名獲得' : f.questOnly ? `📖 ${f.questHint}` : `售價：${costTags.join(' ＋ ')}`}
        </span>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);line-height:1.45;">${f.desc}</div>
      <div style="display:flex;justify-content:flex-end;">
        <button type="button" class="mini-action-btn ${placed ? '' : owned ? 'lead' : 'heal'}" ${!owned && !canAfford ? 'disabled' : ''}>
          ${placed ? '收起家具' : owned ? '✨ 擺放到草地' : f.trophyOnly ? '🏁 森林賽跑第1名解鎖' : f.questOnly ? `💬 ${f.questHint}` : canAfford ? `購買並擺放 (${costTags.join(' ')})` : '松露材料不足'}
        </button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (!owned) {
        if (!canAfford || specialOnly) return;
        state.bag.wildTruffles -= needWild;
        if (needGold > 0) state.bag.heldItems.gold_truffle -= needGold;
        state.ranchFurnitureOwned.push(fid);
        state.ranchFurniturePlaced.push(fid);
        SoundFX.catchWin();
        triggerHaptic([25, 30, 45]);
        if (typeof checkAchievements === 'function') checkAchievements();
        showToast(`🛋️ 購買並擺放了【${f.icon} ${f.name}】！快看上面的牧場夥伴們！`);
      } else if (placed) {
        state.ranchFurniturePlaced = state.ranchFurniturePlaced.filter(id => id !== fid);
        ranchActors.forEach(a => {
          if (a.activeFurnId === fid) a.activeFurnId = null;
          if (a.targetFurnId === fid) a.targetFurnId = null;
        });
        SoundFX.tap();
        showToast(`📦 已將【${f.name}】暫時收起。`);
      } else {
        state.ranchFurniturePlaced.push(fid);
        SoundFX.heal();
        showToast(`✨ 已在牧場草地擺上【${f.icon} ${f.name}】！`);
      }
      updateExploreHud();
      saveGameState(true);
      renderRanchDecorTab();
    });
    listEl.appendChild(card);
  });
}


function openRanchModal() {
  player.path = [];
  player.targetPin = null;
  document.getElementById('party-modal').classList.add('hidden');
  SoundFX.oink();
  syncRanchActors();
  updateRanchDigBadge();
  if (typeof updateRanchExpBadge === 'function') updateRanchExpBadge();
  switchRanchTab('team');
  document.getElementById('ranch-modal').classList.remove('hidden');
  resizeCanvases();
}

function closeRanchModal() {
  SoundFX.tap();
  player.ranchPromptCooldown = 3.2;
  document.getElementById('ranch-modal').classList.add('hidden');
  updateExploreHud();
  saveGameState(true);
}

ranchCanvas.addEventListener('pointerdown', (e) => {
  const rect = ranchCanvas.getBoundingClientRect();
  const lx = e.clientX - rect.left;
  const ly = e.clientY - rect.top;
  const w = rect.width || 360;
  const h = rect.height || 220;

  let hitActor = null;
  let bestDist = 36;
  ranchActors.forEach(a => {
    const d = Math.hypot(lx - a.xRatio * w, ly - a.yRatio * h);
    if (d < bestDist) {
      bestDist = d;
      hitActor = a;
    }
  });

  if (hitActor) {
    hitActor.jumpTimer = 0.52;
    SoundFX.oink();
    triggerHaptic(20);
    for (let i = 0; i < 3; i++) {
      ranchHearts.push({
        x: hitActor.xRatio * w + (Math.random() - 0.5) * 22,
        y: hitActor.yRatio * h - 18,
        vy: -24 - Math.random() * 14,
        life: 0.9
      });
    }
    document.getElementById('ranch-stage-badge').textContent =
      `🩷 ${hitActor.pig.isShiny ? '✨' : ''}${hitActor.pig.name} 開心地哼哼叫！`;
    return;
  }

  if ((state.ranchFurniturePlaced || []).includes('truffle_pillow') && RANCH_FURNITURE_DB?.truffle_pillow) {
    const pillow = RANCH_FURNITURE_DB.truffle_pillow;
    if (Math.hypot(lx - pillow.xRatio * w, ly - pillow.yRatio * h) < 34 && typeof openDreamMazeModal === 'function') {
      SoundFX.tap();
      openDreamMazeModal();
    }
  }
});


function buildRanchPigCard(pig, inParty, idx) {
  const isLead = inParty && idx === state.activeIndex;
  const trait = TRAITS_DB[pig.trait] || TRAITS_DB.jolly;
  const spTrait = getSpeciesTrait(pig);
  const acc = pig.accessory ? ACCESSORIES_DB[pig.accessory] : null;
  const held = pig.heldItem ? HELD_ITEMS_DB[pig.heldItem] : null;
  const sp = SPECIES_DB[pig.speciesId];
  const totalStones = EVO_STONE_ORDER.reduce((s, k) => s + (state.bag.evoStones?.[k] || 0), 0);

  const card = document.createElement('div');
  card.className = 'ranch-card' + (isLead ? ' active' : '');

  const skillChips = (pig.skills || []).map(sid => {
    const sk = SKILLS_DB[sid];
    if (!sk) return '';
    return `<div class="ranch-skill-chip"><strong>${sk.name}</strong><br><span style="color:var(--ink-muted);">${sk.desc}</span></div>`;
  }).join('');

  const expanded = ranchExpandedUids.has(pig.uid);
  const onExp = !inParty && typeof isPigOnExpedition === 'function' && isPigOnExpedition(pig.uid);
  card.innerHTML = `
    <div class="ranch-card-top">
      <canvas width="48" height="48" style="width:48px;height:48px;flex-shrink:0;"></canvas>
      <div class="party-info">
        <div class="party-name-line" style="flex-wrap:wrap;">
          <span>${pig.name}</span>
          ${pig.isShiny ? '<span class="shiny-pill">✨ 閃光</span>' : ''}
          ${onExp ? '<span class="accessory-pill" style="background:#E6F4FF;color:#14568A;border-color:#74B6E8;">🎈 遠征中</span>' : ''}
          ${pig.isGiant ? '<span class="trait-pill">🧪 巨大化</span>' : ''}
          ${pig.diyAccessoryDataUrl ? '<span class="accessory-pill">🎨 手繪飾品</span>' : ''}
          ${formatElementBadgesHtml(pig)}
          <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
          <span class="trait-pill">${trait.icon} ${trait.name}</span>
          ${acc ? `<span class="accessory-pill">${acc.icon} ${acc.name}</span>` : ''}
          ${held ? `<span class="held-item-pill">${held.icon} ${held.name}</span>` : ''}
          <span class="tabular-nums" style="font-size:12px;color:var(--ink-muted);">Lv.${pig.level}</span>
          <span class="affection-hearts-inline" title="親密度 ${pig.affection || 0}/5">${renderAffectionHearts(pig.affection || 0)}</span>
        </div>
        <div class="tabular-nums" style="font-size:11px;color:var(--ink-muted);font-weight:700;">
          HP ${pig.hp}/${pig.maxHp} · 攻${pig.atk} 防${pig.def} 速${pig.spd} · EXP ${pig.xp}/${pig.xpNext}${isLead ? ' · 領隊' : ''}
        </div>
      </div>
    </div>
    <div class="ranch-card-actions"></div>
    <div class="ranch-detail-panel ${expanded ? '' : 'hidden'}">
      <div style="font-weight:800;color:var(--ink-main);">種族特性：${spTrait.icon} ${spTrait.raceName}【${spTrait.traitName}】（${spTrait.desc}）</div>
      <div style="font-weight:800;color:var(--ink-main);margin-top:2px;">性格加成：${trait.icon} ${trait.name}（${trait.desc}）</div>
      <div style="font-weight:800;color:var(--ink-main);margin-top:2px;">攜帶道具：${held ? `${held.icon} ${held.name}（${held.desc}）` : '尚未裝備'}</div>
      <div class="ranch-skills-grid">${skillChips}</div>
    </div>
  `;

  renderPiggyPortrait(card.querySelector('canvas'), pig.speciesId, 48, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
  const actions = card.querySelector('.ranch-card-actions');

  if (inParty) {
    if (!isLead && pig.hp > 0) {
      const leadBtn = document.createElement('button');
      leadBtn.type = 'button';
      leadBtn.className = 'mini-action-btn lead';
      leadBtn.textContent = '設為領隊';
      leadBtn.addEventListener('click', () => {
        state.activeIndex = idx;
        SoundFX.oink();
        renderRanchLists();
        updateExploreHud();
        saveGameState(true);
      });
      actions.appendChild(leadBtn);
    }
    const depositBtn = document.createElement('button');
    depositBtn.type = 'button';
    depositBtn.className = 'mini-action-btn';
    depositBtn.textContent = '放入牧場';
    depositBtn.disabled = state.party.length <= 1;
    depositBtn.addEventListener('click', () => {
      if (state.party.length <= 1) return;
      const [removed] = state.party.splice(idx, 1);
      if (state.activeIndex >= state.party.length) state.activeIndex = 0;
      else if (idx < state.activeIndex) state.activeIndex -= 1;
      state.ranchPigs.push(removed);
      SoundFX.tap();
      syncRanchActors();
      renderRanchLists();
      updateExploreHud();
      saveGameState(true);
      showToast(`🏡 已將【${removed.name}】放入牧場草地休息！`);
    });
    actions.appendChild(depositBtn);
  } else {
    const joinBtn = document.createElement('button');
    joinBtn.type = 'button';
    joinBtn.className = 'mini-action-btn lead';
    joinBtn.textContent = onExp ? '🎈 遠征中' : '加入隊伍';
    joinBtn.disabled = onExp || state.party.length >= MAX_PARTY_SIZE;
    joinBtn.addEventListener('click', () => {
      if (onExp) return;
      if (state.party.length >= MAX_PARTY_SIZE) {
        showToast('隨行隊伍最多 3 隻！請先將一隻夥伴放入牧場。');
        return;
      }
      const [joined] = state.ranchPigs.splice(idx, 1);
      state.party.push(joined);
      SoundFX.oink();
      syncRanchActors();
      renderRanchLists();
      updateExploreHud();
      saveGameState(true);
      showToast(`⚔️ 【${joined.name}】已加入隨行出戰隊伍！`);
    });
    actions.appendChild(joinBtn);
  }

  const petBtn = document.createElement('button');
  petBtn.type = 'button';
  petBtn.className = 'mini-action-btn pet';
  petBtn.textContent = '💕 互動撫摸';
  petBtn.addEventListener('click', () => {
    SoundFX.tap();
    openPettingModal(pig.uid);
  });
  actions.appendChild(petBtn);

  const dojoBtn = document.createElement('button');
  dojoBtn.type = 'button';
  dojoBtn.className = 'mini-action-btn dojo';
  dojoBtn.textContent = '⚡ 技能';
  dojoBtn.addEventListener('click', () => {
    SoundFX.tap();
    openDojoModal(pig.uid);
  });
  actions.appendChild(dojoBtn);

  const itemBtn = document.createElement('button');
  itemBtn.type = 'button';
  itemBtn.className = 'mini-action-btn item';
  itemBtn.textContent = '🎒 道具';
  itemBtn.addEventListener('click', () => {
    SoundFX.tap();
    openHeldItemModal(pig.uid);
  });
  actions.appendChild(itemBtn);

  if (sp?.stoneEvolutions || totalStones > 0) {
    const stoneBtn = document.createElement('button');
    stoneBtn.type = 'button';
    stoneBtn.className = 'mini-action-btn stone';
    stoneBtn.textContent = '💎 進化石';
    stoneBtn.addEventListener('click', () => {
      SoundFX.tap();
      openEvoStoneModal(pig.uid);
    });
    actions.appendChild(stoneBtn);
  }

  if (state.bag.miracleFruits > 0) {
    const feedBtn = document.createElement('button');
    feedBtn.type = 'button';
    feedBtn.className = 'mini-action-btn miracle';
    feedBtn.textContent = '🌟 餵果實';
    feedBtn.addEventListener('click', () => {
      state.bag.miracleFruits -= 1;
      pig.hp = pig.maxHp;
      pig.status = null;
      const res = awardPiggyXp(pig, 65, true);
      SoundFX.evolve();
      triggerHaptic([25, 30, 45]);
      syncRanchActors();
      renderRanchLists();
      updateExploreHud();
      saveGameState(true);
      showToast(res.evolvedToName
        ? `✨ 餵食奇蹟果實！進化成了【${res.evolvedToName}】！`
        : `🌟 ${pig.name} 升至 Lv.${pig.level}，體力全滿！`);
      processPendingSkillLearns();
    });
    actions.appendChild(feedBtn);
  }

  const detailBtn = document.createElement('button');
  detailBtn.type = 'button';
  detailBtn.className = 'mini-action-btn';
  detailBtn.textContent = expanded ? '收起詳情' : '詳情';
  detailBtn.addEventListener('click', () => {
    SoundFX.tap();
    if (ranchExpandedUids.has(pig.uid)) ranchExpandedUids.delete(pig.uid);
    else ranchExpandedUids.add(pig.uid);
    renderRanchLists();
  });
  actions.appendChild(detailBtn);

  return card;
}

function renderRanchLists() {
  updateRanchDigBadge();
  document.getElementById('ranch-miracle-hint').textContent = `隨行上限 3 隻 · 🌟 奇蹟果實 ×${state.bag.miracleFruits}`;
  document.getElementById('ranch-party-count').textContent = `${state.party.length}/${MAX_PARTY_SIZE}`;
  document.getElementById('ranch-box-count').textContent = `${state.ranchPigs.length} 隻`;

  const partyList = document.getElementById('ranch-party-list');
  partyList.innerHTML = '';
  state.party.forEach((pig, idx) => partyList.appendChild(buildRanchPigCard(pig, true, idx)));

  const boxList = document.getElementById('ranch-box-list');
  boxList.innerHTML = '';
  if (state.ranchPigs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'ranch-empty-box';
    empty.textContent = '牧場寄放箱目前沒有其他夥伴。當收服第 4 隻以上的新夥伴時，會自動傳送到這裡散步喔！';
    boxList.appendChild(empty);
  } else {
    state.ranchPigs.forEach((pig, idx) => boxList.appendChild(buildRanchPigCard(pig, false, idx)));
  }
}

/* -------------------------------------------------------------------------
   9.1B 牧場 5×5 挖寶探險小遊戲 (v2.3 ~ v2.6)
   ------------------------------------------------------------------------- */
function rollDigReward(forceRare = false) {
  const r = Math.random();
  if (forceRare || r < 0.34) {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const st = EVO_STONES_DB[stId];
    return { kind: 'evoStone', id: stId, icon: st.icon, label: st.name };
  }
  if (r < 0.62) {
    const itemId = HELD_ITEM_ORDER[Math.floor(Math.random() * HELD_ITEM_ORDER.length)];
    const it = HELD_ITEMS_DB[itemId];
    return { kind: 'heldItem', id: itemId, icon: it.icon, label: it.name };
  }
  if (r < 0.78) return { kind: 'miracleFruits', icon: '🌟', label: '奇蹟果實' };
  if (r < 0.90) return { kind: 'wildTruffles', icon: '🌰', label: '野生松露 ×2', qty: 2 };
  return { kind: 'sweetBerries', icon: '🫐', label: '香甜漿果 ×2', qty: 2 };
}

function createNewDigBoard() {
  const indices = Array.from({ length: DIG_GRID_SIZE }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const rockSet = new Set(indices.slice(0, DIG_ROCK_COUNT));
  const treasureIndices = indices.slice(DIG_ROCK_COUNT, DIG_ROCK_COUNT + 5);
  const treasureSet = new Set(treasureIndices);

  const cells = Array.from({ length: DIG_GRID_SIZE }, (_, idx) => {
    const r = Math.floor(idx / 5);
    const c = idx % 5;
    let adjRocks = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && rockSet.has(nr * 5 + nc)) {
          adjRocks += 1;
        }
      }
    }
    if (rockSet.has(idx)) {
      return { type: 'rock', revealed: false, adjRocks };
    }
    if (treasureSet.has(idx)) {
      const isGuaranteedRare = idx === treasureIndices[0];
      return { type: 'treasure', revealed: false, adjRocks, reward: rollDigReward(isGuaranteedRare) };
    }
    return { type: 'empty', revealed: false, adjRocks };
  });

  return {
    stamina: DIG_MAX_STAMINA,
    rockHits: 0,
    finished: false,
    lootFound: [],
    cells
  };
}

function startNewDigBoard(silent = false) {
  if (state.digAttempts <= 0) {
    showToast('挖寶次數不足！在野外或村莊多走 25 步就能補充 1 次機會喔！');
    return;
  }
  state.digAttempts -= 1;
  state.digBoard = createNewDigBoard();
  state.stats.digs = (state.stats.digs || 0) + 1;
  if (typeof trackBountyProgress === 'function') trackBountyProgress('ranch_dig', 1);
  if (typeof checkAchievements === 'function') checkAchievements();
  updateRanchDigBadge();
  updateExploreHud();
  saveGameState(true);
  renderRanchDigTab();
  if (!silent) {
    SoundFX.tap();
    showToast('⛏️ 開啟了全新 5×5 寶藏土堆！依數字線索避開岩石吧！');
  }
}

function handleDigCellClick(idx) {
  const board = state.digBoard;
  if (!board || board.finished || board.stamina <= 0) return;
  const cell = board.cells[idx];
  if (!cell || cell.revealed) return;

  cell.revealed = true;
  board.stamina = Math.max(0, board.stamina - 1);

  if (cell.type === 'rock') {
    board.rockHits += 1;
    SoundFX.hit();
    triggerHaptic([35, 25, 45]);
    if (board.rockHits >= DIG_MAX_ROCK_HITS) {
      board.finished = true;
      showToast('💥 挖到第 2 顆堅硬岩石，小鏟子震壞啦！本輪挖寶結束！');
    } else {
      showToast('🪨 哎呀！挖到岩石了（再中 1 顆岩石本輪就會結束）！');
    }
  } else if (cell.type === 'treasure' && cell.reward) {
    const rw = cell.reward;
    if (rw.kind === 'evoStone') {
      state.bag.evoStones[rw.id] = (state.bag.evoStones[rw.id] || 0) + 1;
    } else if (rw.kind === 'heldItem') {
      state.bag.heldItems[rw.id] = (state.bag.heldItems[rw.id] || 0) + 1;
    } else {
      state.bag[rw.kind] = (state.bag[rw.kind] || 0) + (rw.qty || 1);
    }
    board.lootFound.push({ icon: rw.icon, label: rw.label });
    SoundFX.catchWin();
    triggerHaptic([25, 30, 50]);
    showToast(`💎 挖到寶藏！【${rw.icon} ${rw.label}】已放入背包！`);
  } else {
    SoundFX.tap();
  }

  const allTreasuresFound = board.cells.filter(c => c.type === 'treasure').every(c => c.revealed);
  if (board.stamina <= 0 || allTreasuresFound) {
    board.finished = true;
    if (allTreasuresFound) {
      showToast('🎉 太神啦！你把這片土堆的 5 個寶藏全部挖光了！');
    }
  }

  updateRanchDigBadge();
  updateExploreHud();
  saveGameState(true);
  renderRanchDigTab();
}

function renderRanchDigTab() {
  updateRanchDigBadge();
  const board = state.digBoard;
  const statusEl = document.getElementById('dig-status-bar');
  const lootEl = document.getElementById('dig-loot-summary');
  const gridEl = document.getElementById('dig-grid');
  const newBtn = document.getElementById('btn-dig-new-board');

  const stepsLeft = Math.max(1, 25 - (state.digStepsProgress || 0));

  if (!board) {
    statusEl.innerHTML = `
      <div>⛏️ 可用挖寶次數：<strong style="color:#B86300;">${state.digAttempts} 次</strong>（每走 25 步補充 1 次，還差 ${stepsLeft} 步）</div>
      <div style="color:var(--ink-muted);font-weight:700;">5×5 土堆中藏有 5 個寶藏（進化石/攜帶道具）與 5 顆堅硬岩石。挖開空地會顯示周圍 8 格岩石數！</div>
    `;
    lootEl.innerHTML = '<span>💎 準備好就點擊下方按鈕開挖！</span>';
    gridEl.innerHTML = '';
    newBtn.disabled = state.digAttempts <= 0;
    newBtn.textContent = state.digAttempts > 0
      ? `⛏️ 開啟全新挖寶區域（剩餘 ${state.digAttempts} 次）`
      : `👣 探索步數不足（還差 ${stepsLeft} 步獲得新機會）`;
    return;
  }

  const remainingTreasures = board.cells.filter(c => c.type === 'treasure' && !c.revealed).length;
  statusEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <span>⚡ 剩餘體力：<strong>${board.stamina}/${DIG_MAX_STAMINA}</strong></span>
      <span>🪨 岩石失誤：<strong>${board.rockHits}/${DIG_MAX_ROCK_HITS}</strong></span>
      <span>💎 剩餘寶藏：<strong>${remainingTreasures}/5</strong></span>
    </div>
    <div style="color:var(--ink-muted);font-weight:700;">
      ${board.finished
        ? '🏁 本輪挖寶已結束！可消耗 1 次機會開啟新區域（每走 25 步＋1 次）'
        : `點擊土塊挖掘！空地數字代表周圍 8 格岩石數 · 還差 ${stepsLeft} 步＋1 次`}
    </div>
  `;

  lootEl.innerHTML = board.lootFound.length > 0
    ? '<span>🎁 本輪收穫：</span>' + board.lootFound.map(l => `<span>${l.icon} ${l.label}</span>`).join('')
    : '<span>🌿 本輪尚未挖到寶藏，試著從低岩石數的格子附近開挖！</span>';

  gridEl.innerHTML = '';
  board.cells.forEach((cell, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dig-cell';
    const revealAll = board.finished;

    if (cell.revealed) {
      btn.disabled = true;
      if (cell.type === 'rock') {
        btn.classList.add('dug-rock');
        btn.textContent = '🪨';
      } else if (cell.type === 'treasure') {
        btn.classList.add('dug-treasure');
        btn.textContent = cell.reward?.icon || '💎';
      } else {
        btn.classList.add('dug-empty');
        btn.textContent = cell.adjRocks > 0 ? String(cell.adjRocks) : '·';
      }
    } else if (revealAll) {
      btn.disabled = true;
      btn.style.opacity = '0.55';
      if (cell.type === 'rock') {
        btn.classList.add('dug-rock');
        btn.textContent = '🪨';
      } else if (cell.type === 'treasure') {
        btn.classList.add('dug-treasure');
        btn.textContent = cell.reward?.icon || '💎';
      } else {
        btn.classList.add('dug-empty');
        btn.textContent = cell.adjRocks > 0 ? String(cell.adjRocks) : '·';
      }
    } else {
      btn.textContent = '';
      btn.addEventListener('click', () => handleDigCellClick(idx));
    }
    gridEl.appendChild(btn);
  });

  newBtn.disabled = state.digAttempts <= 0 || (!board.finished && board.stamina === DIG_MAX_STAMINA);
  newBtn.textContent = state.digAttempts > 0
    ? `⛏️ 開啟全新挖寶區域（剩餘 ${state.digAttempts} 次）`
    : `👣 冒險步數累積中（還差 ${stepsLeft} 步＋1 次）`;
}

document.getElementById('btn-dig-new-board').addEventListener('click', () => startNewDigBoard(false));

/* -------------------------------------------------------------------------
   9.1C 戰鬥攜帶道具視窗 & 元素進化石分支進化視窗 (v2.3 & v2.6)
   ------------------------------------------------------------------------- */
let selectedHeldItemPigUid = null;
function openHeldItemModal(pigUid) {
  const pig = findPiggyByUid(pigUid);
  if (!pig) return;
  selectedHeldItemPigUid = pig.uid;
  renderHeldItemModal();
  document.getElementById('held-item-modal').classList.remove('hidden');
}

function renderHeldItemModal() {
  const pig = findPiggyByUid(selectedHeldItemPigUid);
  if (!pig) return;
  renderPiggyPortrait(
    document.getElementById('held-item-preview-canvas'),
    pig.speciesId, 64, pig.isShiny, pig.accessory, getPigRenderOpts(pig)
  );
  const curItem = pig.heldItem ? HELD_ITEMS_DB[pig.heldItem] : null;
  const spTrait = getSpeciesTrait(pig);
  document.getElementById('held-item-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${pig.isShiny ? '✨' : ''}${pig.name}</strong>
      <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
      ${curItem ? `<span class="held-item-pill">${curItem.icon} ${curItem.name}</span>` : ''}
    </div>
    <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
      ${curItem ? `目前攜帶：${curItem.name}（${curItem.desc}）` : '尚未裝備攜帶道具（可透過牧場挖寶或對戰獲得）'}
    </div>
  `;

  const list = document.getElementById('held-item-list');
  list.innerHTML = '';

  if (curItem) {
    const unequipCard = document.createElement('div');
    unequipCard.className = 'item-select-card equipped';
    unequipCard.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="font-size:13.5px;font-weight:900;">${curItem.icon} 目前裝備中：${curItem.name}</div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${curItem.desc}</div>
      </div>
      <button type="button" class="mini-action-btn danger">卸下放回背包</button>
    `;
    unequipCard.querySelector('button').addEventListener('click', () => {
      state.bag.heldItems[pig.heldItem] = (state.bag.heldItems[pig.heldItem] || 0) + 1;
      pig.heldItem = null;
      SoundFX.tap();
      saveGameState(true);
      updateExploreHud();
      renderHeldItemModal();
      if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
      if (!document.getElementById('ranch-modal').classList.contains('hidden')) renderRanchLists();
    });
    list.appendChild(unequipCard);
  }

  HELD_ITEM_ORDER.forEach(itemId => {
    const it = HELD_ITEMS_DB[itemId];
    const count = state.bag.heldItems?.[itemId] || 0;
    const isEquippedHere = pig.heldItem === itemId;
    const card = document.createElement('div');
    card.className = 'item-select-card' + (isEquippedHere ? ' equipped' : '');
    card.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="font-size:13.5px;font-weight:900;">${it.icon} ${it.name} <span class="tabular-nums" style="color:var(--ink-muted);font-size:12px;">×${count}</span></div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${it.desc}</div>
      </div>
      <button type="button" class="mini-action-btn item" ${count <= 0 || isEquippedHere ? 'disabled' : ''}>
        ${isEquippedHere ? '已裝備' : count > 0 ? '裝備' : '無庫存'}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (count <= 0 || isEquippedHere) return;
      if (pig.heldItem && HELD_ITEMS_DB[pig.heldItem]) {
        state.bag.heldItems[pig.heldItem] = (state.bag.heldItems[pig.heldItem] || 0) + 1;
      }
      state.bag.heldItems[itemId] -= 1;
      pig.heldItem = itemId;
      SoundFX.catchWin();
      saveGameState(true);
      updateExploreHud();
      renderHeldItemModal();
      if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
      if (!document.getElementById('ranch-modal').classList.contains('hidden')) renderRanchLists();
      showToast(`🎒 ${pig.name} 裝備了【${it.icon} ${it.name}】！`);
    });
    list.appendChild(card);
  });
}

document.getElementById('btn-close-held-item').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('held-item-modal').classList.add('hidden');
});

let selectedEvoStonePigUid = null;
function openEvoStoneModal(pigUid) {
  const pig = findPiggyByUid(pigUid);
  if (!pig) return;
  selectedEvoStonePigUid = pig.uid;
  renderEvoStoneModal();
  document.getElementById('evo-stone-modal').classList.remove('hidden');
}

function renderEvoStoneModal() {
  const pig = findPiggyByUid(selectedEvoStonePigUid);
  if (!pig) return;
  const sp = SPECIES_DB[pig.speciesId];
  renderPiggyPortrait(
    document.getElementById('evo-stone-preview-canvas'),
    pig.speciesId, 64, pig.isShiny, pig.accessory, getPigRenderOpts(pig)
  );
  document.getElementById('evo-stone-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${pig.isShiny ? '✨' : ''}${pig.name}</strong>
      ${formatElementBadgesHtml(pig)}
      <span style="font-size:12px;font-weight:800;color:var(--ink-muted);">Lv.${pig.level}</span>
    </div>
    <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
      ${sp?.stoneEvolutions
        ? '✨ 此夥伴具有元素進化石特殊分支進化潛力！'
        : '只有蘑菇豬、橡果松鼠、貝殼小獺、月光疾風兔可觸發分支進化喔！'}
    </div>
  `;

  const list = document.getElementById('evo-stone-list');
  list.innerHTML = '';
  EVO_STONE_ORDER.forEach(stoneId => {
    const st = EVO_STONES_DB[stoneId];
    const count = state.bag.evoStones?.[stoneId] || 0;
    const targetId = sp?.stoneEvolutions?.[stoneId];
    const targetSp = targetId ? SPECIES_DB[targetId] : null;
    const canEvolve = Boolean(targetSp && count > 0);

    const card = document.createElement('div');
    card.className = 'item-select-card' + (targetSp ? ' equipped' : '');
    card.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="font-size:13.5px;font-weight:900;">${st.icon} ${st.name} <span class="tabular-nums" style="color:var(--ink-muted);font-size:12px;">×${count}</span></div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${st.desc}</div>
      </div>
      <button type="button" class="mini-action-btn stone" ${canEvolve ? '' : 'disabled'}>
        ${targetSp ? (count > 0 ? `進化成 ${targetSp.name}` : '數量不足') : '不適用'}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (!canEvolve) return;
      const res = evolvePiggyByStone(pig, stoneId);
      if (!res) return;
      SoundFX.evolve();
      triggerHaptic([45, 30, 50, 30, 90]);
      document.getElementById('evo-stone-modal').classList.add('hidden');
      updateExploreHud();
      refreshTitleScreen();
      saveGameState(true);
      if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
      if (!document.getElementById('ranch-modal').classList.contains('hidden')) {
        syncRanchActors();
        renderRanchLists();
      }
      showToast(`💎 奇蹟光芒！【${res.prevName}】進化成了【${res.nextSp.name}】！`);
      processPendingSkillLearns();
    });
    list.appendChild(card);
  });
}

document.getElementById('btn-close-evo-stone').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('evo-stone-modal').classList.add('hidden');
});

/* -------------------------------------------------------------------------
   9.2 隨身料理鍋與可愛飾品系統 (v1.3)
   ------------------------------------------------------------------------- */
let selectedKitchenPigUid = null;

function openKitchenModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (!allPigs.some(p => p.uid === selectedKitchenPigUid)) {
    selectedKitchenPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  renderKitchenModal();
  document.getElementById('kitchen-modal').classList.remove('hidden');
}

function renderKitchenModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  const targetPig = findPiggyByUid(selectedKitchenPigUid) || allPigs[0];
  if (!targetPig) return;
  selectedKitchenPigUid = targetPig.uid;

  document.getElementById('kitchen-pantry-bar').innerHTML = `
    <span>🌰 野生松露 ×${state.bag.wildTruffles}</span>
    <span>🫐 香甜漿果 ×${state.bag.sweetBerries}</span>
    <span>🌟 奇蹟果實 ×${state.bag.miracleFruits}</span>
    <span>🍙 香甜松露 ×${state.bag.truffles}</span>
  `;

  const mileBar = document.getElementById('kitchen-milestone-bar');
  if (mileBar) {
    const cook3Count = state.threeStarCookCount || 0;
    mileBar.innerHTML = state.souffleBearUnlocked
      ? `<div>🍰 甜點傳說達成！<strong>#052 蓬蓬舒芙蕾熊</strong> 已被香氣吸引加入冒險！</div><div style="font-size:11px;opacity:0.85;">累積三星米其林料理：${cook3Count} 道（三星烹飪效果全部翻倍！）</div>`
      : `<div>🍰 三星米其林甜點進度：<strong>${Math.min(10, cook3Count)}/10 道</strong></div><div style="font-size:11px;opacity:0.9;">在 15 秒節奏料理衝出高連擊做出三星級美味，集滿 10 道將引來隱藏美食神獸 <strong>#052【蓬蓬舒芙蕾熊】</strong>！</div>`;
  }

  renderPiggyPortrait(
    document.getElementById('kitchen-preview-canvas'),
    targetPig.speciesId, 76, targetPig.isShiny, targetPig.accessory, getPigRenderOpts(targetPig)
  );

  const trait = TRAITS_DB[targetPig.trait] || TRAITS_DB.jolly;
  const spTrait = getSpeciesTrait(targetPig);
  const acc = targetPig.accessory ? ACCESSORIES_DB[targetPig.accessory] : null;
  document.getElementById('kitchen-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${targetPig.isShiny ? '✨' : ''}${targetPig.name}</strong>
      <span style="font-size:12px;font-weight:800;color:var(--ink-muted);">Lv.${targetPig.level}</span>
      ${formatElementBadgesHtml(targetPig)}
      <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
      <span class="trait-pill">${trait.icon} ${trait.name}</span>
      ${acc ? `<span class="accessory-pill">${acc.icon} ${acc.name}</span>` : ''}
    </div>
    <div class="stat-chips tabular-nums">
      <span class="stat-chip">HP ${targetPig.hp}/${targetPig.maxHp}</span>
      <span class="stat-chip">攻 ${targetPig.atk}${targetPig.bonusAtk ? `(+${targetPig.bonusAtk})` : ''}</span>
      <span class="stat-chip">防 ${targetPig.def}</span>
      <span class="stat-chip">速 ${targetPig.spd}${targetPig.bonusSpd ? `(+${targetPig.bonusSpd})` : ''}</span>
    </div>
  `;

  const strip = document.getElementById('kitchen-pig-strip');
  strip.innerHTML = '';
  allPigs.forEach(pig => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (pig.uid === targetPig.uid ? ' selected' : '');
    chip.innerHTML = `
      <canvas width="40" height="40" style="width:40px;height:40px;"></canvas>
      <span>${pig.isShiny ? '✨' : ''}${pig.name}</span>
    `;
    renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 40, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      selectedKitchenPigUid = pig.uid;
      renderKitchenModal();
    });
    strip.appendChild(chip);
  });

  const recipeList = document.getElementById('kitchen-recipe-list');
  recipeList.innerHTML = '';
  const costLabels = { wildTruffles: '🌰 野生松露', sweetBerries: '🫐 香甜漿果', miracleFruits: '🌟 奇蹟果實' };

  RECIPES_DB.forEach(rec => {
    let canCook = true;
    const costPills = Object.entries(rec.cost).map(([k, req]) => {
      const have = state.bag[k] || 0;
      if (have < req) canCook = false;
      return `<span class="recipe-cost-pill ${have < req ? 'missing' : ''}">${costLabels[k]} ${have}/${req}</span>`;
    }).join('');

    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.innerHTML = `
      <div class="recipe-head">
        <div style="font-size:15px;font-weight:900;">${rec.icon} ${rec.name}</div>
        <div class="recipe-cost-row">${costPills}</div>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">${rec.effectDesc}</div>
      <button class="cook-btn" type="button" ${canCook ? '' : 'disabled'}>
        ${canCook ? `🎵 開始 15秒節奏烘焙！` : '食材不足（打怪/採果/挖寶可得）'}
      </button>
    `;
    card.querySelector('.cook-btn').addEventListener('click', () => {
      if (typeof startCookingRhythm === 'function') startCookingRhythm(rec.id);
      else cookRecipe(rec.id, 1);
    });
    recipeList.appendChild(card);
  });
}

function cookRecipe(recipeId, starRating = 1) {
  const rec = RECIPES_DB.find(r => r.id === recipeId);
  const pig = findPiggyByUid(selectedKitchenPigUid);
  if (!rec || !pig) return;

  for (const [k, req] of Object.entries(rec.cost)) {
    const have = state.bag[k] || 0;
    if (have < req) {
      showToast('食材數量不足喔！');
      return;
    }
  }
  for (const [k, req] of Object.entries(rec.cost)) {
    state.bag[k] -= req;
  }

  const mult = starRating >= 3 ? 2 : 1;
  let extraMsg = '';
  if (rec.id === 'truffle_steak') {
    const addAtk = 2 * mult;
    pig.bonusAtk = (pig.bonusAtk || 0) + addAtk;
    recalcPiggyStats(pig, false);
    extraMsg = `基礎攻擊 +${addAtk}`;
  } else if (rec.id === 'berry_soda') {
    const addSpd = 2 * mult;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    recalcPiggyStats(pig, false);
    extraMsg = `基礎速度 +${addSpd}`;
  } else if (rec.id === 'miracle_stew') {
    let evolvedName = null;
    for (let lvStep = 0; lvStep < mult; lvStep++) {
      const needed = Math.max(20, pig.xpNext - pig.xp);
      const res = awardPiggyXp(pig, needed, true);
      if (res.evolvedToName) evolvedName = res.evolvedToName;
    }
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = evolvedName ? `連升並進化成【${evolvedName}】` : `升到 Lv.${pig.level} 並回滿血`;
  } else if (rec.id === 'golden_truffle_souffle') {
    const addAtk = 2 * mult;
    const addSpd = 1 * mult;
    pig.bonusAtk = (pig.bonusAtk || 0) + addAtk;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    recalcPiggyStats(pig, false);
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = `攻 +${addAtk} · 速 +${addSpd} 並回滿體力`;
  } else if (rec.id === 'berry_honey_pancake') {
    const addSpd = 2 * mult;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    const res = awardPiggyXp(pig, 45 * mult, true);
    recalcPiggyStats(pig, false);
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = res.evolvedToName
      ? `速 +${addSpd} · 進化成【${res.evolvedToName}】並回滿血`
      : `速 +${addSpd} · 經驗 +${45 * mult} 並回滿體力`;
  } else if (rec.id === 'rainbow_jelly_pudding') {
    const addAtk = 1 * mult;
    const addSpd = 1 * mult;
    pig.bonusAtk = (pig.bonusAtk || 0) + addAtk;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    let evolvedName = null;
    for (let lvStep = 0; lvStep < mult; lvStep++) {
      const needed = Math.max(20, pig.xpNext - pig.xp);
      const res = awardPiggyXp(pig, needed, true);
      if (res.evolvedToName) evolvedName = res.evolvedToName;
    }
    recalcPiggyStats(pig, false);
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = evolvedName
      ? `攻/速 +${mult} · 進化成【${evolvedName}】並淨化回滿`
      : `攻/速 +${mult} · 升到 Lv.${pig.level} 並淨化回滿`;
  }

  if (rec.accessory && ACCESSORIES_DB[rec.accessory]) {
    pig.accessory = rec.accessory;
  }

  state.stats.cooks = (state.stats.cooks || 0) + 1;
  if (starRating >= 3) {
    state.threeStarCookCount = (state.threeStarCookCount || 0) + 1;
  }
  if (typeof trackBountyProgress === 'function') trackBountyProgress('cook_recipe', 1);
  if (typeof checkAchievements === 'function') checkAchievements();

  SoundFX.evolve();
  triggerHaptic([30, 25, 50]);
  updateExploreHud();
  saveGameState(true);
  renderKitchenModal();

  const starLabel = starRating >= 3 ? '★★★ 三星米其林級（效果翻倍！）' : starRating === 2 ? '★★☆ 二星主廚級' : '★☆☆ 一星家常級';
  const accInfo = rec.accessory ? `並戴上【${ACCESSORIES_DB[rec.accessory].name}】` : '';
  showToast(`${rec.icon} ${starLabel}！${pig.name} 享用${rec.name}，${extraMsg}${accInfo}！`);

  if (starRating >= 3 && state.quests?.xiaoyou === 0) {
    showToast('🎀 已完成【三星米其林夢幻甜點】！快去新手村櫻花樹下找小悠吧！');
  }

  if (starRating >= 3 && (state.threeStarCookCount || 0) >= 10 && !state.souffleBearUnlocked) {
    state.souffleBearUnlocked = true;
    grantSpecialCreature('soufflebear', 15, '🍰 料理香氣飄徹雲霄！隱藏美食神獸【#052 蓬蓬舒芙蕾熊】被吸引加入了！');
  }
  processPendingSkillLearns();
}

/* -------------------------------------------------------------------------
   9.7 特寫撫摸互動系統（親密度愛心、震動回饋與每日提升）(v3.0)
   ------------------------------------------------------------------------- */

let activePettingUid = null;
let petProgress = 0;
let petHappyTimer = 0;
let petPointerActive = false;
let petLastPos = null;
let petLastHapticAt = 0;
const petHearts = [];

function updatePettingUI() {
  const pig = findPiggyByUid(activePettingUid);
  if (!pig) return;
  const aff = pig.affection || 0;
  const todayKey = getTodayDateKey();
  const maxed = aff >= 5;
  const pettedToday = pig.lastPetDate === todayKey;

  document.getElementById('petting-title').textContent = `💕 互動撫摸 · ${pig.isShiny ? '✨' : ''}${pig.name}`;
  document.getElementById('petting-hearts-display').textContent = `${renderAffectionHearts(aff)} ${aff}/5`;
  document.getElementById('petting-daily-status').textContent = maxed
    ? '💖 已達滿級親密度'
    : pettedToday
    ? '✅ 今日親密度已提升 (+1/日)'
    : '✨ 今日可提升 +1 顆心';
  document.getElementById('petting-progress-fill').style.width = `${Math.min(100, Math.round(petProgress))}%`;

  const msgEl = document.getElementById('petting-status-msg');
  if (maxed) {
    msgEl.textContent = `💖 ${pig.name} 對你的信賴已達最高點！戰鬥時瀕死有 25% 機率發動【羈絆毅力】！`;
  } else if (pettedToday) {
    msgEl.textContent = `🩷 ${pig.name} 開心地哼哼撒嬌中！（明天再來撫摸可以繼續增加愛心喔）`;
  } else if (aff >= 3) {
    msgEl.textContent = `💕 羈絆毅力已啟用！繼續撫摸累積滿條吧（進度 ${Math.round(petProgress)}%）`;
  } else {
    msgEl.textContent = `👆 來回輕輕撫摸牠的頭與臉頰，集滿即可提升親密度！（${Math.round(petProgress)}%）`;
  }
}

function openPettingModal(pigUid) {
  const pig = findPiggyByUid(pigUid);
  if (!pig) return;
  activePettingUid = pig.uid;
  petProgress = 0;
  petHappyTimer = 0;
  petPointerActive = false;
  petLastPos = null;
  petHearts.length = 0;
  updatePettingUI();
  document.getElementById('petting-modal').classList.remove('hidden');
  resizeCanvases();
}

function spawnPetHeartAt(lx, ly) {
  petHearts.push({
    x: lx + (Math.random() - 0.5) * 28,
    y: ly - 10 + (Math.random() - 0.5) * 16,
    vy: -36 - Math.random() * 20,
    vx: (Math.random() - 0.5) * 22,
    size: 16 + Math.random() * 8,
    life: 0.95
  });
}

function handlePetStroke(lx, ly, dist) {
  const pig = findPiggyByUid(activePettingUid);
  if (!pig) return;
  petHappyTimer = 0.45;
  SoundFX.purr();
  const nowMs = Date.now();
  if (nowMs - petLastHapticAt >= 180) {
    petLastHapticAt = nowMs;
    triggerHaptic(20);
  }
  if (Math.random() < 0.55) spawnPetHeartAt(lx, ly);

  const todayKey = getTodayDateKey();
  const canGain = (pig.affection || 0) < 5 && pig.lastPetDate !== todayKey;
  if (canGain) {
    petProgress = Math.min(100, petProgress + Math.min(9, dist * 0.16));
    if (petProgress >= 100) {
      petProgress = 0;
      pig.affection = Math.min(5, (pig.affection || 0) + 1);
      pig.lastPetDate = todayKey;
      state.stats.pets = (state.stats.pets || 0) + 1;
      SoundFX.catchWin();
      triggerHaptic([25, 30, 50]);
      for (let i = 0; i < 12; i++) spawnPetHeartAt(lx, ly);
      trackBountyProgress('pet_partner', 1);
      checkAchievements();
      saveGameState(true);
      showToast(`💖 【${pig.name}】好開心！親密度提升至 ${pig.affection}/5 顆心！`);
    }
  } else {
    petProgress = (petProgress + Math.min(8, dist * 0.14)) % 100;
  }
  updatePettingUI();
}

if (pettingCanvas) {
  pettingCanvas.addEventListener('pointerdown', (e) => {
    const rect = pettingCanvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    petPointerActive = true;
    petLastPos = { x: lx, y: ly };
    petHappyTimer = 0.35;
    SoundFX.purr();
    triggerHaptic(20);
    spawnPetHeartAt(lx, ly);
  });
  pettingCanvas.addEventListener('pointermove', (e) => {
    if (!petPointerActive || !petLastPos) return;
    const rect = pettingCanvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const dist = Math.hypot(lx - petLastPos.x, ly - petLastPos.y);
    if (dist >= 4) {
      petLastPos = { x: lx, y: ly };
      handlePetStroke(lx, ly, dist);
    }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(evt => {
    pettingCanvas.addEventListener(evt, () => {
      petPointerActive = false;
      petLastPos = null;
    });
  });
}


document.getElementById('btn-party-open-ranch').addEventListener('click', openRanchModal);
document.getElementById('btn-close-ranch').addEventListener('click', closeRanchModal);

document.getElementById('btn-open-kitchen').addEventListener('click', () => { SoundFX.tap(); openKitchenModal(); });
document.getElementById('btn-close-kitchen').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('kitchen-modal').classList.add('hidden');
});

const closePettingBtn = document.getElementById('btn-close-petting');
if (closePettingBtn) {
  closePettingBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('petting-modal').classList.add('hidden');
    activePettingUid = null;
    if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
    if (!document.getElementById('ranch-modal').classList.contains('hidden')) renderRanchLists();
  });
}


/* -------------------------------------------------------------------------
   9.8 牧場「熱氣球遠征小隊」（離線真實時間計算、冒險日記與獎勵領取）(v4.0)
   ------------------------------------------------------------------------- */
let selectedExpRouteId = EXPEDITION_ROUTES_ORDER[0] || 'sunlit_grove';
let selectedExpPigUids = [];

function isPigOnExpedition(uid) {
  return Boolean(state.expedition && Array.isArray(state.expedition.pigUids) && state.expedition.pigUids.includes(uid));
}

function formatExpRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateRanchExpBadge() {
  const badge = document.getElementById('ranch-exp-badge');
  if (!badge) return;
  if (!state.expedition) {
    badge.textContent = '';
    return;
  }
  const done = Date.now() >= state.expedition.endTime;
  badge.textContent = done ? '(🎁可領)' : '(🎈進行中)';
}

function updateExpeditionCountdownUI() {
  const timerEl = document.getElementById('exp-live-countdown');
  const fillEl = document.getElementById('exp-live-progress-fill');
  const claimBtn = document.getElementById('btn-claim-expedition');
  if (!state.expedition || !timerEl) return;

  const now = Date.now();
  const total = Math.max(1000, state.expedition.endTime - state.expedition.startTime);
  const remain = Math.max(0, state.expedition.endTime - now);
  const pct = Math.min(100, Math.max(0, ((now - state.expedition.startTime) / total) * 100));
  if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;

  if (remain <= 0) {
    timerEl.textContent = '🎉 遠征完成！氣球已帶著寶藏返航！';
    if (claimBtn && claimBtn.disabled) {
      claimBtn.disabled = false;
      claimBtn.textContent = '🎁 領取遠征寶藏與冒險日記！';
    }
  } else {
    timerEl.textContent = `⏳ 距離返航還有 ${formatExpRemaining(remain)}`;
  }
}

function generateExpeditionDiary(route, pigs) {
  const lines = [];
  const poolRoute = EXPEDITION_DIARY_TEMPLATES[route.diaryTag] || [];
  const poolCommon = EXPEDITION_DIARY_TEMPLATES.common || [];
  const names = pigs.map(p => p.name);
  const pickName = (idx) => names[idx % names.length] || '小豬';

  if (poolRoute.length > 0) {
    const tpl1 = poolRoute[Math.floor(Math.random() * poolRoute.length)];
    lines.push(tpl1.replace(/\{name\}/g, pickName(0)));
  }
  if (poolCommon.length > 0) {
    const idxA = Math.floor(Math.random() * poolCommon.length);
    lines.push(poolCommon[idxA].replace(/\{name\}/g, pickName(1)));
    if (poolCommon.length > 1) {
      const idxB = (idxA + 1 + Math.floor(Math.random() * (poolCommon.length - 1))) % poolCommon.length;
      lines.push(poolCommon[idxB].replace(/\{name\}/g, pickName(2)));
    }
  }
  return lines.slice(0, 3);
}

function renderRanchExpeditionTab() {
  updateRanchExpBadge();
  const statusEl = document.getElementById('ranch-expedition-status');
  const diaryEl = document.getElementById('ranch-expedition-diary');
  const contentEl = document.getElementById('ranch-expedition-content');
  if (!statusEl || !diaryEl || !contentEl) return;

  statusEl.innerHTML = '';
  diaryEl.innerHTML = '';
  contentEl.innerHTML = '';

  // 顯示最新遠征冒險日記
  if (Array.isArray(state.expeditionDiary) && state.expeditionDiary.length > 0) {
    const dCard = document.createElement('div');
    dCard.className = 'exp-diary-box';
    const recent = state.expeditionDiary[0];
    dCard.innerHTML = `
      <div style="font-size:12.5px;font-weight:900;color:#7A4400;margin-bottom:4px;">📖 最新遠征冒險日記 · ${recent.routeIcon} ${recent.routeName}</div>
      ${(recent.lines || []).map(l => `<div style="margin-top:3px;">• ${l}</div>`).join('')}
      ${recent.lootText ? `<div style="margin-top:5px;font-size:11.5px;color:#2D7A47;font-weight:900;">🎁 收穫：${recent.lootText}</div>` : ''}
    `;
    diaryEl.appendChild(dCard);
  }

  if (state.expedition) {
    const route = EXPEDITION_ROUTES_DB[state.expedition.routeId] || EXPEDITION_ROUTES_DB.sunlit_grove;
    const expPigs = (state.expedition.pigUids || []).map(uid => findPiggyByUid(uid)).filter(Boolean);
    const done = Date.now() >= state.expedition.endTime;

    statusEl.innerHTML = `
      <div class="exp-route-card selected">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="font-size:15px;font-weight:900;">${route.icon} ${route.name}</div>
          <span class="exp-badge">${done ? '🎉 已返航' : '🎈 飛行中'}</span>
        </div>
        <div id="exp-live-countdown" class="tabular-nums" style="font-size:13px;font-weight:900;color:#14568A;"></div>
        <div class="exp-progress-track"><div class="exp-progress-fill" id="exp-live-progress-fill"></div></div>
        <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
          出發小隊：${expPigs.map(p => `${p.isShiny ? '✨' : ''}${p.name} Lv.${p.level}`).join('、') || '遠征夥伴'}
        </div>
        <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">預計收穫：${route.rewardPreview}</div>
        <button type="button" class="cook-btn" id="btn-claim-expedition" ${done ? '' : 'disabled'}>
          ${done ? '🎁 領取遠征寶藏與冒險日記！' : '🎈 熱氣球遠征進行中（關閉遊戲也會計時）'}
        </button>
      </div>
    `;
    updateExpeditionCountdownUI();
    document.getElementById('btn-claim-expedition').addEventListener('click', claimExpeditionRewards);
    return;
  }

  // 尚未出發：選擇牧場夥伴（最多 3 隻）與遠征路線
  selectedExpPigUids = selectedExpPigUids.filter(uid => state.ranchPigs.some(p => p.uid === uid)).slice(0, 3);

  statusEl.innerHTML = `
    <div style="background:var(--bg-soft);border-radius:14px;padding:10px 12px;">
      <div style="font-size:12.5px;font-weight:900;margin-bottom:6px;">
        🎈 第一步：挑選留在牧場的夥伴出發（已選 <span class="tabular-nums">${selectedExpPigUids.length}</span>/3 隻）
      </div>
      <div class="kitchen-pig-strip" id="exp-pig-strip"></div>
      <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:5px;">
        ※ 只有寄放在牧場的夥伴能搭乘熱氣球出門遠征；離線關閉遊戲也會依據真實時間持續計時！
      </div>
    </div>
  `;

  const strip = document.getElementById('exp-pig-strip');
  if (state.ranchPigs.length === 0) {
    strip.innerHTML = '<div style="font-size:12px;font-weight:700;color:var(--ink-muted);padding:6px 2px;">牧場寄放箱目前沒有空閒夥伴，可先將隨行隊伍多餘夥伴放入牧場！</div>';
  } else {
    state.ranchPigs.forEach(pig => {
      const picked = selectedExpPigUids.includes(pig.uid);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'kitchen-pig-chip' + (picked ? ' selected' : '');
      chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${pig.isShiny ? '✨' : ''}${pig.name}</span>`;
      renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 40, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
      chip.addEventListener('click', () => {
        SoundFX.tap();
        if (picked) {
          selectedExpPigUids = selectedExpPigUids.filter(id => id !== pig.uid);
        } else {
          if (selectedExpPigUids.length >= 3) {
            showToast('熱氣球小隊最多只能搭載 3 隻夥伴喔！');
            return;
          }
          selectedExpPigUids.push(pig.uid);
        }
        renderRanchExpeditionTab();
      });
      strip.appendChild(chip);
    });
  }

  EXPEDITION_ROUTES_ORDER.forEach(rid => {
    const r = EXPEDITION_ROUTES_DB[rid];
    if (!r) return;
    const isSel = selectedExpRouteId === rid;
    const card = document.createElement('div');
    card.className = 'exp-route-card' + (isSel ? ' selected' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="font-size:14.5px;font-weight:900;">${r.icon} ${r.name}</div>
        <span class="exp-badge">⏱ ${r.durationLabel}</span>
      </div>
      <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);line-height:1.45;">收穫：${r.rewardPreview}</div>
      <button type="button" class="cook-btn" ${selectedExpPigUids.length === 0 ? 'disabled' : ''}>
        ${selectedExpPigUids.length > 0 ? `🎈 派出 ${selectedExpPigUids.length} 隻夥伴搭乘熱氣球出發！` : '請先從上方挑選至少 1 隻牧場夥伴'}
      </button>
    `;
    card.addEventListener('click', (ev) => {
      if (ev.target.tagName === 'BUTTON') return;
      selectedExpRouteId = rid;
      renderRanchExpeditionTab();
    });
    card.querySelector('button').addEventListener('click', () => {
      if (selectedExpPigUids.length === 0) return;
      startExpedition(rid, [...selectedExpPigUids]);
    });
    contentEl.appendChild(card);
  });
}

function startExpedition(routeId, pigUids) {
  const route = EXPEDITION_ROUTES_DB[routeId];
  if (!route || !Array.isArray(pigUids) || pigUids.length === 0 || state.expedition) return;
  const now = Date.now();
  state.expedition = {
    routeId,
    pigUids: pigUids.slice(0, 3),
    startTime: now,
    endTime: now + route.durationSec * 1000
  };
  selectedExpPigUids = [];
  SoundFX.catchWin();
  triggerHaptic([25, 20, 40]);
  saveGameState(true);
  updateRanchExpBadge();
  renderRanchExpeditionTab();
  renderRanchLists();
  showToast(`🎈 熱氣球升空！小隊已出發前往【${route.name}】！`);
}

function claimExpeditionRewards() {
  if (!state.expedition) return;
  if (Date.now() < state.expedition.endTime) return;

  const route = EXPEDITION_ROUTES_DB[state.expedition.routeId] || EXPEDITION_ROUTES_DB.sunlit_grove;
  const pigs = (state.expedition.pigUids || []).map(uid => findPiggyByUid(uid)).filter(Boolean);
  const lootParts = [];

  if (route.rewards.sweetBerries) {
    state.bag.sweetBerries += route.rewards.sweetBerries;
    lootParts.push(`🫐 香甜漿果×${route.rewards.sweetBerries}`);
  }
  if (route.rewards.wildTruffles) {
    state.bag.wildTruffles += route.rewards.wildTruffles;
    lootParts.push(`🌰 野生松露×${route.rewards.wildTruffles}`);
  }
  if (route.rewards.truffles) {
    state.bag.truffles += route.rewards.truffles;
    lootParts.push(`🍙 香甜松露×${route.rewards.truffles}`);
  }
  if (route.rewards.miracleFruits) {
    state.bag.miracleFruits += route.rewards.miracleFruits;
    lootParts.push(`🌟 奇蹟果實×${route.rewards.miracleFruits}`);
  }
  if (route.rewards.shinyIncense) {
    state.bag.shinyIncense = (state.bag.shinyIncense || 0) + route.rewards.shinyIncense;
    lootParts.push(`🌸 閃光香薰×${route.rewards.shinyIncense}`);
  }
  if (route.rewards.goldTruffle) {
    state.bag.heldItems.gold_truffle = (state.bag.heldItems.gold_truffle || 0) + route.rewards.goldTruffle;
    lootParts.push(`🍄 黃金松露×${route.rewards.goldTruffle}`);
  }

  if (Math.random() < (route.stoneChance || 0)) {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + 1;
    const st = EVO_STONES_DB[stId];
    lootParts.push(`${st.icon} ${st.name}×1`);
  }

  const evoNames = [];
  pigs.forEach(p => {
    const res = awardPiggyXp(p, route.xp, true);
    if (res.evolvedToName) evoNames.push(res.evolvedToName);
  });
  if (evoNames.length > 0) lootParts.push(`✨ 進化成【${evoNames.join('、')}】`);
  lootParts.push(`EXP +${route.xp}`);

  const lines = generateExpeditionDiary(route, pigs);
  if (!Array.isArray(state.expeditionDiary)) state.expeditionDiary = [];
  state.expeditionDiary.unshift({
    routeIcon: route.icon,
    routeName: route.name,
    lines,
    lootText: lootParts.join(' · '),
    claimedAt: Date.now()
  });
  state.expeditionDiary = state.expeditionDiary.slice(0, 5);

  state.expedition = null;
  SoundFX.evolve();
  triggerHaptic([35, 30, 55]);
  updateRanchExpBadge();
  updateExploreHud();
  syncRanchActors();
  renderRanchLists();
  renderRanchExpeditionTab();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();
  showToast(`🎈 遠征滿載而歸！獲得 ${lootParts.join('、')}！`);
  processPendingSkillLearns();
}

/* -------------------------------------------------------------------------
   9.9 地圖隨機事件：「神秘旅行浣熊商人」商店互動系統 (v4.0)
   ------------------------------------------------------------------------- */
let selectedRaccoonPigUid = null;

function openRaccoonModal() {
  if (!state.raccoonMerchant) return;
  player.path = [];
  player.targetPin = null;
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length > 0 && !allPigs.some(p => p.uid === selectedRaccoonPigUid)) {
    selectedRaccoonPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  SoundFX.tap();
  renderRaccoonModal();
  document.getElementById('raccoon-modal').classList.remove('hidden');
}

function renderRaccoonModal() {
  const walletEl = document.getElementById('raccoon-wallet-bar');
  const stripEl = document.getElementById('raccoon-pig-strip');
  const listEl = document.getElementById('raccoon-shop-list');
  if (!walletEl || !stripEl || !listEl) return;

  const goldCount = state.bag.heldItems?.gold_truffle || 0;
  walletEl.innerHTML = `
    <span>🌰 野生松露 ×${state.bag.wildTruffles}</span>
    <span>🍄 黃金松露 ×${goldCount}</span>
    <span>📍 僅限本輪出現</span>
  `;

  const allPigs = [...state.party, ...state.ranchPigs];
  let targetPig = findPiggyByUid(selectedRaccoonPigUid) || allPigs[0];
  if (targetPig) selectedRaccoonPigUid = targetPig.uid;

  stripEl.innerHTML = '';
  allPigs.forEach(pig => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (pig.uid === targetPig?.uid ? ' selected' : '');
    chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${pig.isShiny ? '✨' : ''}${pig.name}${pig.isGiant ? '🧪' : ''}</span>`;
    renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 40, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      selectedRaccoonPigUid = pig.uid;
      renderRaccoonModal();
    });
    stripEl.appendChild(chip);
  });

  listEl.innerHTML = '';
  RACCOON_SHOP_ITEMS.forEach(item => {
    const reqWild = item.cost.wildTruffles || 0;
    const reqGold = item.cost.goldTruffle || 0;
    const affordable = state.bag.wildTruffles >= reqWild && goldCount >= reqGold;
    const alreadyGiant = item.id === 'giant_potion' && targetPig?.isGiant;

    const costBadges = [];
    if (reqWild > 0) costBadges.push(`<span class="recipe-cost-pill ${state.bag.wildTruffles < reqWild ? 'missing' : ''}">🌰 野生松露 ${state.bag.wildTruffles}/${reqWild}</span>`);
    if (reqGold > 0) costBadges.push(`<span class="recipe-cost-pill ${goldCount < reqGold ? 'missing' : ''}">🍄 黃金松露 ${goldCount}/${reqGold}</span>`);

    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.innerHTML = `
      <div class="recipe-head">
        <div style="font-size:15px;font-weight:900;">${item.icon} ${item.name}</div>
        <div class="recipe-cost-row">${costBadges.join('')}</div>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);line-height:1.45;">${item.desc}</div>
      <button type="button" class="cook-btn" ${!affordable || alreadyGiant ? 'disabled' : ''}>
        ${alreadyGiant ? `${targetPig.name} 已經喝過巨大化藥水囉！`
          : !affordable ? '松露數量不足'
          : item.id === 'mystery_egg' ? '🥚 買下並立刻現場孵化！'
          : `${item.icon} 購買並對 ${targetPig ? targetPig.name : '夥伴'} 使用`}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => buyRaccoonItem(item.id));
    listEl.appendChild(card);
  });
}

function buyRaccoonItem(itemId) {
  const item = RACCOON_SHOP_ITEMS.find(i => i.id === itemId);
  if (!item) return;
  const reqWild = item.cost.wildTruffles || 0;
  const reqGold = item.cost.goldTruffle || 0;
  const goldCount = state.bag.heldItems?.gold_truffle || 0;
  if (state.bag.wildTruffles < reqWild || goldCount < reqGold) {
    showToast('🌰 松露數量不足喔！');
    return;
  }

  const targetPig = findPiggyByUid(selectedRaccoonPigUid) || getLeadPiggy();
  if (item.id === 'giant_potion') {
    if (!targetPig || targetPig.isGiant) return;
    state.bag.wildTruffles -= reqWild;
    if (reqGold > 0) state.bag.heldItems.gold_truffle -= reqGold;
    targetPig.isGiant = true;
    SoundFX.evolve();
    triggerHaptic([35, 25, 60]);
    showToast(`🧪 咕嚕咕嚕！${targetPig.name} 永久巨大化（1.3×體型）了！`);
  } else if (item.id === 'rainbow_dye') {
    if (!targetPig) return;
    state.bag.wildTruffles -= reqWild;
    if (reqGold > 0) state.bag.heldItems.gold_truffle -= reqGold;
    const oldHue = targetPig.rainbowHue || 0;
    let nextHue = 35 + Math.floor(Math.random() * 290);
    if (Math.abs(nextHue - oldHue) < 30) nextHue = ((oldHue + 120) % 320) + 20;
    targetPig.rainbowHue = nextHue;
    SoundFX.catchWin();
    triggerHaptic([25, 30, 45]);
    showToast(`🎨 彩虹染色完成！${targetPig.name} 換上了全新奇幻色調！`);
  } else if (item.id === 'mystery_egg') {
    state.bag.wildTruffles -= reqWild;
    if (reqGold > 0) state.bag.heldItems.gold_truffle -= reqGold;
    const spId = RACCOON_EGG_POOL[Math.floor(Math.random() * RACCOON_EGG_POOL.length)];
    const isShiny = Math.random() < 0.15;
    const lv = 6 + Math.floor(Math.random() * 5);
    const hatched = createPiggyInstance(spId, lv, isShiny);
    hatched.bonusAtk += 2;
    hatched.bonusSpd += 2;
    recalcPiggyStats(hatched, true);
    state.dexSeen.add(hatched.speciesId);
    state.dexCaught.add(hatched.speciesId);
    if (hatched.isShiny) state.dexShiny.add(hatched.speciesId);
    state.stats.catches = (state.stats.catches || 0) + 1;

    let destMsg = '';
    if (state.party.length < MAX_PARTY_SIZE) {
      state.party.push(hatched);
      destMsg = '已加入隨行隊伍';
    } else {
      state.ranchPigs.push(hatched);
      destMsg = '已送往牧場休息';
    }
    SoundFX.evolve();
    triggerHaptic([40, 30, 60]);
    showToast(`🥚 喀啦！孵化出【${hatched.isShiny ? '✨閃光 ' : ''}${hatched.name} Lv.${hatched.level}】（攻速+2）！${destMsg}！`);
  }

  updateExploreHud();
  refreshTitleScreen();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();
  renderRaccoonModal();
}

document.getElementById('btn-close-raccoon').addEventListener('click', () => {
  SoundFX.tap();
  player.raccoonPromptCooldown = 3.5;
  document.getElementById('raccoon-modal').classList.add('hidden');
});

/* -------------------------------------------------------------------------
   9.10 「奇幻生態拍立得相機」與隱藏收集相簿系統 (v4.0)
   ------------------------------------------------------------------------- */
let cameraMode = false;

function updateCameraUI() {
  const btn = document.getElementById('btn-toggle-camera');
  const vf = document.getElementById('camera-viewfinder');
  const progEl = document.getElementById('camera-vf-progress');
  if (btn) {
    btn.classList.toggle('active', cameraMode);
    btn.setAttribute('aria-pressed', cameraMode ? 'true' : 'false');
    btn.textContent = cameraMode ? '✕' : '📷';
  }
  if (vf) {
    vf.classList.toggle('hidden', !cameraMode);
  }
  if (progEl) {
    const threeStars = (state.photoAlbum || []).filter(p => p.stars >= 3).length;
    progEl.textContent = `★3 相片 ${threeStars} 張`;
  }
}

function toggleCameraMode(forceState) {
  cameraMode = typeof forceState === 'boolean' ? forceState : !cameraMode;
  updateCameraUI();
  if (cameraMode && state.mode === 'EXPLORE') {
    showToast('📷 相機觀景窗開啟！點擊野生夥伴（做特別動作時拍可得 ★★★）！');
  }
}


function snapWildPhoto(wp) {
  if (!wp || !wp.active) return;
  SoundFX.shutter();
  triggerHaptic([20, 30]);

  const flashEl = document.getElementById('camera-flash-overlay');
  if (flashEl) {
    flashEl.classList.add('active');
    setTimeout(() => flashEl.classList.remove('active'), 220);
  }

  const sp = SPECIES_DB[wp.speciesId] || SPECIES_DB.mushroom;
  state.dexSeen.add(sp.id);

  const act = wp.specialAction || null;
  let stars = 1;
  if (act) stars = 3;
  else if (wp.isShiny || Math.random() < 0.45) stars = 2;

  const actInfo = act ? WILD_SPECIAL_ACTIONS[act] : null;
  const caption = actInfo
    ? `${wp.isShiny ? '✨' : ''}${sp.name} · ${actInfo.icon} ${actInfo.label}`
    : `${wp.isShiny ? '✨' : ''}${sp.name} · 野生散步瞬間`;

  if (!Array.isArray(state.photoAlbum)) state.photoAlbum = [];
  const existing = state.photoAlbum.find(p => p.speciesId === sp.id);
  let rewardText = '';

  if (!existing) {
    state.photoAlbum.push({
      speciesId: sp.id,
      stars,
      isShiny: Boolean(wp.isShiny),
      specialAction: act,
      caption,
      caughtAt: Date.now()
    });
    rewardText = stars >= 3
      ? '✨ 首拍就抓到 ★★★ 珍稀特別動作寫真！已收錄生態相簿！'
      : '📸 首次拍到這個物種！下次等牠做特別動作再拍可升級 ★★★！';
  } else {
    if (stars > existing.stars || (stars === existing.stars && act && !existing.specialAction)) {
      existing.stars = stars;
      existing.specialAction = act || existing.specialAction;
      existing.isShiny = existing.isShiny || Boolean(wp.isShiny);
      existing.caption = caption;
      existing.caughtAt = Date.now();
      rewardText = '🌟 成功刷新了這隻夥伴的最佳拍立得星等紀錄！';
    } else {
      rewardText = '📷 已收錄至生態相簿（目前最高紀錄：' + '★'.repeat(existing.stars) + '）';
    }
  }

  const threeStarCount = state.photoAlbum.filter(p => p.stars >= 3).length;
  const milestoneTier = Math.floor(threeStarCount / 5);
  if (milestoneTier > (state.photoRewardsClaimed || 0)) {
    state.photoRewardsClaimed = milestoneTier;
    state.bag.miracleFruits += 1;
    state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + 1;
    const st = EVO_STONES_DB[stId];
    rewardText += ` 🎁 達成 ${threeStarCount} 張 ★★★ 里程碑！獲得 🌟奇蹟果實×1、🌸閃光香薰×1、${st.icon}${st.name}×1！`;
  }

  updateCameraUI();
  updateExploreHud();
  saveGameState(true);

  const previewPhoto = {
    speciesId: sp.id,
    stars,
    isShiny: Boolean(wp.isShiny),
    specialAction: act,
    caption
  };
  openPhotoResultModal(previewPhoto, rewardText);
}

function openPhotoResultModal(photo, rewardText) {
  const modal = document.getElementById('photo-result-modal');
  if (!modal) return;
  drawPolaroidFrame(document.getElementById('photo-result-canvas'), photo);
  document.getElementById('photo-result-stars').textContent = '★'.repeat(photo.stars) + '☆'.repeat(3 - photo.stars);
  document.getElementById('photo-result-caption').textContent = photo.caption;
  document.getElementById('photo-result-reward').textContent = rewardText;
  modal.classList.remove('hidden');
}

document.getElementById('btn-toggle-camera').addEventListener('click', () => {
  SoundFX.tap();
  if (typeof closeBagMenu === 'function') closeBagMenu();
  toggleCameraMode();
});
const closeCamVfBtn = document.getElementById('btn-close-camera-vf');
if (closeCamVfBtn) {
  closeCamVfBtn.addEventListener('click', () => {
    SoundFX.tap();
    toggleCameraMode(false);
  });
}

document.getElementById('btn-close-photo-result').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('photo-result-modal').classList.add('hidden');
});
document.getElementById('btn-photo-result-ok').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('photo-result-modal').classList.add('hidden');
});

function openAlbumModal() {
  renderAlbumModal();
  document.getElementById('album-modal').classList.remove('hidden');
}

function renderAlbumModal() {
  const list = state.photoAlbum || [];
  const threeStars = list.filter(p => p.stars >= 3).length;
  const nextGoal = ((state.photoRewardsClaimed || 0) + 1) * 5;
  const summaryEl = document.getElementById('album-summary-label');
  if (summaryEl) {
    summaryEl.textContent = `已收藏 ${list.length}/${TOTAL_SPECIES_COUNT} 種寫真 · ★★★ 共 ${threeStars} 張（下個獎勵目標：${nextGoal} 張）`;
  }

  const mileEl = document.getElementById('album-milestone-card');
  if (mileEl) {
    const pct = Math.min(100, Math.round(((threeStars % 5) / 5) * 100));
    mileEl.innerHTML = `
      <div class="exp-route-card" style="background:linear-gradient(135deg,#FFF9EB,#FFEFD1);">
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:900;">
          <span>📸 生態攝影師進度</span>
          <span class="tabular-nums">${threeStars} / ${nextGoal} 張 ★★★</span>
        </div>
        <div class="exp-progress-track"><div class="exp-progress-fill" style="width:${threeStars >= nextGoal ? 100 : pct}%;"></div></div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);">
          每拍滿 5 張 ★★★ 特別動作寫真，自動贈送【🌟 奇蹟果實 ＋ 🌸 閃光香薰 ＋ 💎 隨機進化石】！
        </div>
      </div>
    `;
  }

  const gridEl = document.getElementById('album-grid');
  if (!gridEl) return;
  gridEl.innerHTML = '';

  if (list.length === 0) {
    gridEl.innerHTML = '<div class="ranch-empty-box" style="grid-column:1/-1;">相簿還是空的！在地圖右側點擊【📷 拍照】，接著點擊野生夥伴即可拍立得喔！</div>';
    return;
  }

  const sorted = [...list].sort((a, b) => (b.stars - a.stars) || ((b.caughtAt || 0) - (a.caughtAt || 0)));
  sorted.forEach(photo => {
    const card = document.createElement('div');
    card.className = 'polaroid-card';
    card.innerHTML = `
      <div class="polaroid-frame">
        <canvas width="150" height="150" style="width:100%;height:100%;"></canvas>
      </div>
      <div style="font-size:13px;color:#E59B1B;letter-spacing:1px;">${'★'.repeat(photo.stars)}${'☆'.repeat(3 - photo.stars)}</div>
      <div style="font-size:11px;font-weight:900;color:var(--ink-main);line-height:1.25;">${photo.caption}</div>
    `;
    drawPolaroidFrame(card.querySelector('canvas'), photo);
    gridEl.appendChild(card);
  });
}

document.getElementById('btn-open-album').addEventListener('click', () => {
  SoundFX.tap();
  openAlbumModal();
});
document.getElementById('btn-close-album').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('album-modal').classList.add('hidden');
});

/* -------------------------------------------------------------------------
   9.11 「DIY 奇幻美容院」（手繪 64×64 專屬裝飾）(v4.5)
   ------------------------------------------------------------------------- */
let selectedSalonPigUid = null;
let salonActiveColor = DIY_SALON_COLORS[0].hex;
let salonEraser = false;
let salonSlot = 'hat';
let salonDrawing = false;
let salonLastPos = null;

function updateSalonPreview() {
  const cvs = document.getElementById('salon-preview-canvas');
  const diyCanvas = document.getElementById('diy-salon-canvas');
  const pig = findPiggyByUid(selectedSalonPigUid);
  if (!cvs || !pig || !diyCanvas) return;
  let dataUrl = null;
  try {
    dataUrl = diyCanvas.toDataURL('image/png');
  } catch (_) {}
  renderPiggyPortrait(cvs, pig.speciesId, 52, pig.isShiny, pig.accessory, {
    ...getPigRenderOpts(pig),
    diyAccessoryDataUrl: dataUrl,
    diyAccessorySlot: salonSlot
  });
}

function loadPigDiyToCanvas(pig) {
  const diyCanvas = document.getElementById('diy-salon-canvas');
  if (!diyCanvas) return;
  const ctx = diyCanvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  if (pig && pig.diyAccessoryDataUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 64, 64);
      ctx.drawImage(img, 0, 0, 64, 64);
      updateSalonPreview();
    };
    img.src = pig.diyAccessoryDataUrl;
  } else {
    updateSalonPreview();
  }
}

function renderDiySalonTab() {
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (!allPigs.some(p => p.uid === selectedSalonPigUid)) {
    selectedSalonPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  const pig = findPiggyByUid(selectedSalonPigUid) || allPigs[0];
  selectedSalonPigUid = pig.uid;
  salonSlot = pig.diyAccessorySlot === 'cheek' ? 'cheek' : 'hat';

  const strip = document.getElementById('salon-pig-strip');
  if (strip) {
    strip.innerHTML = '';
    allPigs.forEach(p => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'kitchen-pig-chip' + (p.uid === pig.uid ? ' selected' : '');
      chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${p.isShiny ? '✨' : ''}${p.name}</span>`;
      renderPiggyPortrait(chip.querySelector('canvas'), p.speciesId, 40, p.isShiny, p.accessory, getPigRenderOpts(p));
      chip.addEventListener('click', () => {
        SoundFX.tap();
        selectedSalonPigUid = p.uid;
        renderDiySalonTab();
      });
      strip.appendChild(chip);
    });
  }

  const label = document.getElementById('salon-target-label');
  if (label) label.textContent = `🎨 為【${pig.name}】手繪專屬裝飾`;

  const palRow = document.getElementById('salon-palette-row');
  if (palRow) {
    palRow.innerHTML = '';
    DIY_SALON_COLORS.forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'salon-swatch' + (!salonEraser && salonActiveColor === c.hex ? ' active' : '');
      btn.style.background = c.hex;
      btn.setAttribute('aria-label', c.label);
      btn.addEventListener('click', () => {
        SoundFX.tap();
        salonEraser = false;
        salonActiveColor = c.hex;
        renderSalonPaletteState();
      });
      palRow.appendChild(btn);
    });
    const erBtn = document.createElement('button');
    erBtn.type = 'button';
    erBtn.className = 'salon-eraser-btn' + (salonEraser ? ' active' : '');
    erBtn.textContent = '🧽 橡皮擦';
    erBtn.addEventListener('click', () => {
      SoundFX.tap();
      salonEraser = true;
      renderSalonPaletteState();
    });
    palRow.appendChild(erBtn);
  }

  document.getElementById('btn-salon-slot-hat').classList.toggle('active', salonSlot === 'hat');
  document.getElementById('btn-salon-slot-cheek').classList.toggle('active', salonSlot === 'cheek');
  loadPigDiyToCanvas(pig);
}

function renderSalonPaletteState() {
  const palRow = document.getElementById('salon-palette-row');
  if (!palRow) return;
  const swatches = palRow.querySelectorAll('.salon-swatch');
  swatches.forEach((el, idx) => {
    const col = DIY_SALON_COLORS[idx]?.hex;
    el.classList.toggle('active', !salonEraser && salonActiveColor === col);
  });
  const er = palRow.querySelector('.salon-eraser-btn');
  if (er) er.classList.toggle('active', salonEraser);
}

(function bindDiySalonControls() {
  const diyCanvas = document.getElementById('diy-salon-canvas');
  if (!diyCanvas) return;
  const ctx = diyCanvas.getContext('2d');

  const getCanvasCoord = (e) => {
    const rect = diyCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(63, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 64));
    const y = Math.max(0, Math.min(63, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 64));
    return { x, y };
  };

  const paintStroke = (from, to) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = salonEraser ? 7 : 4.5;
    if (salonEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = salonActiveColor;
    }
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x + 0.01, to.y + 0.01);
    ctx.stroke();
    ctx.restore();
  };

  diyCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { diyCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    salonDrawing = true;
    const pos = getCanvasCoord(e);
    salonLastPos = pos;
    paintStroke(pos, pos);
    updateSalonPreview();
  });

  diyCanvas.addEventListener('pointermove', (e) => {
    if (!salonDrawing) return;
    e.preventDefault();
    const pos = getCanvasCoord(e);
    paintStroke(salonLastPos || pos, pos);
    salonLastPos = pos;
    updateSalonPreview();
  });

  const endPaint = () => {
    salonDrawing = false;
    salonLastPos = null;
  };
  diyCanvas.addEventListener('pointerup', endPaint);
  diyCanvas.addEventListener('pointercancel', endPaint);

  document.getElementById('btn-salon-slot-hat').addEventListener('click', () => {
    SoundFX.tap();
    salonSlot = 'hat';
    document.getElementById('btn-salon-slot-hat').classList.add('active');
    document.getElementById('btn-salon-slot-cheek').classList.remove('active');
    updateSalonPreview();
  });

  document.getElementById('btn-salon-slot-cheek').addEventListener('click', () => {
    SoundFX.tap();
    salonSlot = 'cheek';
    document.getElementById('btn-salon-slot-hat').classList.remove('active');
    document.getElementById('btn-salon-slot-cheek').classList.add('active');
    updateSalonPreview();
  });

  document.getElementById('btn-salon-clear').addEventListener('click', () => {
    SoundFX.tap();
    ctx.clearRect(0, 0, 64, 64);
    updateSalonPreview();
  });

  document.getElementById('btn-salon-remove').addEventListener('click', () => {
    const pig = findPiggyByUid(selectedSalonPigUid);
    if (!pig) return;
    pig.diyAccessoryDataUrl = null;
    ctx.clearRect(0, 0, 64, 64);
    SoundFX.tap();
    updateSalonPreview();
    syncRanchActors();
    renderRanchLists();
    updateExploreHud();
    saveGameState(true);
    showToast(`🧽 已卸下 ${pig.name} 的手繪塗鴉裝飾！`);
  });

  document.getElementById('btn-salon-save').addEventListener('click', () => {
    const pig = findPiggyByUid(selectedSalonPigUid);
    if (!pig) return;
    const pixels = ctx.getImageData(0, 0, 64, 64).data;
    let hasInk = false;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 12) { hasInk = true; break; }
    }
    if (!hasInk) {
      showToast('畫布上還是空的喔！先用手指畫一頂頭飾或愛心圖騰吧！');
      return;
    }
    pig.diyAccessoryDataUrl = diyCanvas.toDataURL('image/png');
    pig.diyAccessorySlot = salonSlot;
    SoundFX.evolve();
    triggerHaptic([25, 25, 45]);
    syncRanchActors();
    renderRanchLists();
    updateExploreHud();
    refreshTitleScreen();
    saveGameState(true);
    showToast(`🎨 ${pig.name} 戴上了你親手畫的獨一無二【${salonSlot === 'hat' ? '頭頂裝飾' : '臉頰圖騰'}】！`);
  });
})();

/* -------------------------------------------------------------------------
   9.12A Oinklings 森林障礙大賽跑小遊戲 (v4.5)
   ------------------------------------------------------------------------- */
const raceState = {
  active: false,
  finished: false,
  selectedPigUid: null,
  trackLength: 1000,
  cheerCooldown: 0,
  cheerBoost: 0,
  racers: [],
  obstacles: []
};


function openRaceModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (!allPigs.some(p => p.uid === raceState.selectedPigUid)) {
    raceState.selectedPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  raceState.active = false;
  raceState.finished = false;
  renderRaceSetup();
  document.getElementById('race-modal').classList.remove('hidden');
  resizeCanvases();
}

function renderRaceSetup() {
  const allPigs = [...state.party, ...state.ranchPigs];
  const pig = findPiggyByUid(raceState.selectedPigUid) || allPigs[0];
  if (!pig) return;
  raceState.selectedPigUid = pig.uid;

  document.getElementById('race-select-section').classList.remove('hidden');
  document.getElementById('btn-race-start').classList.remove('hidden');
  document.getElementById('btn-race-cheer').classList.add('hidden');

  const strip = document.getElementById('race-pig-strip');
  strip.innerHTML = '';
  allPigs.forEach(p => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (p.uid === pig.uid ? ' selected' : '');
    chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${p.isShiny ? '✨' : ''}${p.name}</span>`;
    renderPiggyPortrait(chip.querySelector('canvas'), p.speciesId, 40, p.isShiny, p.accessory, getPigRenderOpts(p));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      raceState.selectedPigUid = p.uid;
      renderRaceSetup();
    });
    strip.appendChild(chip);
  });

  const trait = TRAITS_DB[pig.trait] || TRAITS_DB.jolly;
  const perks = [
    `速度值 ${pig.spd}`,
    `性格：${trait.icon}${trait.name}${pig.trait === 'timid' ? '(跑速微增)' : pig.trait === 'calm' ? '(穩跳木欄)' : pig.trait === 'glutton' ? '(偶爾偷吃)' : ''}`
  ];
  if (pig.isGiant) perks.push('🧪巨大化(踩扁木欄減速減半)');
  document.getElementById('race-racer-preview').textContent = `🏃 選手【${pig.name}】· ${perks.join(' · ')}`;
  document.getElementById('race-status-text').textContent = '賽道上有加速草地🌿、泥巴坑🟤與小木欄🪵！第一名獲得【🏆 賽跑黃金獎盃】！';

  // 預先準備待跑陣容以便預覽賽道
  initRaceRunners(pig);
}

function initRaceRunners(playerPig) {
  const npcPool = [...RACE_NPC_POOL];
  for (let i = npcPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [npcPool[i], npcPool[j]] = [npcPool[j], npcPool[i]];
  }
  const chosenNpcs = npcPool.slice(0, 3);

  raceState.obstacles = [
    { type: 'boost', x: 165 },
    { type: 'hurdle', x: 290 },
    { type: 'mud', x: 420 },
    { type: 'boost', x: 540 },
    { type: 'hurdle', x: 675 },
    { type: 'mud', x: 795 },
    { type: 'boost', x: 900 }
  ];

  const makeRunner = (info, lane, isPlayer) => ({
    lane,
    isPlayer,
    speciesId: info.speciesId,
    name: info.name,
    spd: info.spd,
    trait: info.trait,
    isGiant: Boolean(info.isGiant),
    renderOpts: info.renderOpts || {},
    x: 24,
    jumpTimer: 0,
    mudTimer: 0,
    boostTimer: 0,
    finishedAt: null
  });

  raceState.racers = [
    makeRunner({
      speciesId: playerPig.speciesId,
      name: playerPig.name,
      spd: playerPig.spd,
      trait: playerPig.trait,
      isGiant: playerPig.isGiant,
      renderOpts: getPigRenderOpts(playerPig)
    }, 0, true),
    ...chosenNpcs.map((n, idx) => makeRunner({
      speciesId: n.speciesId,
      name: n.name,
      spd: Math.max(playerPig.spd - 2, n.baseSpd + Math.floor(playerPig.level * 0.45)),
      trait: n.trait,
      isGiant: false,
      renderOpts: {}
    }, idx + 1, false))
  ];
}

function startRaceGame() {
  const pig = findPiggyByUid(raceState.selectedPigUid) || getLeadPiggy();
  if (!pig) return;
  initRaceRunners(pig);
  raceState.active = true;
  raceState.finished = false;
  raceState.cheerCooldown = 0;
  raceState.cheerBoost = 0;
  raceState.startTime = performance.now();

  document.getElementById('race-select-section').classList.add('hidden');
  document.getElementById('btn-race-start').classList.add('hidden');
  document.getElementById('btn-race-cheer').classList.remove('hidden');
  document.getElementById('btn-race-cheer').disabled = false;
  document.getElementById('race-status-text').textContent = '🏁 預備——跑！快點下方【📣 加油打氣】幫愛寵衝刺！';
  SoundFX.catchWin();
}


function updateRacePhysics(dt, time) {
  if (raceState.active && !raceState.finished) {
    if (raceState.cheerCooldown > 0) raceState.cheerCooldown = Math.max(0, raceState.cheerCooldown - dt);
    if (raceState.cheerBoost > 0) raceState.cheerBoost = Math.max(0, raceState.cheerBoost - dt);

    const cheerBtn = document.getElementById('btn-race-cheer');
    const cheerFill = document.getElementById('race-cheer-fill');
    if (cheerFill) {
      const readyPct = raceState.cheerCooldown <= 0 ? 100 : Math.max(0, (1 - raceState.cheerCooldown / 3.8) * 100);
      cheerFill.style.width = `${readyPct.toFixed(0)}%`;
    }
    if (cheerBtn) cheerBtn.disabled = raceState.cheerCooldown > 0;

    let finishedCount = 0;
    raceState.racers.forEach(r => {
      if (r.finishedAt !== null) { finishedCount++; return; }
      const prevX = r.x;
      if (r.mudTimer > 0) r.mudTimer = Math.max(0, r.mudTimer - dt);
      if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);
      if (r.jumpTimer > 0) r.jumpTimer = Math.max(0, r.jumpTimer - dt);

      let speedPx = 68 + Math.min(48, r.spd * 2.1);
      if (r.trait === 'timid' || r.trait === 'jolly') speedPx *= 1.05;
      if (r.trait === 'glutton' && Math.sin(time * 2.3 + r.lane) > 0.94) speedPx *= 0.84;
      if (r.isPlayer && raceState.cheerBoost > 0) speedPx *= 1.52;
      if (r.boostTimer > 0) speedPx *= 1.42;
      if (r.mudTimer > 0) speedPx *= 0.56;

      r.x += speedPx * dt;

      raceState.obstacles.forEach(obs => {
        if (prevX < obs.x && r.x >= obs.x) {
          if (obs.type === 'boost') {
            r.boostTimer = 0.95;
          } else if (obs.type === 'mud') {
            r.mudTimer = 0.9;
          } else if (obs.type === 'hurdle') {
            const clearChance = r.trait === 'calm' ? 0.72 : 0.45;
            if (Math.random() < clearChance) {
              r.jumpTimer = 0.42;
            } else {
              r.mudTimer = r.isGiant ? 0.32 : 0.72;
              r.jumpTimer = 0.35;
            }
          }
        }
      });

      if (r.x >= raceState.trackLength) {
        r.x = raceState.trackLength;
        r.finishedAt = performance.now();
        finishedCount++;
      }
    });

    const sorted = [...raceState.racers].sort((a, b) => {
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.x - a.x;
    });
    const myRank = sorted.findIndex(r => r.isPlayer) + 1;
    const statusEl = document.getElementById('race-status-text');
    if (statusEl) {
      statusEl.textContent = `🏃 目前暫居第 ${myRank} 名 · 距離終點 ${Math.max(0, Math.round((raceState.trackLength - raceState.racers[0].x) / 10))}m`;
    }

    if (raceState.racers[0].finishedAt !== null || finishedCount === raceState.racers.length) {
      finishRace(sorted);
    }
  }
}

function updateAndDrawRace(dt, time) {
  if (!raceCanvas || !raceCtx) return;
  updateRacePhysics(dt, time);
  drawRaceScene(time);
}

function finishRace(sortedRanking) {
  raceState.active = false;
  raceState.finished = true;
  document.getElementById('btn-race-cheer').classList.add('hidden');
  document.getElementById('btn-race-start').classList.remove('hidden');
  document.getElementById('btn-race-start').textContent = '🏁 再跑一場！';
  document.getElementById('race-select-section').classList.remove('hidden');

  const rank = sortedRanking.findIndex(r => r.isPlayer) + 1;
  const pig = findPiggyByUid(raceState.selectedPigUid) || getLeadPiggy();
  if (rank === 1) {
    SoundFX.evolve();
    triggerHaptic([35, 25, 65]);
    state.stats.racesWon = (state.stats.racesWon || 0) + 1;
    let prizeMsg = '🏆 奪得森林障礙賽跑第 1 名！';
    if (pig) {
      const res = awardPiggyXp(pig, 80, true);
      prizeMsg += ` ${pig.name} 獲得 +80 EXP${res.evolvedToName ? ` 並進化成【${res.evolvedToName}】` : ''}！`;
    }
    if (!state.ranchFurnitureOwned.includes('golden_trophy')) {
      state.ranchFurnitureOwned.push('golden_trophy');
      if (!state.ranchFurniturePlaced.includes('golden_trophy')) {
        state.ranchFurniturePlaced.push('golden_trophy');
      }
      prizeMsg += ' 解鎖牧場專屬擺設【🏆 賽跑黃金獎盃】！';
    } else {
      state.bag.wildTruffles += 2;
      prizeMsg += ' 額外贏得 🌰 野生松露×2！';
    }
    document.getElementById('race-status-text').textContent = prizeMsg;
    showToast(prizeMsg);
  } else {
    SoundFX.tap();
    if (pig) awardPiggyXp(pig, 25, true);
    document.getElementById('race-status-text').textContent = `🏃 獲得第 ${rank} 名！（安慰獎 +25 EXP）調整夥伴再挑戰一次吧！`;
  }
  updateExploreHud();
  syncRanchActors();
  renderRanchLists();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();
  processPendingSkillLearns();
}

document.getElementById('btn-open-race').addEventListener('click', () => {
  SoundFX.tap();
  openRaceModal();
});
document.getElementById('btn-close-race').addEventListener('click', () => {
  SoundFX.tap();
  raceState.active = false;
  document.getElementById('race-modal').classList.add('hidden');
});
document.getElementById('btn-race-start').addEventListener('click', startRaceGame);
document.getElementById('btn-race-cheer').addEventListener('click', () => {
  if (!raceState.active || raceState.finished || raceState.cheerCooldown > 0) return;
  raceState.cheerCooldown = 3.8;
  raceState.cheerBoost = 1.25;
  SoundFX.cheer();
  triggerHaptic(30);
});


const fishBtnEl = document.getElementById('btn-fish');

const fishingState = {
  waterType: 'lake', // 'lake' | 'snow'
  phase: 'idle',     // 'idle' | 'waiting' | 'bite' | 'result'
  timer: 0,
  bobberSink: 0,
  lastCatch: null,
  ripples: []
};

function isPlayerNearWater() {
  if (state.mode !== 'EXPLORE') return null;
  const tx = Math.floor(player.x / TILE_SIZE);
  const ty = Math.floor(player.y / TILE_SIZE);
  if (state.currentMap === 'starlight_lake') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (STARLIGHT_LAKE_MAP[ty + dy]?.[tx + dx] === 31) return 'lake';
      }
    }
  } else if (state.currentMap === 'aurora_snowfield') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (AURORA_SNOWFIELD_MAP[ty + dy]?.[tx + dx] === 52) return 'snow';
      }
    }
  }
  return null;
}

function updateFishingButtonVisibility() {
  if (!fishBtnEl) return;
  const near = isPlayerNearWater();
  const hide = !near || deskMode || anyExploreModalOpen() || cameraMode;
  fishBtnEl.classList.toggle('hidden', hide);
}

function rollCaughtFish(waterType) {
  const pool = FISH_ORDER
    .map(id => FISH_DB[id])
    .filter(f => f && (f.water === 'both' || f.water === waterType));
  const totalW = pool.reduce((s, f) => s + f.weight, 0);
  let r = Math.random() * totalW;
  for (const f of pool) {
    r -= f.weight;
    if (r <= 0) return f;
  }
  return pool[0];
}

function openFishingModal() {
  const near = isPlayerNearWater();
  if (!near) return;
  player.path = [];
  player.targetPin = null;
  fishingState.waterType = near;
  fishingState.phase = 'idle';
  fishingState.timer = 0;
  fishingState.bobberSink = 0;
  fishingState.lastCatch = null;
  fishingState.ripples = [];

  document.getElementById('fishing-modal-title').textContent = near === 'snow' ? '💎 極光冰湖尋寶' : '💎 星光湖畔尋寶';
  document.getElementById('fishing-status-text').textContent = '點擊下方【拋線尋寶】或水波畫面尋找湖底奇幻寶物吧！';
  document.getElementById('btn-fishing-action').textContent = '💎 拋線尋寶！';
  document.getElementById('fish-dex-mini-count').textContent = state.fishDex.size;
  document.getElementById('fishing-modal').classList.remove('hidden');
  resizeCanvases();
}

function handleFishingAction() {
  if (fishingState.phase === 'idle' || fishingState.phase === 'result') {
    fishingState.phase = 'waiting';
    fishingState.timer = 1.5 + Math.random() * 2.0;
    fishingState.bobberSink = 0;
    fishingState.lastCatch = null;
    fishingState.ripples.push({ r: 6, alpha: 1 });
    SoundFX.splash();
    document.getElementById('fishing-status-text').textContent = '⏳ 浮標飄在水面上晃動……感應湖底寶物波動中！';
    document.getElementById('btn-fishing-action').textContent = '⏳ 感應水結晶波動中……';
  } else if (fishingState.phase === 'waiting') {
    // 太早拉起
    fishingState.phase = 'idle';
    SoundFX.tap();
    document.getElementById('fishing-status-text').textContent = '💨 太早拉起了！水底還沒傳來寶物感應，再試一次吧～';
    document.getElementById('btn-fishing-action').textContent = '💎 重新拋線尋寶！';
  } else if (fishingState.phase === 'bite') {
    // 成功撈起湖底寶物！
    const item = rollCaughtFish(fishingState.waterType);
    fishingState.phase = 'result';
    fishingState.lastCatch = item;
    fishingState.ripples.push({ r: 10, alpha: 1 });

    const isNew = !state.fishDex.has(item.id);
    state.fishDex.add(item.id);
    state.fishBag[item.id] = (state.fishBag[item.id] || 0) + 1;
    state.stats.fishCaught = (state.stats.fishCaught || 0) + 1;

    let extraBonus = '';
    if (item.id === 'ancient_chest') {
      state.bag.wildTruffles += 2;
      state.bag.truffles += 2;
      if (Math.random() < 0.45) {
        state.bag.miracleFruits += 1;
        extraBonus = '（打開寶箱獲得 🌰×2 🍙×2 🌟×1！）';
      } else {
        extraBonus = '（打開寶箱獲得 🌰×2 🍙×2！）';
      }
    }

    SoundFX.catchWin();
    triggerHaptic([35, 25, 55]);
    document.getElementById('fish-dex-mini-count').textContent = state.fishDex.size;
    document.getElementById('fishing-status-text').innerHTML =
      `🎉 撈起了 ${isNew ? '<span style="color:#E56343;">【新圖鑑！】</span>' : ''}<strong>${item.icon} ${item.name}</strong>（${item.rarity}）${extraBonus}`;
    document.getElementById('btn-fishing-action').textContent = '💎 再撈一次！';
    updateExploreHud();
    saveGameState(true);

    if (state.quests?.xiaoyou === 1 && (item.id === 'glow_pearl' || item.id === 'star_bottle')) {
      showToast(`🎀 撈起了小悠尋找的【${item.name}】！快回新手村櫻花樹下回報吧！`);
    }

    if (state.fishDex.size >= 10 && !state.whalePigUnlocked) {
      state.whalePigUnlocked = true;
      grantSpecialCreature('whalepig', 15, '🔮 湖底寶物圖鑑集滿 10 種！傳說【#051 深海珍珠鯨豬】被珍珠光輝吸引成為夥伴！');
    }
  }
}


function updateFishingLogic(dt) {
  if (fishingState.phase === 'waiting') {
    fishingState.timer -= dt;
    if (fishingState.timer <= 0) {
      fishingState.phase = 'bite';
      fishingState.timer = 1.85; // 給手機玩家充足反應視窗
      fishingState.ripples.push({ r: 8, alpha: 1 });
      SoundFX.bite();
      triggerHaptic([45, 30, 65]);
      document.getElementById('fishing-status-text').innerHTML = '<span style="color:#D9381E;font-size:15px;">❗ 感應到閃亮寶物！快點擊拉起！！</span>';
      document.getElementById('btn-fishing-action').textContent = '❗ 立刻拉起！！';
    }
  } else if (fishingState.phase === 'bite') {
    fishingState.timer -= dt;
    if (fishingState.timer <= 0) {
      fishingState.phase = 'idle';
      SoundFX.rhythmMiss();
      document.getElementById('fishing-status-text').textContent = '💦 哎呀！水流把寶物沖滑走了……再拋一次線吧！';
      document.getElementById('btn-fishing-action').textContent = '💎 再試一次！';
    }
  }

  for (let i = fishingState.ripples.length - 1; i >= 0; i--) {
    const rp = fishingState.ripples[i];
    rp.r += 38 * dt;
    rp.alpha -= 0.75 * dt;
    if (rp.alpha <= 0) fishingState.ripples.splice(i, 1);
  }
  if (fishingState.phase === 'waiting' && Math.random() < dt * 1.8) {
    fishingState.ripples.push({ r: 5, alpha: 0.7 });
  }
}

function updateAndDrawFishing(dt, time) {
  if (!fishingCanvas || !fishingCtx) return;
  updateFishingLogic(dt);
  drawFishingScene(time);
}

function openFishDexModal() {
  document.getElementById('fish-dex-count').textContent = state.fishDex.size;
  const mEl = document.getElementById('fish-dex-milestone-text');
  if (mEl) {
    mEl.textContent = state.whalePigUnlocked
      ? '🎉 已集滿 10 種喚醒隱藏星海神獸 #051【深海珍珠鯨豬】！'
      : `純收藏與飾品材料（非食物）· 集滿 10 種將喚醒 #051【深海珍珠鯨豬】（目前 ${state.fishDex.size}/10）`;
  }
  const grid = document.getElementById('fish-dex-grid');
  grid.innerHTML = '';
  FISH_ORDER.forEach(fid => {
    const f = FISH_DB[fid];
    const caught = state.fishDex.has(fid);
    const bagCnt = state.fishBag?.[fid] || 0;
    const waterLabel = f.water === 'lake' ? '🌙 星光湖畔' : f.water === 'snow' ? '❄️ 雪原冰湖' : '💎 雙水域共通';
    const card = document.createElement('div');
    card.className = 'fish-dex-card' + (caught ? ' caught' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
        <span style="font-size:22px;">${caught ? f.icon : '❓'}</span>
        <span style="font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:99px;background:rgba(59,46,42,0.08);">${f.rarity}</span>
      </div>
      <div style="font-size:13.5px;font-weight:900;">${caught ? f.name : '未發現寶物'}</div>
      <div style="font-size:10.5px;font-weight:800;color:#236B8E;">${waterLabel}${bagCnt > 0 ? ` · 飾品收藏×${bagCnt}` : ''}</div>
      <div style="font-size:11px;font-weight:600;color:var(--ink-muted);line-height:1.38;">${caught ? f.lore : '前往對應水域尋寶即可收錄圖鑑！'}</div>
    `;
    grid.appendChild(card);
  });
  document.getElementById('fish-dex-modal').classList.remove('hidden');
}


const rhythmGame = {
  active: false,
  recipeId: null,
  elapsed: 0,
  duration: 15.0,
  notes: [],
  nextBeatIdx: 0,
  beatInterval: 0.52, // 輕快 8-bit ~115 BPM
  combo: 0,
  maxCombo: 0,
  hits: 0,
  perfects: 0,
  totalNotes: 0,
  popTexts: [],
  lastBeatPlayed: -1
};

function startCookingRhythm(recipeId) {
  const rec = RECIPES_DB.find(r => r.id === recipeId);
  if (!rec) return;
  for (const [k, req] of Object.entries(rec.cost)) {
    const have = state.bag[k] || 0;
    if (have < req) {
      showToast('食材數量不足喔！');
      return;
    }
  }

  rhythmGame.active = true;
  rhythmGame.recipeId = recipeId;
  rhythmGame.elapsed = 0;
  rhythmGame.duration = 15.0;
  rhythmGame.notes = [];
  rhythmGame.nextBeatIdx = 0;
  rhythmGame.combo = 0;
  rhythmGame.maxCombo = 0;
  rhythmGame.hits = 0;
  rhythmGame.perfects = 0;
  rhythmGame.popTexts = [];
  rhythmGame.lastBeatPlayed = -1;

  // 預先生成 15 秒內節拍音符（1.2s 起每 0.52s 一拍，共約 25 拍）
  const leadIn = 1.15;
  let t = 1.25;
  while (t <= 14.35) {
    rhythmGame.notes.push({ hitTime: t, spawnTime: t - leadIn, judged: false });
    t += rhythmGame.beatInterval;
  }
  rhythmGame.totalNotes = rhythmGame.notes.length;

  document.getElementById('rhythm-recipe-title').textContent = `${rec.icon} ${rec.name} · 節奏烘焙`;
  document.getElementById('rhythm-feedback-text').textContent = '跟著 8-bit 音樂節拍，圈縮到鍋鏟中央時點擊！';
  document.getElementById('cooking-rhythm-modal').classList.remove('hidden');
  resizeCanvases();
}

function playRhythmMetronomeBeat(beatIdx) {
  if (SoundFX.isMuted()) return;
  const c = SoundFX.getContext();
  if (!c) return;
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];
  const freq = melody[beatIdx % melody.length];
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

function handleRhythmTap() {
  if (!rhythmGame.active) return;
  let best = null;
  let bestAbs = 999;
  for (const n of rhythmGame.notes) {
    if (n.judged) continue;
    const diff = Math.abs(rhythmGame.elapsed - n.hitTime);
    if (diff < bestAbs) {
      bestAbs = diff;
      best = n;
    }
  }

  if (best && bestAbs <= 0.27) {
    best.judged = true;
    const isPerfect = bestAbs <= 0.135;
    rhythmGame.hits += 1;
    if (isPerfect) rhythmGame.perfects += 1;
    rhythmGame.combo += 1;
    rhythmGame.maxCombo = Math.max(rhythmGame.maxCombo, rhythmGame.combo);
    SoundFX.rhythmHit(isPerfect);
    triggerHaptic(isPerfect ? 18 : 10);
    rhythmGame.popTexts.push({
      text: isPerfect ? 'PERFECT!! ✨' : 'GOOD! 🍰',
      color: isPerfect ? '#E56343' : '#2D7A47',
      life: 0.7
    });
    document.getElementById('rhythm-feedback-text').textContent =
      isPerfect ? `✨ 完美烘焙！連續 ${rhythmGame.combo} Combo！` : `👍 節奏不錯！繼續保持連擊！`;
  } else {
    rhythmGame.combo = 0;
    SoundFX.rhythmMiss();
    rhythmGame.popTexts.push({ text: '空拍💦', color: '#8C7A72', life: 0.55 });
  }
}

function finishCookingRhythm(cancelled = false) {
  const recId = rhythmGame.recipeId;
  rhythmGame.active = false;
  document.getElementById('cooking-rhythm-modal').classList.add('hidden');
  if (cancelled || !recId) return;

  const accuracy = rhythmGame.totalNotes > 0
    ? (rhythmGame.perfects * 1.0 + (rhythmGame.hits - rhythmGame.perfects) * 0.72) / rhythmGame.totalNotes
    : 0;
  const starRating = accuracy >= 0.70 || rhythmGame.maxCombo >= 15 ? 3 : accuracy >= 0.38 ? 2 : 1;
  cookRecipe(recId, starRating);
}


function updateRhythmLogic(dt) {
  rhythmGame.elapsed += dt;
  const curBeat = Math.floor(rhythmGame.elapsed / rhythmGame.beatInterval);
  if (curBeat > rhythmGame.lastBeatPlayed && rhythmGame.elapsed < rhythmGame.duration) {
    rhythmGame.lastBeatPlayed = curBeat;
    playRhythmMetronomeBeat(curBeat);
  }

  for (const n of rhythmGame.notes) {
    if (!n.judged && rhythmGame.elapsed - n.hitTime > 0.27) {
      n.judged = true;
      rhythmGame.combo = 0;
    }
  }
  for (let i = rhythmGame.popTexts.length - 1; i >= 0; i--) {
    rhythmGame.popTexts[i].life -= dt;
    if (rhythmGame.popTexts[i].life <= 0) rhythmGame.popTexts.splice(i, 1);
  }

  const remain = Math.max(0, rhythmGame.duration - rhythmGame.elapsed);
  const accNow = rhythmGame.totalNotes > 0 ? (rhythmGame.hits / Math.max(1, rhythmGame.notes.filter(n => n.judged).length)) : 0;
  const curStars = rhythmGame.maxCombo >= 15 || (rhythmGame.hits >= 10 && accNow >= 0.70) ? '★★★' : rhythmGame.hits >= 5 ? '★★☆' : '★☆☆';
  document.getElementById('rhythm-timer-label').textContent = `⏳ ${remain.toFixed(1)}s`;
  document.getElementById('rhythm-combo-label').textContent = `🔥 ${rhythmGame.combo} Combo`;
  document.getElementById('rhythm-star-label').textContent = curStars;
}

function updateAndDrawRhythm(dt, time) {
  if (!rhythmCanvas || !rhythmCtx || !rhythmGame.active) return;
  updateRhythmLogic(dt);
  drawRhythmScene(time);
  if (rhythmGame.elapsed >= rhythmGame.duration) {
    finishCookingRhythm(false);
  }
}

/* -------------------------------------------------------------------------
   9.16 v5.5 / v5.5.1「奇幻夢境迷宮」(6×6 Roguelike 無限隨機探索)
   ------------------------------------------------------------------------- */
const DREAM_GRID_DIM = 6;
const dreamMazeState = {
  floor: 1,
  cells: [],
  playerIdx: 30,
  visited: new Set([30]),
  blessings: [],
  victory: false,
  log: '點擊發亮金框的相鄰格子探索夢境！第 3 層終點藏有夢魘守衛與珍稀進化石！'
};

function generateDreamFloor(floorNum) {
  const total = DREAM_GRID_DIM * DREAM_GRID_DIM;
  const startIdx = 5 * DREAM_GRID_DIM + 0;
  const exitIdx = 0 * DREAM_GRID_DIM + 5;

  // 保證至少有一條從 (5,0) 到 (0,5) 的可通行路徑，絕不卡關
  const steps = ['U','U','U','U','U','R','R','R','R','R'];
  for (let i = steps.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [steps[i], steps[j]] = [steps[j], steps[i]];
  }
  const safePath = new Set([startIdx]);
  let cr = 5, cc = 0;
  steps.forEach(dir => {
    if (dir === 'U') cr -= 1;
    else cc += 1;
    safePath.add(cr * DREAM_GRID_DIM + cc);
  });

  const cells = Array.from({ length: total }, (_, idx) => ({
    idx,
    type: 'floor',
    cleared: false
  }));
  cells[startIdx].type = 'start';
  cells[startIdx].cleared = true;
  cells[exitIdx].type = floorNum >= 3 ? 'boss' : 'portal';

  const offPath = [];
  const otherOpen = [];
  for (let i = 0; i < total; i++) {
    if (i === startIdx || i === exitIdx) continue;
    if (!safePath.has(i)) offPath.push(i);
    otherOpen.push(i);
  }
  for (let i = offPath.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [offPath[i], offPath[j]] = [offPath[j], offPath[i]];
  }
  const wallSet = new Set(offPath.slice(0, Math.min(5, offPath.length)));
  wallSet.forEach(wIdx => { cells[wIdx].type = 'wall'; });

  const candidates = otherOpen.filter(i => !wallSet.has(i));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  let cursor = 0;
  for (let k = 0; k < 2 && cursor < candidates.length; k++, cursor++) {
    cells[candidates[cursor]].type = 'chest';
  }
  for (let k = 0; k < 3 && cursor < candidates.length; k++, cursor++) {
    cells[candidates[cursor]].type = 'monster';
  }
  if (cursor < candidates.length) {
    cells[candidates[cursor]].type = 'spring';
  }

  dreamMazeState.floor = floorNum;
  dreamMazeState.cells = cells;
  dreamMazeState.playerIdx = startIdx;
  dreamMazeState.visited = new Set([startIdx]);
}

function resetDreamMazeRun() {
  dreamMazeState.blessings = [];
  dreamMazeState.victory = false;
  dreamMazeState.log = '💤 帶著領隊進入第 1 層夢境！點擊金框相鄰格前進探索吧！';
  generateDreamFloor(1);
}

function openDreamMazeModal() {
  const lead = getLeadPiggy();
  if (!lead || lead.hp <= 0) {
    showToast('領隊體力不足！先回泉水或使用蜂蜜蘋果回復再進入夢境吧～');
    return;
  }
  if (!dreamMazeState.cells.length || dreamMazeState.victory) {
    resetDreamMazeRun();
  }
  document.getElementById('dream-maze-modal').classList.remove('hidden');
  renderDreamMazeModal();
}

function renderDreamMazeModal() {
  const lead = getLeadPiggy();
  document.getElementById('dream-maze-floor-label').textContent = dreamMazeState.victory
    ? '🏆 夢境第 3 / 3 層・全通關！'
    : `🌙 第 ${dreamMazeState.floor} / 3 層`;
  if (lead) {
    document.getElementById('dream-maze-lead-label').textContent = `${lead.name} HP ${lead.hp}/${lead.maxHp}`;
    const pct = Math.max(0, Math.round((lead.hp / Math.max(1, lead.maxHp)) * 100));
    const bar = document.getElementById('dream-maze-hp-bar');
    bar.style.width = pct + '%';
    bar.style.background = pct > 50 ? '#72EFDD' : pct > 25 ? '#FFD166' : '#FF758F';
  }

  const blessBar = document.getElementById('dream-blessing-bar');
  if (dreamMazeState.blessings.length === 0) {
    blessBar.innerHTML = '<span class="dream-blessing-pill">✨ 尚未獲得夢境祝福</span>';
  } else {
    blessBar.innerHTML = dreamMazeState.blessings.map(bid => {
      const b = DREAM_BLESSINGS_DB[bid];
      return b ? `<span class="dream-blessing-pill" title="${b.desc}">${b.icon} ${b.name}</span>` : '';
    }).join('');
  }

  const gridEl = document.getElementById('dream-maze-grid');
  gridEl.innerHTML = '';
  const pr = Math.floor(dreamMazeState.playerIdx / DREAM_GRID_DIM);
  const pc = dreamMazeState.playerIdx % DREAM_GRID_DIM;

  dreamMazeState.cells.forEach((cell, idx) => {
    const r = Math.floor(idx / DREAM_GRID_DIM);
    const c = idx % DREAM_GRID_DIM;
    const isCurrent = idx === dreamMazeState.playerIdx;
    const isAdj = !dreamMazeState.victory && (Math.abs(r - pr) + Math.abs(c - pc) === 1) && cell.type !== 'wall';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dream-cell' +
      (cell.type === 'wall' ? ' wall' : '') +
      (dreamMazeState.visited.has(idx) ? ' visited' : '') +
      (isAdj ? ' adjacent' : '') +
      (isCurrent ? ' current' : '');
    btn.disabled = !isAdj;

    let icon = '·';
    if (isCurrent) icon = '🐾';
    else if (cell.type === 'wall') icon = '☁️';
    else if (cell.type === 'chest') icon = cell.cleared ? '✓' : '🎁';
    else if (cell.type === 'monster') icon = cell.cleared ? '✓' : '👾';
    else if (cell.type === 'spring') icon = cell.cleared ? '✓' : '💧';
    else if (cell.type === 'portal') icon = '🌀';
    else if (cell.type === 'boss') icon = cell.cleared ? '🏆' : '👑';
    btn.textContent = icon;

    if (isAdj) {
      btn.addEventListener('click', () => handleDreamCellTap(idx));
    }
    gridEl.appendChild(btn);
  });

  document.getElementById('dream-maze-log').textContent = dreamMazeState.log;
}

function startDreamMazeBattle(cellIdx, isBoss) {
  const lead = getLeadPiggy();
  const baseLv = lead ? Math.max(8, lead.level + dreamMazeState.floor - 1) : 12;
  const spId = isBoss
    ? NIGHTMARE_GUARDIAN_CONFIG.speciesId
    : DREAM_MAZE_MONSTERS[Math.floor(Math.random() * DREAM_MAZE_MONSTERS.length)];
  const enemyLv = isBoss ? Math.max(NIGHTMARE_GUARDIAN_CONFIG.minLevel, baseLv + 2) : baseLv;

  document.getElementById('dream-maze-modal').classList.add('hidden');
  state.mode = 'BATTLE';
  battle.isBoss = false;
  battle.altarKey = null;
  battle.isDreamMaze = true;
  battle.isDreamBoss = Boolean(isBoss);
  battle.dreamBlessings = [...dreamMazeState.blessings];
  battle.dreamCellIndex = cellIdx;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = [];
  battle.bossIndex = 0;
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';
  battle.enemy = createPiggyInstance(spId, applyHardModeLevel(enemyLv, isBoss), !isBoss && Math.random() < 0.12);
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();
  state.dexSeen.add(spId);

  SoundFX.oink();
  setTimeout(() => (isBoss ? SoundFX.evolve() : SoundFX.encounter()), battleDelay(150));

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(
      isBoss
        ? `👑 夢境深處的【${NIGHTMARE_GUARDIAN_CONFIG.title}】現身了！攜帶著夢境祝福迎戰吧！`
        : `💤 夢境第 ${dreamMazeState.floor} 層出現了夢境幻獸【${battle.enemy.name}】！單人領隊出戰！`
    );
    flash.classList.remove('active');
  }, battleDelay(200));
}

function handleDreamCellTap(idx) {
  const cell = dreamMazeState.cells[idx];
  if (!cell || cell.type === 'wall' || dreamMazeState.victory) return;
  dreamMazeState.playerIdx = idx;
  dreamMazeState.visited.add(idx);
  SoundFX.tap();

  if (cell.type === 'chest' && !cell.cleared) {
    cell.cleared = true;
    const unowned = DREAM_BLESSING_ORDER.filter(id => !dreamMazeState.blessings.includes(id));
    if (unowned.length > 0) {
      const pick = unowned[Math.floor(Math.random() * unowned.length)];
      dreamMazeState.blessings.push(pick);
      const b = DREAM_BLESSINGS_DB[pick];
      state.bag.truffles += 1;
      dreamMazeState.log = `🎁 打開夢境寶箱！獲得祝福【${b.icon} ${b.name}】（${b.desc}）與 🍙×1！`;
    } else {
      const lead = getLeadPiggy();
      if (lead) lead.hp = Math.min(lead.maxHp, lead.hp + Math.round(lead.maxHp * 0.25));
      state.bag.wildTruffles += 1;
      dreamMazeState.log = '🎁 打開夢境寶箱！回復 25% 體力並獲得 🌰 野生松露×1！';
    }
    SoundFX.catchWin();
    saveGameState(false);
    renderDreamMazeModal();
  } else if (cell.type === 'spring' && !cell.cleared) {
    cell.cleared = true;
    const lead = getLeadPiggy();
    if (lead) {
      const heal = Math.max(8, Math.round(lead.maxHp * 0.5));
      lead.hp = Math.min(lead.maxHp, lead.hp + heal);
      lead.status = null;
      dreamMazeState.log = `💧 在星光夢泉休息了一下！${lead.name} 回復了 ${heal} 點體力！`;
    }
    SoundFX.heal();
    renderDreamMazeModal();
  } else if (cell.type === 'monster' && !cell.cleared) {
    startDreamMazeBattle(idx, false);
  } else if (cell.type === 'portal') {
    const nextFloor = dreamMazeState.floor + 1;
    SoundFX.evolve();
    generateDreamFloor(nextFloor);
    dreamMazeState.log = `🌀 穿越傳送門來到第 ${nextFloor} / 3 層！${nextFloor === 3 ? '前方終點是夢魘守衛！' : '繼續收集夢境祝福吧！'}`;
    renderDreamMazeModal();
  } else if (cell.type === 'boss' && !cell.cleared) {
    startDreamMazeBattle(idx, true);
  } else {
    dreamMazeState.log = '☁️ 腳下是軟綿綿的夢境雲朵，繼續前進吧！';
    renderDreamMazeModal();
  }
}



// 小遊戲 UI 按鈕事件綁定

// v5.0 UI 事件綁定
if (fishBtnEl) {
  fishBtnEl.addEventListener('click', () => {
    SoundFX.tap();
    openFishingModal();
  });
}
const closeFishingBtn = document.getElementById('btn-close-fishing');
if (closeFishingBtn) {
  closeFishingBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('fishing-modal').classList.add('hidden');
  });
}
const fishingActionBtn = document.getElementById('btn-fishing-action');
if (fishingActionBtn) {
  fishingActionBtn.addEventListener('click', () => handleFishingAction());
}
if (fishingCanvas) {
  fishingCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleFishingAction();
  });
}
const openFishDexBtn = document.getElementById('btn-open-fish-dex');
if (openFishDexBtn) {
  openFishDexBtn.addEventListener('click', () => {
    SoundFX.tap();
    openFishDexModal();
  });
}
const closeFishDexBtn = document.getElementById('btn-close-fish-dex');
if (closeFishDexBtn) {
  closeFishDexBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('fish-dex-modal').classList.add('hidden');
  });
}
const rhythmTapBtn = document.getElementById('btn-rhythm-tap');
if (rhythmTapBtn) {
  rhythmTapBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleRhythmTap();
  });
}
if (rhythmCanvas) {
  rhythmCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleRhythmTap();
  });
}
const closeRhythmBtn = document.getElementById('btn-close-rhythm');
if (closeRhythmBtn) {
  closeRhythmBtn.addEventListener('click', () => {
    SoundFX.tap();
    finishCookingRhythm(true);
  });
}

const openDreamMazeBtn = document.getElementById('btn-open-dream-maze');
if (openDreamMazeBtn) {
  openDreamMazeBtn.addEventListener('click', () => {
    SoundFX.tap();
    openDreamMazeModal();
  });
}
const closeDreamMazeBtn = document.getElementById('btn-close-dream-maze');
if (closeDreamMazeBtn) {
  closeDreamMazeBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('dream-maze-modal').classList.add('hidden');
  });
}
const restartDreamMazeBtn = document.getElementById('btn-dream-restart');
if (restartDreamMazeBtn) {
  restartDreamMazeBtn.addEventListener('click', () => {
    SoundFX.tap();
    resetDreamMazeRun();
    renderDreamMazeModal();
  });
}
