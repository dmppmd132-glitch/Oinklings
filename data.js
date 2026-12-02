/* =========================================================================
   Oinklings 遊戲資料庫與地圖定義 (data.js) - v2.9 終極完整版（50 隻圖鑑）
   包含：50 種完整連續奇幻夥伴圖鑑（#001-#050）、14 大種族被動特性、
         8 種戰鬥攜帶道具、4 種元素進化石、76+ 種技能（含冰屬性與寒霜/絕對零度連鎖）、
         性格、飾品料理、七大冒險區域＋冠軍神殿、四大季節神獸祭壇與冠軍聯盟陣容
   ========================================================================= */

const ELEMENT_INFO = {
  grass:    { label: '草',   badgeClass: 'badge-grass',    color: '#4CA66B' },
  fire:     { label: '火',   badgeClass: 'badge-fire',     color: '#E56343' },
  water:    { label: '水',   badgeClass: 'badge-water',    color: '#3B98C6' },
  electric: { label: '電',   badgeClass: 'badge-electric', color: '#D69A15' },
  earth:    { label: '土',   badgeClass: 'badge-earth',    color: '#9C6B3B' },
  psychic:  { label: '超能', badgeClass: 'badge-psychic',  color: '#8E5CC9' },
  ice:      { label: '冰',   badgeClass: 'badge-ice',      color: '#45B8D9' }
};

const TYPE_ADVANTAGE = {
  grass:    ['water', 'earth'],
  water:    ['fire'],
  fire:     ['grass', 'psychic', 'ice'],
  electric: ['water'],
  earth:    ['electric', 'fire'],
  psychic:  ['earth', 'water'],
  ice:      ['grass', 'earth']
};

const STATUS_INFO = {
  wet:       { label: '💧 潮濕', className: 'status-wet',       turns: 3 },
  flammable: { label: '🌿 易燃', className: 'status-flammable', turns: 3 },
  paralyzed: { label: '⚡ 麻痺', className: 'status-paralyzed', turns: 1 },
  poison:    { label: '☠️ 中毒', className: 'status-poison',    turns: 3 },
  slowed:    { label: '🍃 減速', className: 'status-slowed',    turns: 3 },
  sleep:     { label: '💤 沉睡', className: 'status-sleep',     turns: 1 },
  frost:     { label: '❄️ 寒霜', className: 'status-frost',     turns: 3, spdMult: 0.70 },
  frozen:    { label: '🧊 冰封', className: 'status-frozen',    turns: 1 }
};

// v2.0 + v2.2 + v2.7 種族專屬被動特性系統（依據 SPECIES_DB[id].speciesGroup 套用）
const SPECIES_TRAITS_DB = {
  pig: {
    id: 'pig',
    raceName: '豬豬族',
    traitName: '厚脂肪',
    icon: '🐷',
    color: '#FF85A1',
    desc: '受到火系與水系（含冰涼水流）招式傷害減少 15%',
    fireWaterDamageMult: 0.85
  },
  squirrel: {
    id: 'squirrel',
    raceName: '松鼠族',
    traitName: '貪吃頰囊',
    icon: '🐿️',
    color: '#D48A45',
    desc: '使用樹果、蘋果、奇蹟果實或料理與回復技時，回血量額外 +30%',
    healBoostMult: 1.30
  },
  rabbit: {
    id: 'rabbit',
    raceName: '兔子族',
    traitName: '飛毛腿',
    icon: '🐰',
    color: '#73BA65',
    desc: '戰鬥第 1 回合速度大幅提升，幾乎必定搶先出招！',
    firstTurnSpdMult: 1.75
  },
  hedgehog: {
    id: 'hedgehog',
    raceName: '刺蝟族',
    traitName: '尖刺外皮',
    icon: '🦔',
    color: '#8D6E63',
    desc: '受到近距離物理接觸攻擊時，自動反彈 15% 傷害給攻擊者',
    contactReflectRatio: 0.15
  },
  otter: {
    id: 'otter',
    raceName: '水獺族',
    traitName: '貝殼磨刀',
    icon: '🦦',
    color: '#4D9FC7',
    desc: '水系、冰系與近身物理斬擊造成的傷害提升 15%',
    waterContactMult: 1.15
  },
  frog: {
    id: 'frog',
    raceName: '蛙蟾族',
    traitName: '濕滑聲囊',
    icon: '🐸',
    color: '#52B36A',
    desc: '使用附帶異常狀態或電水共鳴的招式時，威力提升 15%',
    statusSkillMult: 1.15
  },
  owl: {
    id: 'owl',
    raceName: '夜梟族',
    traitName: '星辰夜視',
    icon: '🦉',
    color: '#4F67BA',
    desc: '夜晚或地底洞窟內傷害 +15%，且自帶溫和星光擴大洞窟照明半徑',
    nightPowerMult: 1.15,
    glowing: true
  },
  bat: {
    id: 'bat',
    raceName: '翼蝠族',
    traitName: '超音波雷達',
    icon: '🦇',
    color: '#9568C9',
    desc: '電系與音波遠程招式威力 +15%，且提升閃避/暴擊直覺',
    electricRangedMult: 1.15
  },
  mole: {
    id: 'mole',
    raceName: '鼴鼠族',
    traitName: '鑽頭掘進',
    icon: '⛏️',
    color: '#9C6B3B',
    desc: '物理接觸突襲無視目標 20% 防禦力，鑽穿厚實護甲',
    armorPierceRatio: 0.20
  },
  snail: {
    id: 'snail',
    raceName: '晶螺族',
    traitName: '結晶護殼',
    icon: '🐌',
    color: '#34B89B',
    desc: '受到的直接攻擊傷害減少 12%，自帶螢光螺殼照亮幽暗洞窟',
    allDamageMult: 0.88,
    glowing: true
  },
  fox: {
    id: 'fox',
    raceName: '靈狐族',
    traitName: '極光靈覺',
    icon: '🦊',
    color: '#73C7E8',
    desc: '戰鬥暴擊率 +12%，夜晚或雪原極光下招式傷害提升 12%',
    auroraCritBonus: 0.12,
    auroraPowerMult: 1.12,
    glowing: true
  },
  penguin: {
    id: 'penguin',
    raceName: '企鵝族',
    traitName: '滑冰節奏',
    icon: '🐧',
    color: '#4B8EC2',
    desc: '冰系與水系招式威力 +15%，且完全免疫【寒霜】減速影響',
    iceWaterMult: 1.15,
    immuneFrost: true
  },
  bear: {
    id: 'bear',
    raceName: '熊熊族',
    traitName: '冬眠儲能',
    icon: '🐻',
    color: '#A46D42',
    desc: '受到的直接傷害減少 10%，且使用回復招式／蘋果時回血量 +25%',
    allDamageMult: 0.90,
    healBoostMult: 1.25
  },
  mythic: {
    id: 'mythic',
    raceName: '聖獸族',
    traitName: '神佑領域',
    icon: '🌟',
    color: '#E5A93B',
    desc: '神話氣場全招式威力 +12%、所受傷害減少 10%，並散發神聖微光',
    mythicAtkMult: 1.12,
    allDamageMult: 0.90,
    glowing: true
  }
};

// v2.3 戰鬥攜帶道具表（Held Items，共 8 種）
const HELD_ITEMS_DB = {
  gold_truffle: {
    id: 'gold_truffle',
    name: '黃金松露',
    icon: '🍄',
    color: '#E5A93B',
    desc: '每回合結束回復 10% 最大體力（豬豬族攜帶提升至 15%）',
    regenPct: 0.10,
    pigRegenPct: 0.15
  },
  ancient_acorn: {
    id: 'ancient_acorn',
    name: '千年橡果',
    icon: '🌰',
    color: '#A96B33',
    desc: '所有攻擊招式威力 +15%（松鼠族攜帶提升至 +22%）',
    atkMult: 1.15,
    squirrelAtkMult: 1.22
  },
  lucky_carrot: {
    id: 'lucky_carrot',
    name: '幸運胡蘿蔔',
    icon: '🥕',
    color: '#F27D35',
    desc: '大幅提升戰鬥暴擊率 +28%（兔子族攜帶提升至 +38%）',
    critBonus: 0.28,
    rabbitCritBonus: 0.38
  },
  lightning_rod: {
    id: 'lightning_rod',
    name: '避雷針徽章',
    icon: '⚡',
    color: '#E0A81E',
    desc: '完全免疫敵方電系招式造成的傷害',
    immuneElement: 'electric'
  },
  heavy_rock: {
    id: 'heavy_rock',
    name: '厚重岩石',
    icon: '🪨',
    color: '#7E7570',
    desc: '防禦力 +20%，有效減輕受到的攻擊傷害',
    defMult: 1.20
  },
  quick_claw: {
    id: 'quick_claw',
    name: '先制之爪',
    icon: '🐾',
    color: '#D65A68',
    desc: '每回合有 35% 機率觸發「先制奇襲」，無視速度搶先出招！',
    firstChance: 0.35
  },
  shell_bell: {
    id: 'shell_bell',
    name: '貝殼鈴鐺',
    icon: '🐚',
    color: '#4CA2CC',
    desc: '命中敵人造成傷害時，吸取 10% 傷害值回復自身體力',
    lifestealRatio: 0.10
  },
  glow_ore: {
    id: 'glow_ore',
    name: '發光礦石',
    icon: '💎',
    color: '#5CE1E6',
    desc: '水晶洞窟照明視野大幅擴大，且全招式傷害微幅 +5%',
    caveLightBonus: 95,
    atkMult: 1.05
  }
};
const HELD_ITEM_ORDER = [
  'gold_truffle', 'ancient_acorn', 'lucky_carrot', 'lightning_rod',
  'heavy_rock', 'quick_claw', 'shell_bell', 'glow_ore'
];

// v2.6 元素進化石道具表（共 4 種）
const EVO_STONES_DB = {
  light_stone: {
    id: 'light_stone',
    name: '光之石',
    icon: '☀️',
    color: '#F5C442',
    targetSpeciesId: 'lunabun',
    resultSpeciesId: 'jadebun',
    desc: '散發潔白月華與仙氣的光之結晶，可讓【月光疾風兔】進化為【玉兔仙子】！'
  },
  thunder_stone: {
    id: 'thunder_stone',
    name: '雷之石',
    icon: '⚡',
    color: '#E5A918',
    targetSpeciesId: 'acornrel',
    resultSpeciesId: 'glidehog',
    desc: '蘊含音速雷電的金色原石，可讓【橡果松鼠】進化為【飛鼠滑翔俠】！'
  },
  ice_stone: {
    id: 'ice_stone',
    name: '冰之石',
    icon: '❄️',
    color: '#56CFE1',
    targetSpeciesId: 'shellotter',
    resultSpeciesId: 'frostseal',
    desc: '冰涼剔透的極光晶石，可讓【貝殼小獺】進化為【冰晶海豹】！'
  },
  dark_stone: {
    id: 'dark_stone',
    name: '暗之石',
    icon: '🔮',
    color: '#8E5CC9',
    targetSpeciesId: 'mushroom',
    resultSpeciesId: 'magepig',
    desc: '閃爍魔幻紫光的神秘暗晶，可讓【蘑菇豬】進化為【幻夢巫師豬】！'
  }
};
const EVO_STONE_ORDER = ['light_stone', 'thunder_stone', 'ice_stone', 'dark_stone'];

// v3.0 特殊道具【閃光香薰】與每日懸賞任務池（10 種隨機每日任務模板）
const SHINY_INCENSE_INFO = {
  id: 'shinyIncense',
  name: '閃光香薰',
  icon: '🌸',
  durationSec: 600,
  shinyRate: 0.20,
  desc: '點燃後散發奇幻星光花香，10 分鐘（600 秒）內野生遭遇✨異色版夥伴機率大幅提升至 20%！'
};

const DAILY_BOUNTIES_POOL = [
  {
    id: 'bounty_catch_wild',
    title: '野外收服達人',
    desc: '在野外成功收服 2 隻任意奇幻動物',
    eventType: 'catch_wild',
    target: 2,
    reward: { type: 'shinyIncense', qty: 1, icon: '🌸', label: '閃光香薰 ×1' }
  },
  {
    id: 'bounty_trigger_combo',
    title: '屬性連鎖大師',
    desc: '在戰鬥中觸發 3 次屬性連鎖（爆燃／感電／絕對零度）',
    eventType: 'trigger_combo',
    target: 3,
    reward: { type: 'evoStone', id: 'random', qty: 1, icon: '💎', label: '隨機進化石 ×1' }
  },
  {
    id: 'bounty_ranch_dig',
    title: '牧場尋寶獵人',
    desc: '在豬豬牧場進行 1 次 5×5 挖寶探險',
    eventType: 'ranch_dig',
    target: 1,
    reward: { type: 'heldItem', id: 'gold_truffle', qty: 1, icon: '🍄', label: '黃金松露 ×1' }
  },
  {
    id: 'bounty_win_wild',
    title: '野生對戰試煉',
    desc: '贏得 5 場野生奇幻動物戰鬥',
    eventType: 'win_wild',
    target: 5,
    reward: { type: 'shinyIncense', qty: 1, icon: '🌸', label: '閃光香薰 ×1' }
  },
  {
    id: 'bounty_cook_recipe',
    title: '森之料理職人',
    desc: '使用隨身料理鍋烹飪並餵食 1 次料理',
    eventType: 'cook_recipe',
    target: 1,
    reward: { type: 'evoStone', id: 'random', qty: 1, icon: '💎', label: '隨機進化石 ×1' }
  },
  {
    id: 'bounty_pet_partner',
    title: '貼心撫摸時光',
    desc: '透過「互動撫摸」成功提升 1 次夥伴親密度',
    eventType: 'pet_partner',
    target: 1,
    reward: { type: 'miracleFruits', qty: 1, icon: '🌟', label: '奇蹟果實 ×1' }
  },
  {
    id: 'bounty_heal_spring',
    title: '聖泉元氣補給',
    desc: '前往任意治癒泉水或溫泉回復 1 次隊伍體力',
    eventType: 'heal_spring',
    target: 1,
    reward: { type: 'truffles', qty: 3, icon: '🍙', label: '香甜松露 ×3' }
  },
  {
    id: 'bounty_use_apple',
    title: '蘋果點心時間',
    desc: '餵食夥伴使用 2 次蜂蜜蘋果回復體力',
    eventType: 'use_apple',
    target: 2,
    reward: { type: 'heldItem', id: 'gold_truffle', qty: 1, icon: '🍄', label: '黃金松露 ×1' }
  },
  {
    id: 'bounty_super_hit',
    title: '屬性克制高手',
    desc: '在戰鬥中打出 4 次「效果絕佳」攻擊',
    eventType: 'super_hit',
    target: 4,
    reward: { type: 'evoStone', id: 'random', qty: 1, icon: '💎', label: '隨機進化石 ×1' }
  },
  {
    id: 'bounty_win_any',
    title: '勇氣連勝訓練家',
    desc: '在冒險中贏得 3 場任意戰鬥（含道館與神獸）',
    eventType: 'win_any',
    target: 3,
    reward: { type: 'shinyIncense', qty: 1, icon: '🌸', label: '閃光香薰 ×1' }
  }
];

// v3.5 主角換裝造型系統（4 種外觀，解鎖特定成就即可一鍵換穿）
const OUTFIT_ORDER = ['default', 'hunter', 'piggy_hood', 'champion_cape'];
const OUTFITS_DB = {
  default: {
    id: 'default',
    name: '預設農夫帽',
    icon: '👒',
    desc: '蘑菇新手村的經典草帽與綠背心裝扮，輕便好走！',
    unlockHint: '初始預設擁有'
  },
  hunter: {
    id: 'hunter',
    name: '松露獵人帽',
    icon: '🧭',
    desc: '羽飾冒險探險帽與棕色獵人披肩，適合長途跋涉尋寶！',
    unlockHint: '解鎖成就【萬里行腳】（累計走滿 2000 步）'
  },
  piggy_hood: {
    id: 'piggy_hood',
    name: '可愛小豬頭套',
    icon: '🐷',
    desc: '毛茸茸的粉紅豬耳連帽裝，連野生小豬都會想親近你！',
    unlockHint: '解鎖成就【溫柔撫摸師】（撫摸提升 5 次親密度）'
  },
  champion_cape: {
    id: 'champion_cape',
    name: '黃金冠軍披風',
    icon: '👑',
    desc: '閃耀金邊與深紅披風的總冠軍禮裝，氣場十足！',
    unlockHint: '解鎖成就【冠軍聯盟霸主】（打敗冠軍聯盟）'
  }
};

// v5.16 成就牆系統（25 個單機里程碑，完整追蹤捕捉數量、行走步數、戰鬥連鎖次數與冒險進度）
const ACHIEVEMENTS_DB = [
  { id: 'ach_catch_1',      icon: '🎣', title: '初次結緣',     desc: '成功捕捉或獲得第 1 隻奇幻夥伴',           category: 'catch',   metric: 'catches',   target: 1 },
  { id: 'ach_first_catch',  icon: '🐷', title: '冒險啟程',     desc: '收服並登錄第 3 種奇幻夥伴',               category: 'catch',   metric: 'dexCaught', target: 3 },
  { id: 'ach_catch_10',     icon: '🍙', title: '松露收服手',   desc: '累計成功捕捉奇幻夥伴達 10 次',            category: 'catch',   metric: 'catches',   target: 10 },
  { id: 'ach_catch_30',     icon: '🎪', title: '大家族園長',   desc: '累計成功捕捉奇幻夥伴達 30 次',            category: 'catch',   metric: 'catches',   target: 30 },
  { id: 'ach_steps_100',    icon: '🥾', title: '踏出新手村',   desc: '累計在各地圖探索行走 100 步',             category: 'explore', metric: 'steps',     target: 100 },
  { id: 'ach_steps_300',    icon: '👣', title: '散步新手',     desc: '累計在各地圖探索走滿 300 步',             category: 'explore', metric: 'steps',     target: 300 },
  { id: 'ach_steps_2000',   icon: '🧭', title: '萬里行腳',     desc: '累計探索走滿 2000 步',                   category: 'explore', metric: 'steps',     target: 2000, rewardOutfit: 'hunter' },
  { id: 'ach_combos_1',     icon: '✨', title: '初試連鎖',     desc: '在戰鬥中觸發第 1 次屬性連鎖反應',         category: 'battle',  metric: 'combos',    target: 1 },
  { id: 'ach_combos_5',     icon: '💥', title: '鍊金初探',     desc: '觸發 5 次屬性連鎖（爆燃/感電/絕對零度）', category: 'battle',  metric: 'combos',    target: 5 },
  { id: 'ach_combos_30',    icon: '⚡', title: '元素大師',     desc: '累計觸發 30 次屬性連鎖反應',              category: 'battle',  metric: 'combos',    target: 30 },
  { id: 'ach_wins_5',       icon: '⚔️', title: '新銳訓練家',   desc: '在戰鬥中累計贏得 5 場勝利',               category: 'battle',  metric: 'wins',      target: 5 },
  { id: 'ach_wins_25',      icon: '🛡️', title: '百戰老將',     desc: '在戰鬥中累計贏得 25 場勝利',              category: 'battle',  metric: 'wins',      target: 25 },
  { id: 'ach_dig_1',        icon: '⛏️', title: '尋寶試手',     desc: '在豬豬牧場開啟 1 次 5×5 挖寶探險',       category: 'life',    metric: 'digs',      target: 1 },
  { id: 'ach_dig_5',        icon: '💎', title: '松露考古家',   desc: '累計在牧場進行 5 次挖寶探險',             category: 'life',    metric: 'digs',      target: 5 },
  { id: 'ach_cook_3',       icon: '🍳', title: '森林大廚',     desc: '使用隨身料理鍋製作 3 次料理餵食夥伴',     category: 'life',    metric: 'cooks',     target: 3 },
  { id: 'ach_pet_5',        icon: '💕', title: '溫柔撫摸師',   desc: '透過互動撫摸累計提升 5 次親密度愛心',     category: 'life',    metric: 'pets',      target: 5, rewardOutfit: 'piggy_hood' },
  { id: 'ach_affection_max',icon: '💖', title: '心靈相通',     desc: '任一夥伴親密度達到 5 顆心滿級',           category: 'life',    metric: 'maxAffection', target: 5 },
  { id: 'ach_bounty_3',     icon: '📋', title: '村莊好幫手',   desc: '完成並領取 3 次每日懸賞任務獎勵',         category: 'life',    metric: 'bounties',  target: 3 },
  { id: 'ach_shiny',        icon: '🌟', title: '閃耀奇蹟',     desc: '遇見並收服第 1 隻異色閃光夥伴',           category: 'catch',   metric: 'dexShiny',  target: 1 },
  { id: 'ach_furniture_all',icon: '🛋️', title: '溫馨牧場主人', desc: '收集並解鎖 4 種以上牧場主題家具',         category: 'life',    metric: 'furniture', target: 4 },
  { id: 'ach_dex_15',       icon: '📘', title: '圖鑑學者',     desc: '圖鑑已收服種類達到 15 隻',                category: 'catch',   metric: 'dexCaught', target: 15 },
  { id: 'ach_dex_30',       icon: '📗', title: '生態博物學家', desc: '圖鑑已收服種類達到 30 隻',                category: 'catch',   metric: 'dexCaught', target: 30 },
  { id: 'ach_badges_7',     icon: '🏅', title: '七道館制霸',   desc: '集齊七大章節與道館全部 7 枚榮譽徽章',     category: 'battle',  metric: 'badges',    target: 7 },
  { id: 'ach_champion',     icon: '👑', title: '冠軍聯盟霸主', desc: '擊敗四大天王與總冠軍奪得冠軍獎盃',       category: 'battle',  metric: 'champion',  target: 1, rewardOutfit: 'champion_cape' },
  { id: 'ach_dex_50',       icon: '🏆', title: 'Oinklings大圓滿', desc: '圖鑑收服種類達到 50 隻奇幻夥伴！',       category: 'catch',   metric: 'dexCaught', target: 50 }
];

// v3.5 牧場主題家具佈置系統（可用野生松露／黃金松露購買並擺放於牧場草地）
const RANCH_FURNITURE_ORDER = ['trampoline', 'pond', 'campfire', 'truffle_pillow', 'golden_trophy', 'grandma_teapot', 'painter_easel', 'aurora_lantern'];
const RANCH_FURNITURE_DB = {
  trampoline: {
    id: 'trampoline',
    name: '彈性大蹦床',
    icon: '🎪',
    xRatio: 0.25,
    yRatio: 0.66,
    cost: { wildTruffles: 4, goldTruffle: 0 },
    desc: '放置於草地左前方，牧場小動物會跑上去開心地高高彈跳！'
  },
  pond: {
    id: 'pond',
    name: '清涼小水池',
    icon: '💧',
    xRatio: 0.78,
    yRatio: 0.60,
    cost: { wildTruffles: 5, goldTruffle: 0 },
    desc: '澄澈涼爽的石砌小水池，夥伴們會跳進池中泡澡濺起水花！'
  },
  campfire: {
    id: 'campfire',
    name: '溫暖營火堆',
    icon: '🔥',
    xRatio: 0.50,
    yRatio: 0.57,
    cost: { wildTruffles: 6, goldTruffle: 1 },
    desc: '劈啪作響的暖心小營火，夥伴們最愛圍在火光旁搖擺取暖！'
  },
  truffle_pillow: {
    id: 'truffle_pillow',
    name: '超大松露抱枕',
    icon: '🛏️',
    xRatio: 0.64,
    yRatio: 0.80,
    cost: { wildTruffles: 8, goldTruffle: 1 },
    desc: '蓬鬆軟綿的巨大松露造型抱枕，夥伴會趴在上面香甜打盹並冒出愛心！'
  },
  golden_trophy: {
    id: 'golden_trophy',
    name: '賽跑黃金獎盃',
    icon: '🏆',
    xRatio: 0.38,
    yRatio: 0.48,
    trophyOnly: true,
    cost: { wildTruffles: 0, goldTruffle: 0 },
    desc: '在「森林障礙大賽跑」奪得冠軍的閃耀紀念獎盃，夥伴看到都會跑去繞圈慶祝！'
  },
  grandma_teapot: {
    id: 'grandma_teapot',
    name: '奶奶的暖心茶桌',
    icon: '🫖',
    xRatio: 0.14,
    yRatio: 0.54,
    questOnly: true,
    questHint: '完成新手村【梅婆】3階段支線獲得',
    cost: { wildTruffles: 0, goldTruffle: 0 },
    desc: '散發淡淡紅茶甜香的圓木花茶桌，夥伴們最喜歡在茶壺旁愜意午睡。'
  },
  painter_easel: {
    id: 'painter_easel',
    name: '畫家少女的畫架',
    icon: '🎨',
    xRatio: 0.86,
    yRatio: 0.78,
    questOnly: true,
    questHint: '完成熔岩溫泉鄉【小彩】3階段支線獲得',
    cost: { wildTruffles: 0, goldTruffle: 0 },
    desc: '擺放著色彩繽紛寫生畫作的木頭畫架，偶爾會有夥伴跑來當小模特兒！'
  },
  aurora_lantern: {
    id: 'aurora_lantern',
    name: '極光許願提燈',
    icon: '🏮',
    xRatio: 0.52,
    yRatio: 0.43,
    questOnly: true,
    questHint: '完成極光雪原【蒼風】3階段支線獲得',
    cost: { wildTruffles: 0, goldTruffle: 0 },
    desc: '封存了雪原七彩極光的晶瑩提燈，入夜後會在牧場草地灑下柔美光暈。'
  }
};

const SKILLS_DB = {
  // --- 草系技能 ---
  spore_powder:        { id: 'spore_powder',        name: '孢子粉',       element: 'grass',    power: 10, contact: false, inflictStatus: 'flammable', statusChance: 1.0,  desc: '威力10 · 必附【易燃】' },
  mushroom_bonk:       { id: 'mushroom_bonk',       name: '香菇頭槌',     element: 'grass',    power: 18, contact: true,  desc: '威力18 · 近身草系撞擊' },
  vine_tickle:         { id: 'vine_tickle',         name: '藤蔓撓癢',     element: 'grass',    power: 14, contact: true,  inflictStatus: 'flammable', statusChance: 0.5,  desc: '威力14 · 近身 · 50%附【易燃】' },
  forest_crown_slam:   { id: 'forest_crown_slam',   name: '森林巨槌',     element: 'grass',    power: 24, contact: true,  desc: '威力24 · 近身 · 菇王專屬重擊' },
  seed_machine_gun:    { id: 'seed_machine_gun',    name: '種子機關槍',   element: 'grass',    power: 19, contact: false, desc: '威力19 · 遠程高速連射橡果籽' },
  cheek_hoard:         { id: 'cheek_hoard',         name: '頰囊囤積',     element: 'grass',    power: 0,  contact: false, healPct: 0.35, desc: '咀嚼囤積樹果 · 回復 35% 體力' },
  timber_smash:        { id: 'timber_smash',        name: '巨木重擊',     element: 'grass',    power: 27, contact: true,  desc: '威力27 · 近身 · 揮動巨尾轟擊' },
  cotton_spore:        { id: 'cotton_spore',        name: '綿孢子',       element: 'grass',    power: 10, contact: false, inflictStatus: 'slowed',    statusChance: 1.0, spdDebuffTurns: 3, desc: '威力10 · 必附【減速】降低對手速度' },
  hyper_combo:         { id: 'hyper_combo',         name: '極速連擊',     element: 'grass',    power: 24, contact: true,  priority: 1, desc: '威力24 · 近身 · 先制高速連打' },
  glow_slime:          { id: 'glow_slime',          name: '發光黏液',     element: 'grass',    power: 13, contact: false, inflictStatus: 'slowed',    statusChance: 1.0, spdDebuffTurns: 3, desc: '威力13 · 必附【減速】降低對手速度' },
  healing_light:       { id: 'healing_light',       name: '治癒之光',     element: 'grass',    power: 0,  contact: false, healPct: 0.40, clearStatus: true, desc: '溫柔青光 · 回復 40% 體力並淨化異常' },
  shadow_spore:        { id: 'shadow_spore',        name: '暗影孢子',     element: 'grass',    power: 22, contact: false, inflictStatus: 'flammable', statusChance: 0.85, desc: '威力22 · 魔幻暗影孢子 · 85%附【易燃】' },
  emerald_shell_wave:  { id: 'emerald_shell_wave',  name: '翡翠聖波',     element: 'grass',    power: 28, contact: false, healPct: 0.14, desc: '威力28 · 聖龜蒼翠震波並微幅回血' },
  spring_blossom_storm:{ id: 'spring_blossom_storm',name: '百花春嵐',     element: 'grass',    power: 32, contact: false, inflictStatus: 'flammable', statusChance: 0.75, desc: '威力32 · 神獸級花嵐 · 75%附【易燃】' },

  // --- 火系技能 ---
  chili_spark:         { id: 'chili_spark',         name: '辣椒火花',     element: 'fire',     power: 15, contact: false, desc: '威力15 · 引爆【易燃】' },
  pepper_dash:         { id: 'pepper_dash',         name: '噴火衝撞',     element: 'fire',     power: 20, contact: true,  desc: '威力20 · 近身 · 強力火系衝刺' },
  warm_sneeze:         { id: 'warm_sneeze',         name: '鼻孔噴嚏',     element: 'fire',     power: 12, contact: false, desc: '威力12 · 快速火苗連彈' },
  magma_charge:        { id: 'magma_charge',        name: '熔岩爆衝',     element: 'fire',     power: 25, contact: true,  desc: '威力25 · 近身 · 引爆【易燃】猛擊' },
  lava_jet:            { id: 'lava_jet',            name: '熔岩噴射',     element: 'fire',     power: 22, contact: false, desc: '威力22 · 引爆【易燃】火柱' },
  heat_shield:         { id: 'heat_shield',         name: '高溫護體',     element: 'fire',     power: 0,  contact: false, shieldTurns: 2, healPct: 0.16, desc: '減傷護盾 2 回合＋小幅回血' },
  crystal_burn:        { id: 'crystal_burn',        name: '晶體爆燃',     element: 'fire',     power: 28, contact: false, desc: '威力28 · 對【易燃】目標引爆超高傷害' },
  griffin_flare:       { id: 'griffin_flare',       name: '烈焰疾撲',     element: 'fire',     power: 28, contact: true,  priority: 1, desc: '威力28 · 近身 · 先制烈焰俯衝' },
  solar_roar:          { id: 'solar_roar',          name: '烈陽王哮',     element: 'fire',     power: 33, contact: false, desc: '威力33 · 神獸熾陽咆哮，徹底引爆【易燃】' },

  // --- 水系技能 ---
  mud_splash:          { id: 'mud_splash',          name: '泥巴水花',     element: 'water',    power: 11, contact: false, inflictStatus: 'wet',       statusChance: 1.0,  desc: '威力11 · 必附【潮濕】' },
  bubble_pop:          { id: 'bubble_pop',          name: '七彩泡泡',     element: 'water',    power: 17, contact: false, desc: '威力17 · 水系彈跳攻擊' },
  aqua_crown:          { id: 'aqua_crown',          name: '水冠波紋',     element: 'water',    power: 14, contact: false, inflictStatus: 'wet',       statusChance: 0.6,  desc: '威力14 · 60%附【潮濕】' },
  tidal_surge:         { id: 'tidal_surge',         name: '巨浪衝擊',     element: 'water',    power: 24, contact: true,  inflictStatus: 'wet',       statusChance: 0.4,  desc: '威力24 · 近身 · 40%附【潮濕】' },
  hot_splash:          { id: 'hot_splash',          name: '熱水潑濺',     element: 'water',    power: 15, contact: false, inflictStatus: 'wet',       statusChance: 1.0,  desc: '威力15 · 必附【潮濕】' },
  onsen_heal:          { id: 'onsen_heal',          name: '溫泉療癒',     element: 'water',    power: 0,  contact: false, healPct: 0.38, clearStatus: true, desc: '回復 38% 體力並淨化狀態' },
  steam_cannon:        { id: 'steam_cannon',        name: '高壓蒸氣砲',   element: 'water',    power: 27, contact: false, inflictStatus: 'wet',       statusChance: 0.75, desc: '威力27 · 75%附【潮濕】' },
  shell_slash:         { id: 'shell_slash',         name: '貝殼斬',       element: 'water',    power: 19, contact: true,  desc: '威力19 · 近身 · 俐落扇貝刃斬擊' },
  aqua_veil:           { id: 'aqua_veil',           name: '水幕守護',     element: 'water',    power: 0,  contact: false, shieldTurns: 2, healPct: 0.22, desc: '水幕減傷護盾 2 回合＋回復 22% 體力' },
  iaido_torrent:       { id: 'iaido_torrent',       name: '居合激流',     element: 'water',    power: 28, contact: true,  inflictStatus: 'wet',       statusChance: 0.5,  desc: '威力28 · 近身 · 雙貝殼劍激流必殺' },
  rapid_slash:         { id: 'rapid_slash',         name: '高速連斬',     element: 'water',    power: 22, contact: true,  priority: 1, desc: '威力22 · 近身 · 先制高速水刃連擊' },
  croak_disrupt:       { id: 'croak_disrupt',       name: '鳴叫干擾',     element: 'water',    power: 12, contact: false, inflictStatus: 'slowed',    statusChance: 1.0, spdDebuffTurns: 3, desc: '威力12 · 聲囊音波干擾，必附【減速】' },
  thunder_hydro:       { id: 'thunder_hydro',       name: '雷鳴水砲',     element: 'water',    power: 27, contact: false, paralyzeIfWet: true, desc: '威力27 · 對【潮濕】目標必中感電【麻痺】' },

  // --- 冰系技能 (v2.6 ~ v2.8) ---
  powder_snow:          { id: 'powder_snow',          name: '細雪',         element: 'ice',      power: 16, contact: false, inflictStatus: 'frost',    statusChance: 0.90, desc: '威力16 · 90%附【寒霜】降低速度 · 對【潮濕】觸發絕對零度！' },
  aurora_breath:        { id: 'aurora_breath',        name: '極光冰息',     element: 'ice',      power: 23, contact: false, inflictStatus: 'frost',    statusChance: 0.85, desc: '威力23 · 85%附【寒霜】 · 對【潮濕】觸發絕對零度！' },
  ice_crystal_shield:   { id: 'ice_crystal_shield',   name: '冰晶護盾',     element: 'ice',      power: 0,  contact: false, shieldTurns: 2, healPct: 0.24, desc: '晶瑩冰盾減傷 2 回合＋回復 24% 體力' },
  aurora_storm:         { id: 'aurora_storm',         name: '極光風暴',     element: 'ice',      power: 29, contact: false, inflictStatus: 'frost',    statusChance: 0.70, desc: '威力29 · 70%附【寒霜】 · 引爆【潮濕】絕對零度！' },
  ice_skate_dash:       { id: 'ice_skate_dash',       name: '滑冰衝撞',     element: 'ice',      power: 20, contact: true,  priority: 1, desc: '威力20 · 近身 · 冰面先制滑行撞擊' },
  absolute_zero_cannon: { id: 'absolute_zero_cannon', name: '絕對零度砲',   element: 'ice',      power: 28, contact: false, inflictStatus: 'frost',    statusChance: 0.80, desc: '威力28 · 對【潮濕】目標必觸發【絕對零度】冰封！' },
  gentleman_grace:      { id: 'gentleman_grace',      name: '紳士禮儀',     element: 'ice',      power: 0,  contact: false, shieldTurns: 2, healPct: 0.25, clearStatus: true, desc: '優雅冰晶禮盾 2 回合＋回復 25% 體力與淨化' },
  glacier_crush:        { id: 'glacier_crush',        name: '冰川重壓',     element: 'ice',      power: 29, contact: true,  inflictStatus: 'frost',    statusChance: 0.65, desc: '威力29 · 近身 · 冰鎧千斤重壓 · 65%附【寒霜】' },
  genesis_world_tree:   { id: 'genesis_world_tree',   name: '創世冰樹降臨', element: 'ice',      power: 34, contact: false, inflictStatus: 'frost',    statusChance: 1.0,  desc: '威力34 · 創世神獸絕技 · 必附【寒霜】／對【潮濕】觸發絕對零度！' },

  // --- 電系技能 ---
  cloud_zap:           { id: 'cloud_zap',           name: '綿雲電擊',     element: 'electric', power: 15, contact: false, desc: '威力15 · 連鎖【潮濕】麻痺' },
  thunder_wag:         { id: 'thunder_wag',         name: '閃電搖尾',     element: 'electric', power: 19, contact: true,  desc: '威力19 · 近身 · 強勁電流' },
  static_nuzzle:       { id: 'static_nuzzle',       name: '靜電蹭蹭',     element: 'electric', power: 11, contact: true,  inflictStatus: 'paralyzed', statusChance: 0.35, desc: '威力11 · 近身 · 35%直接【麻痺】' },
  storm_bolt:          { id: 'storm_bolt',          name: '轟雷落擊',     element: 'electric', power: 24, contact: false, desc: '威力24 · 連鎖【潮濕】麻痺' },
  quick_flash:         { id: 'quick_flash',         name: '電光一閃',     element: 'electric', power: 16, contact: true,  priority: 1, desc: '威力16 · 近身 · 疾風先制突襲' },
  moonlight_bolt:      { id: 'moonlight_bolt',      name: '月光閃電',     element: 'electric', power: 25, contact: false, desc: '威力25 · 月華電弧連鎖【潮濕】' },
  supersonic_wave:     { id: 'supersonic_wave',     name: '超音波',       element: 'electric', power: 14, contact: false, inflictStatus: 'slowed',    statusChance: 0.85, spdDebuffTurns: 3, desc: '威力14 · 高頻聲波干擾，85%附【減速】' },
  thunderbolt_100k:    { id: 'thunderbolt_100k',    name: '十萬伏特',     element: 'electric', power: 29, contact: false, inflictStatus: 'paralyzed', statusChance: 0.25, desc: '威力29 · 強力電擊連鎖【潮濕】＋25%【麻痺】' },
  sonic_thunder:       { id: 'sonic_thunder',       name: '音速雷擊',     element: 'electric', power: 27, contact: false, priority: 1, desc: '威力27 · 滑翔先制雷光連發' },
  volt_dive:           { id: 'volt_dive',           name: '電光俯衝',     element: 'electric', power: 29, contact: true,  desc: '威力29 · 近身 · 高空電網猛撲' },
  sky_thunder_dive:    { id: 'sky_thunder_dive',    name: '蒼穹雷翼',     element: 'electric', power: 27, contact: true,  desc: '威力27 · 近身 · 伴隨雷暴的雙翼衝撞' },
  unicorn_horn_bolt:   { id: 'unicorn_horn_bolt',   name: '聖角雷槍',     element: 'electric', power: 30, contact: true,  desc: '威力30 · 近身 · 雷霆聖角貫穿打擊' },
  gale_tempest:        { id: 'gale_tempest',        name: '秋風神嵐',     element: 'electric', power: 32, contact: false, priority: 1, desc: '威力32 · 神獸級疾風落雷，必搶先手！' },

  // --- 超能系技能 ---
  starlight_ray:       { id: 'starlight_ray',       name: '星光射線',     element: 'psychic',  power: 19, contact: false, desc: '威力19 · 閃耀金色星芒念力射線' },
  lullaby_song:        { id: 'lullaby_song',        name: '催眠曲',       element: 'psychic',  power: 0,  contact: false, inflictStatus: 'sleep',     statusChance: 0.85, desc: '溫柔星夜歌聲 · 85%令對手進入【沉睡】' },
  future_sight:        { id: 'future_sight',        name: '預知未來',     element: 'psychic',  power: 24, contact: false, priority: 1, desc: '威力24 · 先制洞察對手破綻精準打擊' },
  meteor_impact:       { id: 'meteor_impact',       name: '星殞衝擊',     element: 'psychic',  power: 29, contact: false, desc: '威力29 · 召喚墜落流星重創敵陣' },
  moon_heal:           { id: 'moon_heal',           name: '月華治癒',     element: 'psychic',  power: 0,  contact: false, healPct: 0.45, clearStatus: true, desc: '仙子月華洗禮 · 回復 45% 體力並淨化異常' },
  fairy_beam:          { id: 'fairy_beam',          name: '仙靈光束',     element: 'psychic',  power: 28, contact: false, desc: '威力28 · 璀璨月光仙靈能量光束' },
  psychic_storm:       { id: 'psychic_storm',       name: '心靈風暴',     element: 'psychic',  power: 29, contact: false, inflictStatus: 'slowed',    statusChance: 0.6, spdDebuffTurns: 3, desc: '威力29 · 秘法漩渦 · 60%附【減速】' },
  charm_eyes:          { id: 'charm_eyes',          name: '媚惑之眼',     element: 'psychic',  power: 12, contact: false, inflictStatus: 'slowed',    statusChance: 1.0, spdDebuffTurns: 3, desc: '威力12 · 可愛凝視使對手心跳亂拍【減速】' },
  psybeam_ray:         { id: 'psybeam_ray',         name: '幻象光線',     element: 'psychic',  power: 26, contact: false, desc: '威力26 · 七彩極光幻象射線' },
  astral_claw:         { id: 'astral_claw',         name: '星影幻爪',     element: 'psychic',  power: 27, contact: true,  priority: 1, desc: '威力27 · 近身 · 先制幻影利爪奇襲' },

  // --- 土系技能 ---
  truffle_dig:         { id: 'truffle_dig',         name: '松露突進',     element: 'earth',    power: 18, contact: true,  desc: '威力18 · 近身 · 土系紮實衝撞' },
  stone_slam:          { id: 'stone_slam',          name: '大地重踏',     element: 'earth',    power: 22, contact: true,  desc: '威力22 · 近身 · 震撼地面重擊' },
  crystal_prism:       { id: 'crystal_prism',       name: '水晶稜光',     element: 'earth',    power: 20, contact: false, inflictStatus: 'flammable', statusChance: 0.5,  desc: '威力20 · 50%附【易燃】' },
  amber_dust:          { id: 'amber_dust',          name: '琥珀粉塵',     element: 'earth',    power: 13, contact: false, inflictStatus: 'flammable', statusChance: 0.85, desc: '威力13 · 85%附【易燃】' },
  mud_throw:           { id: 'mud_throw',           name: '泥漿投擲',     element: 'earth',    power: 20, contact: false, desc: '威力20 · 滾燙火山泥重擊' },
  toxic_fumes:         { id: 'toxic_fumes',         name: '毒氣煙霧',     element: 'earth',    power: 11, contact: false, inflictStatus: 'poison',    statusChance: 1.0,  desc: '威力11 · 必附【中毒】扣血' },
  earth_guard:         { id: 'earth_guard',         name: '大地守護',     element: 'earth',    power: 0,  contact: false, shieldTurns: 2, healPct: 0.22, desc: '岩木護盾 2 回合＋回復 22% 體力' },
  roll_tackle:         { id: 'roll_tackle',         name: '滾動衝撞',     element: 'earth',    power: 18, contact: true,  desc: '威力18 · 近身 · 縮成栗子球滾撞' },
  spike_defense:       { id: 'spike_defense',       name: '尖刺防禦',     element: 'earth',    power: 0,  contact: false, shieldTurns: 2, healPct: 0.14, desc: '架起尖刺護盾 2 回合＋小幅回血' },
  thousand_needles:    { id: 'thousand_needles',    name: '千針齊發',     element: 'earth',    power: 26, contact: false, desc: '威力26 · 漫天鋼針齊射穿透防線' },
  iron_counter:        { id: 'iron_counter',        name: '鐵壁反擊',     element: 'earth',    power: 22, contact: true,  shieldTurns: 1, desc: '威力22 · 近身 · 撞擊並張開 1 回合鐵壁' },
  crystal_resonance:   { id: 'crystal_resonance',   name: '水晶共鳴',     element: 'earth',    power: 25, contact: false, inflictStatus: 'flammable', statusChance: 0.6, desc: '威力25 · 紫晶振動波 · 60%附【易燃】' },
  dig_ambush:          { id: 'dig_ambush',          name: '挖洞突襲',     element: 'earth',    power: 20, contact: true,  priority: 1, desc: '威力20 · 近身 · 鑽地先制突襲' },
  sand_toss:           { id: 'sand_toss',           name: '砂礫投擲',     element: 'earth',    power: 13, contact: false, inflictStatus: 'slowed',    statusChance: 0.85, spdDebuffTurns: 3, desc: '威力13 · 砂霧遮眼 · 85%附【減速】' },
  gem_smash:           { id: 'gem_smash',           name: '寶石重擊',     element: 'earth',    power: 28, contact: true,  desc: '威力28 · 近身 · 鑽爪聚能重槌' },
  earth_barrier:       { id: 'earth_barrier',       name: '大地防護',     element: 'earth',    power: 0,  contact: false, shieldTurns: 2, healPct: 0.25, desc: '堅岩防護盾 2 回合＋回復 25% 體力' },
  sweet_honey_heal:    { id: 'sweet_honey_heal',    name: '甜蜜治癒',     element: 'earth',    power: 0,  contact: false, healPct: 0.42, clearStatus: true, desc: '品嚐發光蜂蜜 · 回復 42% 體力並淨化狀態' },
  bear_paw_slap:       { id: 'bear_paw_slap',       name: '熊掌拍擊',     element: 'earth',    power: 21, contact: true,  desc: '威力21 · 近身 · 厚實熊掌重拍' },
  grand_earthquake:    { id: 'grand_earthquake',    name: '大地地震',     element: 'earth',    power: 30, contact: false, desc: '威力30 · 撼動地層的強力大地衝擊波' },

  // --- v5.0 隱藏神獸專屬技能 ---
  pearl_fountain:      { id: 'pearl_fountain',      name: '珍珠湧泉',     element: 'water',    power: 28, contact: false, inflictStatus: 'wet',       statusChance: 0.75, desc: '威力28 · 頭頂噴泉卷起閃耀珍珠水柱 · 75%附【潮濕】' },
  abyssal_psy_wave:    { id: 'abyssal_psy_wave',    name: '深海星波',     element: 'psychic',  power: 31, contact: false, inflictStatus: 'slowed',    statusChance: 0.65, spdDebuffTurns: 3, desc: '威力31 · 深海共鳴念力波動 · 65%附【減速】' },
  caramel_flame_puff:  { id: 'caramel_flame_puff',  name: '焦糖炙焰',     element: 'fire',     power: 30, contact: false, desc: '威力30 · 剛出爐的甜蜜炙熱旋風，徹底引爆【易燃】' },
  strawberry_cream_heal:{ id:'strawberry_cream_heal',name:'莓果鮮奶油',   element: 'grass',    power: 0,  contact: false, healPct: 0.48, clearStatus: true, desc: '香甜草莓奶油治癒 · 回復 48% 體力並淨化異常' },

  // --- v5.5 #053 鈺鈺兔專屬傳說技能 ---
  starlight_moon_cannon:  { id: 'starlight_moon_cannon',  name: '星河月光砲',   element: 'psychic',  power: 40, contact: false, ignoreDefBuffs: true, vfxType: 'meteors',       desc: '威力40 · 無視敵方防禦增益與護盾，降下璀璨流星雨！' },
  sweet_miracle_blessing: { id: 'sweet_miracle_blessing', name: '甜蜜奇蹟祝福', element: 'grass',    power: 0,  contact: false, teamHealPct: 0.50, healPct: 0.50, clearStatus: true, statBoostStage: 1, vfxType: 'rainbowHearts', desc: '全隊回復50%體力・淨化異常並提升全能力一階！' },
  dream_pink_storm:       { id: 'dream_pink_storm',       name: '夢幻粉紅風暴', element: 'grass',    power: 34, contact: false, dualStatusPool: ['sleep', 'wet'], statusChance: 0.85, vfxType: 'sakuraStorm', desc: '威力34 · 櫻花星風暴 · 高機率使敵方陷入【沉睡】或【潮濕】！' }
};

const SPECIES_DB = {
  mushroom: {
    id: 'mushroom', dexNo: '#001', name: '蘑菇豬', speciesGroup: 'pig', element: 'grass', baseHp: 44, atk: 11, def: 10, spd: 11,
    evolveTo: 'mushroom_king', evolveLevel: 7,
    stoneEvolutions: { dark_stone: 'magepig' },
    habitat: '常出沒於森林樹蔭旁（Lv.7 進化；使用【暗之石】可分支進化）',
    lore: '頭頂的紅白小蘑菇會在夜晚發出暖光，打噴嚏時會飄出讓物品變得容易點燃的奇幻孢子。',
    skills: ['spore_powder', 'mushroom_bonk', 'vine_tickle', 'mud_splash']
  },
  mushroom_king: {
    id: 'mushroom_king', dexNo: '#002', name: '菇王豬', speciesGroup: 'pig', element: 'grass', baseHp: 62, atk: 16, def: 14, spd: 13,
    habitat: '由蘑菇豬於 Lv.7 進化而成',
    lore: '戴上金色王冠的森林守護者，披風上的苔蘚散發著森林清香，一記頭槌便能撼動樹冠。',
    skills: ['spore_powder', 'forest_crown_slam', 'vine_tickle', 'mud_splash']
  },
  chili: {
    id: 'chili', dexNo: '#003', name: '辣椒豬', speciesGroup: 'pig', element: 'fire', baseHp: 40, atk: 13, def: 8, spd: 13,
    evolveTo: 'lava_boar', evolveLevel: 7,
    habitat: '常出沒於石板路與營火周邊（Lv.7 進化）',
    lore: '興奮時鼻孔會噗噗冒出小火花，彎彎的紅辣椒尾巴是全身最辣、最有精神的地方。',
    skills: ['chili_spark', 'pepper_dash', 'warm_sneeze', 'spore_powder']
  },
  lava_boar: {
    id: 'lava_boar', dexNo: '#004', name: '熔岩野豬', speciesGroup: 'pig', element: 'fire', baseHp: 60, atk: 19, def: 12, spd: 15,
    habitat: '由辣椒豬於 Lv.7 進化而成（亦現身於溫泉鄉）',
    lore: '長出威風捲曲獠牙的火焰猛豬，背脊流動著溫暖熔岩，擅長引爆敵人身上的易燃孢子。',
    skills: ['chili_spark', 'magma_charge', 'pepper_dash', 'stone_slam']
  },
  bubble: {
    id: 'bubble', dexNo: '#005', name: '泡泡豬', speciesGroup: 'pig', element: 'water', baseHp: 46, atk: 10, def: 11, spd: 11,
    evolveTo: 'wave_pig', evolveLevel: 7,
    habitat: '常出沒於村莊小水池畔（Lv.7 進化）',
    lore: '身體像果凍與露水般晶瑩剔透，頭頂的小水冠能凝結空氣中的水氣吹出不會破的泡泡。',
    skills: ['mud_splash', 'bubble_pop', 'aqua_crown', 'cloud_zap']
  },
  wave_pig: {
    id: 'wave_pig', dexNo: '#006', name: '海浪豬', speciesGroup: 'pig', element: 'water', baseHp: 64, atk: 15, def: 16, spd: 13,
    habitat: '由泡泡豬於 Lv.7 進化而成',
    lore: '頂著三叉水冠與浪花鬃毛的海洋紳士，走過的地方會留下一片讓電系招式威力倍增的潮濕水漬。',
    skills: ['mud_splash', 'tidal_surge', 'aqua_crown', 'cloud_zap']
  },
  cloud: {
    id: 'cloud', dexNo: '#007', name: '綿雲豬', speciesGroup: 'pig', element: 'electric', baseHp: 41, atk: 12, def: 9, spd: 15,
    evolveTo: 'thunder_cloud', evolveLevel: 7,
    habitat: '常出沒於陽光草原坡地（Lv.7 進化）',
    lore: '全身蓬鬆得像剛出爐的舒芙蕾雲朵，開心地搖晃閃電尾巴時會產生溫暖的靜電。',
    skills: ['cloud_zap', 'thunder_wag', 'static_nuzzle', 'mud_splash']
  },
  thunder_cloud: {
    id: 'thunder_cloud', dexNo: '#008', name: '雷雲豬', speciesGroup: 'pig', element: 'electric', baseHp: 58, atk: 18, def: 13, spd: 18,
    habitat: '由綿雲豬於 Lv.7 進化而成',
    lore: '披著金色雷光蓬毛的暴風雲小豬，雙角與分叉電尾交織著清脆的轟鳴電流。',
    skills: ['cloud_zap', 'storm_bolt', 'thunder_wag', 'mud_splash']
  },
  truffle: {
    id: 'truffle', dexNo: '#009', name: '松露豬', speciesGroup: 'pig', element: 'earth', baseHp: 52, atk: 13, def: 13, spd: 10,
    habitat: '秘密果園／橡果森林限定・稀有土系豬豬',
    lore: '嗅覺無比靈敏的土系美食家，背上背著會散發迷人香氣的珍貴黑松露，深受老農波比喜愛。',
    skills: ['truffle_dig', 'stone_slam', 'amber_dust', 'mud_splash']
  },
  crystal: {
    id: 'crystal', dexNo: '#010', name: '水晶豬', speciesGroup: 'pig', element: 'earth', baseHp: 50, atk: 15, def: 14, spd: 14,
    glowing: true,
    habitat: '秘密果園／洞窟／夜晚草叢限定・稀有發光土系豬豬',
    lore: '體表閃耀著夢幻紫水晶簇的神秘生物，在夜晚與地底洞窟會自動散發柔和水晶光芒。',
    skills: ['crystal_prism', 'stone_slam', 'amber_dust', 'cloud_zap']
  },
  onsenpig: {
    id: 'onsenpig', dexNo: '#011', name: '溫泉蛋豬', speciesGroup: 'pig', element: 'water', baseHp: 52, atk: 13, def: 13, spd: 12,
    evolveTo: 'steamhog', evolveLevel: 12,
    habitat: '熔岩溫泉鄉限定（Lv.12 進化為蒸氣巨豬）',
    lore: '圓滾滾像剛出鍋的白煮溫泉蛋，頭上永遠頂著一條摺得整整齊齊的小毛巾，泡湯時最會使用溫柔的療癒泉水。',
    skills: ['hot_splash', 'onsen_heal', 'bubble_pop', 'spore_powder']
  },
  sulfboar: {
    id: 'sulfboar', dexNo: '#012', name: '硫磺野豬', speciesGroup: 'pig', element: 'earth', baseHp: 58, atk: 17, def: 14, spd: 13,
    habitat: '熔岩溫泉鄉・火山岩坡地限定',
    lore: '披著黃褐色厚實毛皮、嘴邊長著俐落白獠牙的火山居民，鼻孔時常噗噗噴出帶有獨特氣味的硫磺毒煙。',
    skills: ['mud_throw', 'toxic_fumes', 'stone_slam', 'amber_dust']
  },
  magmapig: {
    id: 'magmapig', dexNo: '#013', name: '岩漿史萊姆豬', speciesGroup: 'pig', element: 'fire', baseHp: 54, atk: 18, def: 12, spd: 15,
    habitat: '熔岩溫泉鄉・溫泉地熱口限定',
    lore: '半透明橘紅果凍般的滾燙身體裡看得見噗通跳動的熔岩氣泡，能張開高溫火焰護體抵禦強烈攻勢。',
    skills: ['lava_jet', 'heat_shield', 'chili_spark', 'spore_powder']
  },
  steamhog: {
    id: 'steamhog', dexNo: '#014', name: '蒸氣巨豬', speciesGroup: 'pig', element: 'water', baseHp: 74, atk: 19, def: 18, spd: 14,
    habitat: '由溫泉蛋豬於 Lv.12 進化而成',
    lore: '背上長著兩座茶壺蓋般的白色蒸氣閥、頭頂大浴巾的溫泉湯屋守護神，一聲鼻息就能轟出超高壓蒸氣砲。',
    skills: ['steam_cannon', 'onsen_heal', 'hot_splash', 'cloud_zap']
  },

  // === v2.0 迷霧橡果森林：6 隻奇幻小動物（#015 ～ #020）===
  acornrel: {
    id: 'acornrel', dexNo: '#015', name: '橡果松鼠', enName: 'Acornrel', speciesGroup: 'squirrel',
    element: 'grass', baseHp: 46, atk: 13, def: 10, spd: 15,
    evolveTo: 'flufflord', evolveLevel: 14,
    stoneEvolutions: { thunder_stone: 'glidehog' },
    habitat: '迷霧橡果森林限定（Lv.14 進化；使用【雷之石】可分支進化）',
    lore: '有著比身體還大的捲曲蓬鬆大尾巴與可愛小門牙，總是緊緊抱著剛撿到的香甜橡果，把吃不完的果實塞在鼓鼓的頰囊裡。',
    skills: ['seed_machine_gun', 'cheek_hoard', 'vine_tickle', 'truffle_dig']
  },
  flufflord: {
    id: 'flufflord', dexNo: '#016', name: '蓬尾大將軍', enName: 'Flufflord', speciesGroup: 'squirrel',
    element: 'grass', subElement: 'earth', baseHp: 72, atk: 20, def: 17, spd: 17,
    habitat: '由橡果松鼠於 Lv.14 進化而成（草／土雙屬性）',
    lore: '頭戴翠綠樹葉戰盔、身披秋葉披風的森林大將，身後那條超大蓬鬆巨尾揮動時如同古木傾倒般充滿震撼力！',
    skills: ['timber_smash', 'earth_guard', 'seed_machine_gun', 'cheek_hoard']
  },
  dandebun: {
    id: 'dandebun', dexNo: '#017', name: '蒲公英兔', enName: 'Dandebun', speciesGroup: 'rabbit',
    element: 'grass', baseHp: 44, atk: 12, def: 10, spd: 18,
    evolveTo: 'lunabun', evolveLevel: 14,
    habitat: '迷霧橡果森林限定（Lv.14 進化為月光疾風兔）',
    lore: '白絨絨圓滾滾的小兔兔，兩根長長的垂耳隨著腳步輕快擺動，尾巴像極了一朵準備隨風飛舞的蓬鬆蒲公英。',
    skills: ['quick_flash', 'cotton_spore', 'vine_tickle', 'cloud_zap']
  },
  lunabun: {
    id: 'lunabun', dexNo: '#018', name: '月光疾風兔', enName: 'Lunabun', speciesGroup: 'rabbit',
    element: 'grass', subElement: 'electric', baseHp: 66, atk: 19, def: 14, spd: 24,
    stoneEvolutions: { light_stone: 'jadebun' },
    habitat: '由蒲公英兔於 Lv.14 進化（使用【光之石】可分支進化為玉兔仙子）',
    lore: '優雅的長豎耳與額間閃耀著金色月牙印記，周身環繞青金色微風光環，奔跑時會劃出一道如月光般迅疾的閃電。',
    skills: ['moonlight_bolt', 'hyper_combo', 'quick_flash', 'cotton_spore']
  },
  chesthog: {
    id: 'chesthog', dexNo: '#019', name: '栗子刺蝟', enName: 'Chesthog', speciesGroup: 'hedgehog',
    element: 'earth', baseHp: 52, atk: 13, def: 15, spd: 11,
    evolveTo: 'spikeking', evolveLevel: 14,
    habitat: '迷霧橡果森林限定（Lv.14 進化為鋼針刺蝟王）',
    lore: '棕色小刺蝟背上長著彷彿帶殼栗子般的尖刺外殼，緊張時會縮成一顆香噴噴的刺球，讓偷襲的對手自討苦吃。',
    skills: ['roll_tackle', 'spike_defense', 'truffle_dig', 'amber_dust']
  },
  spikeking: {
    id: 'spikeking', dexNo: '#020', name: '鋼針刺蝟王', enName: 'Spikeking', speciesGroup: 'hedgehog',
    element: 'earth', baseHp: 78, atk: 19, def: 22, spd: 13,
    habitat: '由栗子刺蝟於 Lv.14 進化而成',
    lore: '背脊覆滿閃亮金屬光澤的鋼針，頭頂戴著一頂小巧威風的黃金王冠，憑藉銅牆鐵壁般的尖刺防線守護著橡果森林。',
    skills: ['thousand_needles', 'iron_counter', 'roll_tackle', 'stone_slam']
  },

  // === v2.2 第五章「星光靜謐湖畔」：6 隻水/夜行系動物（#021 ～ #026）===
  shellotter: {
    id: 'shellotter', dexNo: '#021', name: '貝殼小獺', enName: 'Shellotter', speciesGroup: 'otter',
    element: 'water', baseHp: 48, atk: 14, def: 12, spd: 15,
    evolveTo: 'bladeotter', evolveLevel: 15,
    stoneEvolutions: { ice_stone: 'frostseal' },
    habitat: '星光靜謐湖畔限定（Lv.15 進化；使用【冰之石】可分支進化）',
    lore: '淺棕色圓臉小水獺，肚子上總是珍愛地抱著一顆粉紅扇貝，危急時會把扇貝當成小盾牌與利刃使用。',
    skills: ['shell_slash', 'aqua_veil', 'mud_splash', 'bubble_pop']
  },
  bladeotter: {
    id: 'bladeotter', dexNo: '#022', name: '浪花劍客獺', enName: 'Bladeotter', speciesGroup: 'otter',
    element: 'water', baseHp: 72, atk: 22, def: 16, spd: 20,
    habitat: '由貝殼小獺於 Lv.15 進化而成',
    lore: '額前綁著藍色浪花頭帶、雙手緊握一對銳利貝殼劍的水上劍豪，居合揮斬時能劈開整片湖面的倒影！',
    skills: ['iaido_torrent', 'rapid_slash', 'shell_slash', 'aqua_veil']
  },
  bubbfrog: {
    id: 'bubbfrog', dexNo: '#023', name: '泡泡小蛙', enName: 'Bubbfrog', speciesGroup: 'frog',
    element: 'water', baseHp: 50, atk: 12, def: 12, spd: 13,
    evolveTo: 'thundtoad', evolveLevel: 15,
    habitat: '星光靜謐湖畔限定（Lv.15 進化為雷鳴大蟾蜍）',
    lore: '翠綠色大眼睛小青蛙，雙頰鼓起透亮藍色水泡，呱呱鳴叫的音波會讓對手節奏大亂。',
    skills: ['mud_splash', 'croak_disrupt', 'bubble_pop', 'aqua_crown']
  },
  thundtoad: {
    id: 'thundtoad', dexNo: '#024', name: '雷鳴大蟾蜍', enName: 'Thundtoad', speciesGroup: 'frog',
    element: 'water', subElement: 'electric', baseHp: 78, atk: 20, def: 18, spd: 15,
    habitat: '由泡泡小蛙於 Lv.15 進化而成（水／電雙屬性）',
    lore: '背脊佈滿閃耀金色閃電紋路的大聲囊蟾蜍，先潑濕敵人再轟出「雷鳴水砲」，幾乎百發百中令對手麻痺！',
    skills: ['thunder_hydro', 'mud_splash', 'storm_bolt', 'croak_disrupt']
  },
  starowl: {
    id: 'starowl', dexNo: '#025', name: '星星夜梟', enName: 'Starowl', speciesGroup: 'owl',
    element: 'electric', subElement: 'psychic', baseHp: 46, atk: 15, def: 11, spd: 17,
    glowing: true,
    evolveTo: 'mystowl', evolveLevel: 15,
    habitat: '星光靜謐湖畔【僅限夜晚出現】（Lv.15 進化為占卜大貓頭鷹）',
    lore: '深藍色圓潤蛋型小貓頭鷹，金色星星狀的大眼睛會在夜空中閃爍星光，輕哼催眠曲便能讓對手沉沉入夢。',
    skills: ['starlight_ray', 'lullaby_song', 'cloud_zap', 'quick_flash']
  },
  mystowl: {
    id: 'mystowl', dexNo: '#026', name: '占卜大貓頭鷹', enName: 'Mystowl', speciesGroup: 'owl',
    element: 'electric', subElement: 'psychic', baseHp: 70, atk: 22, def: 16, spd: 21,
    glowing: true,
    habitat: '由星星夜梟於 Lv.15 進化而成（電／超能雙屬性·發光系）',
    lore: '頭戴星紋小巫師帽、胸前羽毛閃耀金色彎月圖騰的夜空智者，能預知戰局未來並召喚燦爛星殞衝擊！',
    skills: ['future_sight', 'meteor_impact', 'starlight_ray', 'lullaby_song']
  },

  // === v2.2 第六章「水晶地底洞窟」：6 隻地底/發光系動物（#027 ～ #032）===
  echobat: {
    id: 'echobat', dexNo: '#027', name: '音波小蝠', enName: 'Echobat', speciesGroup: 'bat',
    element: 'electric', baseHp: 45, atk: 14, def: 10, spd: 19,
    evolveTo: 'amethybat', evolveLevel: 16,
    habitat: '水晶地底洞窟限定（Lv.16 進化為紫晶翼蝠）',
    lore: '淡紫色絨毛小蝙蝠，有著比臉還大的招風耳與兩顆小虎牙，靠高頻超音波在伸手不見五指的洞窟穿梭自如。',
    skills: ['supersonic_wave', 'quick_flash', 'cloud_zap', 'static_nuzzle']
  },
  amethybat: {
    id: 'amethybat', dexNo: '#028', name: '紫晶翼蝠', enName: 'Amethybat', speciesGroup: 'bat',
    element: 'electric', subElement: 'earth', baseHp: 68, atk: 21, def: 15, spd: 25,
    glowing: true,
    habitat: '由音波小蝠於 Lv.16 進化而成（電／土雙屬性·發光系）',
    lore: '雙翼邊緣鑲嵌著會發光的夢幻紫水晶，振翅時能敲響地底結晶共鳴，並釋放十萬伏特璀璨雷網。',
    skills: ['crystal_resonance', 'thunderbolt_100k', 'supersonic_wave', 'crystal_prism']
  },
  drillmole: {
    id: 'drillmole', dexNo: '#029', name: '鑽頭小鼴', enName: 'Drillmole', speciesGroup: 'mole',
    element: 'earth', baseHp: 52, atk: 16, def: 14, spd: 13,
    evolveTo: 'gemmole', evolveLevel: 16,
    habitat: '水晶地底洞窟限定（Lv.16 進化為寶石礦工鼴）',
    lore: '圓滾滾的灰棕色小鼴鼠，鼻尖長著一顆閃亮銀色螺旋小鑽頭，能瞬間鑽入地底從對手腳下突襲！',
    skills: ['dig_ambush', 'sand_toss', 'truffle_dig', 'roll_tackle']
  },
  gemmole: {
    id: 'gemmole', dexNo: '#030', name: '寶石礦工鼴', enName: 'Gemmole', speciesGroup: 'mole',
    element: 'earth', baseHp: 80, atk: 23, def: 21, spd: 15,
    glowing: true,
    habitat: '由鑽頭小鼴於 Lv.16 進化而成（發光系）',
    lore: '戴著自帶探照燈的黃色礦工安全帽、雙爪閃耀鑽石光輝的地底專家，既能張開大地防護也能揮出寶石重擊！',
    skills: ['gem_smash', 'earth_barrier', 'dig_ambush', 'stone_slam']
  },
  glowsnail: {
    id: 'glowsnail', dexNo: '#031', name: '螢光蝸牛', enName: 'Glowsnail', speciesGroup: 'snail',
    element: 'grass', subElement: 'water', baseHp: 55, atk: 12, def: 16, spd: 10,
    glowing: true,
    evolveTo: 'magmasnail', evolveLevel: 16,
    habitat: '水晶地底洞窟限定（草／水雙屬性·自帶發光）',
    lore: '背著半透明青綠色螢光螺旋殼的溫柔小蝸牛，在黑暗洞窟裡會化身天然小夜燈，用治癒之光照顧夥伴。',
    skills: ['glow_slime', 'healing_light', 'mud_splash', 'spore_powder']
  },
  magmasnail: {
    id: 'magmasnail', dexNo: '#032', name: '熔岩晶螺', enName: 'Magmasnail', speciesGroup: 'snail',
    element: 'fire', subElement: 'earth', baseHp: 82, atk: 22, def: 22, spd: 12,
    glowing: true,
    habitat: '由螢光蝸牛於 Lv.16 進化而成（火／土雙屬性·發光系）',
    lore: '螺殼蛻變成噴發暖光的紅寶石火山，每次蓄力都能以「晶體爆燃」引爆易燃目標，是照亮深層晶洞的赤紅燈塔！',
    skills: ['crystal_burn', 'lava_jet', 'amber_dust', 'earth_guard']
  },

  // === v2.6 元素進化石分支進化形態（#033 ～ #036）===
  jadebun: {
    id: 'jadebun', dexNo: '#033', name: '玉兔仙子', enName: 'Jadebun', speciesGroup: 'rabbit',
    element: 'grass', subElement: 'psychic', baseHp: 74, atk: 22, def: 18, spd: 26,
    glowing: true,
    habitat: '由【月光疾風兔】使用【光之石】分支進化（草／超能雙屬性）',
    lore: '潔白如玉的長耳繫著金色絲帶，背後飄浮著神聖月華仙環，舉手投足間能灑下令人心神安寧的月光治癒能量。',
    skills: ['moon_heal', 'fairy_beam', 'moonlight_bolt', 'starlight_ray']
  },
  glidehog: {
    id: 'glidehog', dexNo: '#034', name: '飛鼠滑翔俠', enName: 'Glidehog', speciesGroup: 'squirrel',
    element: 'grass', subElement: 'electric', baseHp: 70, atk: 22, def: 15, spd: 25,
    habitat: '由【橡果松鼠】使用【雷之石】分支進化（草／電雙屬性）',
    lore: '展開帥氣流線滑翔翼膜、戴上護目防風鏡的空戰俠客！乘著森林氣流俯衝時，周身會迸發音速般的金黃電弧。',
    skills: ['sonic_thunder', 'volt_dive', 'seed_machine_gun', 'cheek_hoard']
  },
  frostseal: {
    id: 'frostseal', dexNo: '#035', name: '冰晶海豹', enName: 'Frostseal', speciesGroup: 'otter',
    element: 'water', subElement: 'ice', baseHp: 80, atk: 20, def: 21, spd: 18,
    glowing: true,
    habitat: '由【貝殼小獺】使用【冰之石】分支進化（水／冰雙屬性）',
    lore: '頭頂戴著透亮剔透的結晶冰冠、頸間圍著雪花絨圍巾，吐出的極光冰息能瞬間凝結萬物並展開堅實冰晶護盾。',
    skills: ['aurora_breath', 'ice_crystal_shield', 'mud_splash', 'iaido_torrent']
  },
  magepig: {
    id: 'magepig', dexNo: '#036', name: '幻夢巫師豬', enName: 'Magepig', speciesGroup: 'pig',
    element: 'grass', subElement: 'psychic', baseHp: 72, atk: 23, def: 17, spd: 19,
    glowing: true,
    habitat: '由【蘑菇豬】使用【暗之石】分支進化（草／超能雙屬性）',
    lore: '戴著紫黑色尖頂星辰巫師帽、手持發光松露魔法杖的夢境法師，揮舞法杖便能召喚暗影孢子與心靈風暴！',
    skills: ['shadow_spore', 'psychic_storm', 'lullaby_song', 'healing_light']
  },

  // === v2.7 第七章「極光冰晶雪原」：6 隻雪原奇幻動物（#037 ～ #042）===
  snowfox: {
    id: 'snowfox', dexNo: '#037', name: '雪球小狐', enName: 'Snowfox', speciesGroup: 'fox',
    element: 'ice', baseHp: 48, atk: 15, def: 12, spd: 19,
    glowing: true,
    evolveTo: 'aurofox', evolveLevel: 17,
    habitat: '極光冰晶雪原限定（Lv.17 進化為九尾極光狐）',
    lore: '純白毛茸茸的小狐狸，身後蓬鬆柔軟的大尾巴像一顆大雪球，眨起媚惑大眼時總能讓對手失神慢下腳步。',
    skills: ['powder_snow', 'charm_eyes', 'quick_flash', 'aurora_breath']
  },
  aurofox: {
    id: 'aurofox', dexNo: '#038', name: '九尾極光狐', enName: 'Aurofox', speciesGroup: 'fox',
    element: 'ice', subElement: 'psychic', baseHp: 76, atk: 24, def: 18, spd: 25,
    glowing: true,
    habitat: '由雪球小狐於 Lv.17 進化而成（冰／超能雙屬性）',
    lore: '華麗綻放九條如夢似幻的發光綠紫極光長尾，在雪原夜空下舞動時能引來極光風暴與七彩幻象光線！',
    skills: ['aurora_storm', 'psybeam_ray', 'powder_snow', 'future_sight']
  },
  scarfpeng: {
    id: 'scarfpeng', dexNo: '#039', name: '圍巾小企鵝', enName: 'Scarfpeng', speciesGroup: 'penguin',
    element: 'water', subElement: 'ice', baseHp: 52, atk: 14, def: 14, spd: 16,
    evolveTo: 'glaciopeng', evolveLevel: 17,
    habitat: '極光冰晶雪原限定（Lv.17 進化為冰川紳士企鵝）',
    lore: '圓滾滾的藍白小企鵝，脖子上圍著暖呼呼的紅色毛線圍巾，最喜歡先潑濕地板再滑冰衝撞！',
    skills: ['ice_skate_dash', 'mud_splash', 'powder_snow', 'aqua_veil']
  },
  glaciopeng: {
    id: 'glaciopeng', dexNo: '#040', name: '冰川紳士企鵝', enName: 'Glaciopeng', speciesGroup: 'penguin',
    element: 'water', subElement: 'ice', baseHp: 82, atk: 23, def: 20, spd: 20,
    habitat: '由圍巾小企鵝於 Lv.17 進化而成（水／冰雙屬性）',
    lore: '頭戴優雅黑色小禮帽、胸前配戴晶亮冰晶領結的雪原紳士，面對濕漉漉的對手會禮貌鞠躬後發射絕對零度砲！',
    skills: ['absolute_zero_cannon', 'gentleman_grace', 'mud_splash', 'ice_skate_dash']
  },
  honeybear: {
    id: 'honeybear', dexNo: '#041', name: '蜂蜜小熊', enName: 'Honeybear', speciesGroup: 'bear',
    element: 'earth', baseHp: 58, atk: 16, def: 16, spd: 12,
    evolveTo: 'frostbear', evolveLevel: 17,
    habitat: '極光冰晶雪原／橡果邊境限定（Lv.17 進化為霜甲巨熊）',
    lore: '暖棕色圓耳小熊，懷裡緊緊抱著一罐會發光的金黃奇蹟蜂蜜，肚子餓了就會舔一口立刻充滿幹勁。',
    skills: ['sweet_honey_heal', 'bear_paw_slap', 'roll_tackle', 'amber_dust']
  },
  frostbear: {
    id: 'frostbear', dexNo: '#042', name: '霜甲巨熊', enName: 'Frostbear', speciesGroup: 'bear',
    element: 'ice', subElement: 'earth', baseHp: 90, atk: 25, def: 25, spd: 14,
    habitat: '由蜂蜜小熊於 Lv.17 進化而成（冰／土雙屬性）',
    lore: '雙肩與厚實背部覆蓋著永不融化的極地冰晶鎧甲，重掌拍落時兼備冰川崩落與大地地震般的雙重震撼力！',
    skills: ['glacier_crush', 'grand_earthquake', 'sweet_honey_heal', 'earth_barrier']
  },

  // === v2.8 菁英奇幻獸與四大季節傳說神獸（#043 ～ #050）===
  flamegriff: {
    id: 'flamegriff', dexNo: '#043', name: '烈焰獅鷲獸', enName: 'Flamegriff', speciesGroup: 'mythic',
    element: 'fire', subElement: 'electric', baseHp: 78, atk: 25, def: 18, spd: 24,
    glowing: true,
    habitat: '熔岩溫泉深處／冠軍神殿限定・菁英奇幻獸',
    lore: '金色羽毛與火焰雄獅身軀結合的傲氣空中騎士，雙翼拍擊便能掀起帶著雷電的灼熱氣流。',
    skills: ['griffin_flare', 'sky_thunder_dive', 'lava_jet', 'heat_shield']
  },
  volticorn: {
    id: 'volticorn', dexNo: '#044', name: '雷霆獨角獸', enName: 'Volticorn', speciesGroup: 'mythic',
    element: 'electric', subElement: 'psychic', baseHp: 76, atk: 24, def: 18, spd: 26,
    glowing: true,
    habitat: '星光湖畔深處／冠軍神殿限定・菁英奇幻獸',
    lore: '銀白駿馬額前閃耀著結晶雷霆獨角，奔馳踏出的電光軌跡能洞察一切未來攻勢。',
    skills: ['unicorn_horn_bolt', 'future_sight', 'thunderbolt_100k', 'healing_light']
  },
  jadeturtle: {
    id: 'jadeturtle', dexNo: '#045', name: '翡翠聖靈龜', enName: 'Jadeturtle', speciesGroup: 'mythic',
    element: 'grass', subElement: 'water', baseHp: 92, atk: 20, def: 27, spd: 13,
    habitat: '迷霧橡果森林／星光湖畔限定・菁英奇幻獸',
    lore: '背殼上長滿翠玉苔蘚與迷你清泉的長壽守護龜，在激戰中依然能優雅地用聖波替自己與隊友護航。',
    skills: ['emerald_shell_wave', 'mud_splash', 'earth_barrier', 'healing_light']
  },
  starcat: {
    id: 'starcat', dexNo: '#046', name: '星辰幻影貓', enName: 'Starcat', speciesGroup: 'fox',
    element: 'psychic', subElement: 'ice', baseHp: 74, atk: 24, def: 17, spd: 26,
    glowing: true,
    habitat: '水晶洞窟／極光雪原夜晚限定・菁英奇幻獸',
    lore: '宛如夜空銀河化身的神秘雙尾貓咪，無聲踏過雪地時會留下冰藍星塵，揮爪便能引動流星墜落。',
    skills: ['astral_claw', 'aurora_breath', 'lullaby_song', 'meteor_impact']
  },
  floradeer: {
    id: 'floradeer', dexNo: '#047', name: '春之花鹿神', enName: 'Floradeer', speciesGroup: 'mythic',
    element: 'grass', subElement: 'psychic', baseHp: 90, atk: 25, def: 22, spd: 24,
    isLegendary: true, glowing: true,
    habitat: '集齊 7 枚徽章後現身於【迷霧橡果森林深處祭壇】・傳說神獸',
    lore: '頭頂盤踞著綻放粉白櫻花與翡翠嫩芽的神聖鹿角，所踏之處萬物復甦，是掌管春暖花開的四季守護神！',
    skills: ['spring_blossom_storm', 'moon_heal', 'fairy_beam', 'spore_powder']
  },
  solaleo: {
    id: 'solaleo', dexNo: '#048', name: '夏之炎獅王', enName: 'Solaleo', speciesGroup: 'mythic',
    element: 'fire', subElement: 'electric', baseHp: 92, atk: 28, def: 21, spd: 23,
    isLegendary: true, glowing: true,
    habitat: '集齊 7 枚徽章後現身於【熔岩溫泉火山頂祭壇】・傳說神獸',
    lore: '鬃毛宛如燃燒烈日與金黃閃電的盛夏百獸之王，一聲「烈陽王哮」足以令整座火山沸騰共鳴！',
    skills: ['solar_roar', 'thunderbolt_100k', 'magma_charge', 'heat_shield']
  },
  zephyhawk: {
    id: 'zephyhawk', dexNo: '#049', name: '秋之風神鷹', enName: 'Zephyhawk', speciesGroup: 'mythic',
    element: 'electric', subElement: 'psychic', baseHp: 88, atk: 26, def: 20, spd: 28,
    isLegendary: true, glowing: true,
    habitat: '集齊 7 枚徽章後現身於【星光靜謐湖畔高塔】・傳說神獸',
    lore: '羽翼閃爍琥珀楓紅與星空電紋的蒼穹神鷹，駕馭秋夜疾風穿梭星海，是無可匹敵的空中傳說守護神。',
    skills: ['gale_tempest', 'meteor_impact', 'sonic_thunder', 'future_sight']
  },
  genepig: {
    id: 'genepig', dexNo: '#050', name: '冬之創世玄武豬', enName: 'Genepig', speciesGroup: 'mythic',
    element: 'water', subElement: 'earth', baseHp: 105, atk: 26, def: 28, spd: 18,
    isLegendary: true, glowing: true,
    habitat: '集齊 7 枚徽章後現身於【極光冰晶雪原冰湖神殿】・終極創世神獸',
    lore: '背負著閃耀冰晶世界樹與永恆玄武岩甲的傳說創世神豬！看似呆萌可愛卻擁有冰封極地與重塑大地的無窮神力。',
    skills: ['genesis_world_tree', 'absolute_zero_cannon', 'grand_earthquake', 'mud_splash']
  },
  whalepig: {
    id: 'whalepig', dexNo: '#051', name: '深海珍珠鯨豬', enName: 'Whalepig', speciesGroup: 'mythic',
    element: 'water', subElement: 'psychic', baseHp: 96, atk: 25, def: 24, spd: 22,
    isLegendary: true, glowing: true,
    habitat: '收集滿 10 種【湖底奇幻寶物圖鑑】後於湖畔／冰湖現身・隱藏星海神獸',
    lore: '圓滾滾的藍鯨造型奇幻小豬，頭頂噴泉常年頂著一顆溫潤發光的奇幻珍珠，只有真正愛護湖泊的尋寶夥伴才能遇見牠。',
    skills: ['pearl_fountain', 'abyssal_psy_wave', 'moon_heal', 'aqua_veil']
  },
  soufflebear: {
    id: 'soufflebear', dexNo: '#052', name: '蓬蓬舒芙蕾熊', enName: 'Soufflebear', speciesGroup: 'bear',
    element: 'fire', subElement: 'grass', baseHp: 94, atk: 27, def: 22, spd: 23,
    isLegendary: true, glowing: true,
    habitat: '在節奏料理累積做出 10 道【三星米其林料理】後受香氣吸引現身・隱藏美食神獸',
    lore: '彷彿剛從烤箱端出、金黃蓬鬆又散發濃郁奶香的奇蹟小熊，頭頂戴著一顆鮮紅多汁的草莓，是所有廚師夢寐以求的守護神！',
    skills: ['caramel_flame_puff', 'strawberry_cream_heal', 'spore_powder', 'solar_roar']
  },
  yuyubun: {
    id: 'yuyubun', dexNo: '#053', name: '鈺鈺兔', enName: 'Yuyubun', speciesGroup: 'rabbit',
    element: 'psychic', subElement: 'grass', baseHp: 102, atk: 27, def: 25, spd: 28,
    isLegendary: true, glowing: true,
    exclusiveTrait: {
      name: '星願守護',
      icon: '🌟',
      desc: '每回合自動回復 10% 體力，且完全免疫所有負面狀態異常！'
    },
    habitat: '完成新手村櫻花樹下【星願少女・小悠】的秘密約定支線後正式加入・專屬傳說神獸',
    lore: '擁有粉白漸層絨毛、兩根繫著閃亮金色星星蝴蝶結的軟萌垂耳與精緻小皇冠，周身飄浮著粉色櫻花花瓣與星光光環的超萌專屬神獸。',
    skills: ['starlight_moon_cannon', 'sweet_miracle_blessing', 'dream_pink_storm', 'moon_heal']
  }
};

const SPECIES_ORDER = [
  'mushroom', 'mushroom_king',
  'chili', 'lava_boar',
  'bubble', 'wave_pig',
  'cloud', 'thunder_cloud',
  'truffle', 'crystal',
  'onsenpig', 'sulfboar', 'magmapig', 'steamhog',
  'acornrel', 'flufflord',
  'dandebun', 'lunabun',
  'chesthog', 'spikeking',
  'shellotter', 'bladeotter',
  'bubbfrog', 'thundtoad',
  'starowl', 'mystowl',
  'echobat', 'amethybat',
  'drillmole', 'gemmole',
  'glowsnail', 'magmasnail',
  'jadebun', 'glidehog', 'frostseal', 'magepig',
  'snowfox', 'aurofox',
  'scarfpeng', 'glaciopeng',
  'honeybear', 'frostbear',
  'flamegriff', 'volticorn', 'jadeturtle', 'starcat',
  'floradeer', 'solaleo', 'zephyhawk', 'genepig',
  'whalepig', 'soufflebear', 'yuyubun'
];
const STARTER_SPECIES = ['mushroom', 'chili', 'bubble', 'cloud'];

// v1.4 ~ v2.9 升級領悟技能對照表（於 Lv.5、Lv.8、Lv.12 自動領悟，超過 4 招可選擇遺忘替換）
const LEVEL_LEARN_SKILLS = {
  mushroom:      { 5: 'toxic_fumes',          8: 'chili_spark',      12: 'onsen_heal' },
  mushroom_king: { 5: 'toxic_fumes',          8: 'chili_spark',      12: 'onsen_heal' },
  chili:         { 5: 'heat_shield',          8: 'lava_jet',         12: 'mud_throw' },
  lava_boar:     { 5: 'heat_shield',          8: 'lava_jet',         12: 'toxic_fumes' },
  bubble:        { 5: 'onsen_heal',           8: 'hot_splash',       12: 'steam_cannon' },
  wave_pig:      { 5: 'onsen_heal',           8: 'hot_splash',       12: 'steam_cannon' },
  cloud:         { 5: 'hot_splash',           8: 'toxic_fumes',      12: 'storm_bolt' },
  thunder_cloud: { 5: 'hot_splash',           8: 'toxic_fumes',      12: 'heat_shield' },
  truffle:       { 5: 'toxic_fumes',          8: 'mud_throw',        12: 'onsen_heal' },
  crystal:       { 5: 'hot_splash',           8: 'heat_shield',      12: 'steam_cannon' },
  onsenpig:      { 5: 'cloud_zap',            8: 'aqua_crown',       12: 'steam_cannon' },
  steamhog:      { 5: 'heat_shield',          8: 'lava_jet',         12: 'tidal_surge' },
  sulfboar:      { 5: 'chili_spark',          8: 'heat_shield',      12: 'lava_jet' },
  magmapig:      { 5: 'mud_throw',            8: 'toxic_fumes',      12: 'magma_charge' },
  acornrel:      { 5: 'amber_dust',           8: 'stone_slam',       12: 'timber_smash' },
  flufflord:     { 5: 'amber_dust',           8: 'stone_slam',       12: 'toxic_fumes' },
  dandebun:      { 5: 'spore_powder',         8: 'thunder_wag',      12: 'moonlight_bolt' },
  lunabun:       { 5: 'spore_powder',         8: 'storm_bolt',       12: 'onsen_heal' },
  chesthog:      { 5: 'toxic_fumes',          8: 'stone_slam',       12: 'thousand_needles' },
  spikeking:     { 5: 'toxic_fumes',          8: 'earth_guard',      12: 'mud_throw' },
  shellotter:    { 5: 'croak_disrupt',        8: 'rapid_slash',      12: 'iaido_torrent' },
  bladeotter:    { 5: 'croak_disrupt',        8: 'thunder_wag',      12: 'earth_guard' },
  bubbfrog:      { 5: 'static_nuzzle',        8: 'onsen_heal',       12: 'thunder_hydro' },
  thundtoad:     { 5: 'onsen_heal',           8: 'steam_cannon',     12: 'thunderbolt_100k' },
  starowl:       { 5: 'supersonic_wave',      8: 'future_sight',     12: 'meteor_impact' },
  mystowl:       { 5: 'supersonic_wave',      8: 'thunderbolt_100k', 12: 'healing_light' },
  echobat:       { 5: 'amber_dust',           8: 'crystal_prism',    12: 'thunderbolt_100k' },
  amethybat:     { 5: 'amber_dust',           8: 'dig_ambush',       12: 'meteor_impact' },
  drillmole:     { 5: 'amber_dust',           8: 'stone_slam',       12: 'gem_smash' },
  gemmole:       { 5: 'crystal_prism',        8: 'iron_counter',     12: 'crystal_resonance' },
  glowsnail:     { 5: 'aqua_veil',            8: 'amber_dust',       12: 'crystal_burn' },
  magmasnail:    { 5: 'glow_slime',           8: 'healing_light',    12: 'gem_smash' },
  jadebun:       { 5: 'spore_powder',         8: 'future_sight',     12: 'meteor_impact' },
  glidehog:      { 5: 'amber_dust',           8: 'thunderbolt_100k', 12: 'timber_smash' },
  frostseal:     { 5: 'powder_snow',          8: 'rapid_slash',      12: 'absolute_zero_cannon' },
  magepig:       { 5: 'crystal_prism',        8: 'future_sight',     12: 'meteor_impact' },
  snowfox:       { 5: 'lullaby_song',         8: 'psybeam_ray',      12: 'aurora_storm' },
  aurofox:       { 5: 'lullaby_song',         8: 'meteor_impact',    12: 'absolute_zero_cannon' },
  scarfpeng:     { 5: 'aurora_breath',        8: 'rapid_slash',      12: 'absolute_zero_cannon' },
  glaciopeng:    { 5: 'aurora_breath',        8: 'steam_cannon',     12: 'aurora_storm' },
  honeybear:     { 5: 'powder_snow',          8: 'earth_barrier',    12: 'grand_earthquake' },
  frostbear:     { 5: 'powder_snow',          8: 'iron_counter',     12: 'absolute_zero_cannon' },
  flamegriff:    { 5: 'amber_dust',           8: 'thunderbolt_100k', 12: 'solar_roar' },
  volticorn:     { 5: 'starlight_ray',        8: 'moon_heal',        12: 'gale_tempest' },
  jadeturtle:    { 5: 'aqua_veil',            8: 'grand_earthquake', 12: 'onsen_heal' },
  starcat:       { 5: 'powder_snow',          8: 'future_sight',     12: 'aurora_storm' },
  floradeer:     { 5: 'healing_light',        8: 'future_sight',     12: 'meteor_impact' },
  solaleo:       { 5: 'amber_dust',           8: 'griffin_flare',    12: 'lava_jet' },
  zephyhawk:     { 5: 'lullaby_song',         8: 'thunderbolt_100k', 12: 'unicorn_horn_bolt' },
  genepig:       { 5: 'earth_barrier',        8: 'steam_cannon',     12: 'aurora_storm' },
  whalepig:      { 5: 'future_sight',         8: 'aurora_breath',    12: 'meteor_impact' },
  soufflebear:   { 5: 'sweet_honey_heal',     8: 'lava_jet',         12: 'spring_blossom_storm' },
  yuyubun:       { 5: 'future_sight',         8: 'spring_blossom_storm', 12: 'meteor_impact' }
};

// v1.2 個體性格系統（5 種可愛性格與能力修正）
const TRAITS_DB = {
  glutton: {
    id: 'glutton', name: '貪吃', icon: '🍖',
    desc: 'HP +15% · 速度 -5%',
    mods: { hp: 1.15, atk: 1.0, def: 1.0, spd: 0.95 }
  },
  grumpy: {
    id: 'grumpy', name: '暴躁', icon: '💢',
    desc: '攻擊 +15% · 防禦 -5%',
    mods: { hp: 1.0, atk: 1.15, def: 0.95, spd: 1.0 }
  },
  timid: {
    id: 'timid', name: '膽小', icon: '🫣',
    desc: '速度 +15% · 攻擊 -5%',
    mods: { hp: 1.0, atk: 0.95, def: 1.0, spd: 1.15 }
  },
  calm: {
    id: 'calm', name: '沉穩', icon: '🍵',
    desc: '防禦 +15% · 速度 -5%',
    mods: { hp: 1.0, atk: 1.0, def: 1.15, spd: 0.95 }
  },
  jolly: {
    id: 'jolly', name: '樂天', icon: '🌈',
    desc: '全能力微幅 +5%',
    mods: { hp: 1.05, atk: 1.05, def: 1.05, spd: 1.05 }
  }
};
const TRAIT_KEYS = Object.keys(TRAITS_DB);

// v1.3 可愛飾品與隨身料理鍋食譜設定
const ACCESSORIES_DB = {
  chef_hat: { id: 'chef_hat', name: '小廚師帽', icon: '👨‍🍳' },
  pink_bow: { id: 'pink_bow', name: '粉色蝴蝶結', icon: '🎀' },
  crown:    { id: 'crown',    name: '小皇冠', icon: '👑' }
};

const RECIPES_DB = [
  {
    id: 'truffle_steak',
    name: '香煎松露排',
    icon: '🥩',
    cost: { wildTruffles: 2 },
    effectDesc: '基礎攻擊力 +2 · 戴上【小廚師帽】',
    accessory: 'chef_hat'
  },
  {
    id: 'berry_soda',
    name: '莓果氣泡飲',
    icon: '🥤',
    cost: { sweetBerries: 2 },
    effectDesc: '基礎速度 +2 · 戴上【粉色蝴蝶結】',
    accessory: 'pink_bow'
  },
  {
    id: 'miracle_stew',
    name: '奇蹟大雜燴',
    icon: '🍲',
    cost: { miracleFruits: 1, wildTruffles: 1 },
    effectDesc: '直接提升 1 級＋回滿血 · 戴上【小皇冠】',
    accessory: 'crown'
  },
  {
    id: 'golden_truffle_souffle',
    name: '黃金松露舒芙蕾',
    icon: '🍮',
    cost: { wildTruffles: 2, sweetBerries: 1 },
    effectDesc: '基礎攻擊 +2、速度 +1 且回復全體力（三星米其林效果翻倍！）',
    accessory: 'chef_hat'
  },
  {
    id: 'berry_honey_pancake',
    name: '莓果蜂蜜鬆餅',
    icon: '🥞',
    cost: { sweetBerries: 2, wildTruffles: 1 },
    effectDesc: '基礎速度 +2、獲得 45 EXP 且回滿體力（三星米其林效果翻倍！）',
    accessory: 'pink_bow'
  },
  {
    id: 'rainbow_jelly_pudding',
    name: '彩虹果凍布丁',
    icon: '🍧',
    cost: { miracleFruits: 1, sweetBerries: 1 },
    effectDesc: '基礎攻擊 +1、速度 +1、升 1 級並淨化回復（三星米其林效果翻倍！）',
    accessory: 'crown'
  }
];

/* =========================================================================
   地圖矩陣與場景設定（新手村 + 秘密果園 + 溫泉鄉 + 橡果森林 + 星光湖畔 + 水晶洞窟 + 極光雪原 + 冠軍神殿）
   ========================================================================= */
const TILE_SIZE = 44;
const MAP_COLS = 22;
const MAP_ROWS = 21;

// 新手村代碼：
// 0草地, 1石板路, 2水池, 3森林樹木, 4治癒泉水, 5花叢草地, 6果樹, 7秘密奇異樹,
// 8果園豐收籃, 9果園花瓣草地, 10發光奇蹟果樹, 11牧場木柵欄草地, 12牧場入口拱門,
// 13技能道場小屋本體, 14技能道場門口地墊, 15溫泉山道出口（前往熔岩溫泉鄉）,
// 22森林小徑入口（位於左側西邊，前往迷霧橡果森林）,
// 29星光湖畔出口（位於下方南側水池旁，前往第五章星光靜謐湖畔）,
// 48冠軍神殿金色階梯（位於最北端治癒泉正上方，集齊7枚徽章可前往最終章冠軍神殿）
const VILLAGE_MAP = [
  [3,3,3,3,3,3,3,48,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
  [3,0,5,0,0,0,1,1,1,0,0,5,0,0,3,3,3,3,3,3,3,3],
  [3,0,13,13,13,0,1,4,1,0,0,0,0,3,3,3,6,6,6,6,3,3],
  [3,5,13,13,13,0,1,1,1,0,0,0,5,0,3,6,9,9,6,9,6,3],
  [3,0,0,14,1,1,1,1,0,0,0,3,0,0,3,9,9,5,9,9,9,3],
  [3,0,0,0,0,5,0,1,0,0,0,0,0,5,3,10,9,9,9,9,9,3],
  [3,0,5,0,0,0,0,1,1,1,0,0,0,0,3,9,5,9,9,9,6,3],
  [3,0,0,0,0,0,0,1,0,1,1,0,0,7,3,9,9,6,9,5,9,3],
  [3,3,0,0,5,0,0,1,0,0,1,0,5,0,3,1,1,1,9,9,9,3],
  [3,11,11,11,11,0,1,1,0,0,1,0,0,0,3,1,9,1,1,8,9,3],
  [3,11,11,11,11,0,1,0,0,2,2,2,0,0,3,9,9,9,1,9,6,3],
  [3,11,11,11,12,1,1,0,2,2,2,2,0,0,3,6,9,5,9,9,9,3],
  [3,0,0,0,0,1,0,0,2,2,2,0,0,5,3,9,9,9,10,5,9,3],
  [3,0,0,3,0,1,0,0,0,2,2,0,0,0,3,9,6,9,9,9,6,3],
  [3,0,5,0,0,1,1,1,0,0,0,0,0,0,3,6,9,9,5,9,9,3],
  [22,1,1,1,1,1,1,1,1,0,0,5,0,0,3,3,6,6,6,6,3,3],
  [3,0,0,5,0,0,0,0,1,1,0,0,0,3,3,3,3,3,3,3,3,3],
  [3,3,0,0,0,0,5,0,0,1,1,1,1,1,1,1,1,1,1,1,1,15],
  [3,0,0,0,0,0,0,0,0,1,1,0,5,0,0,0,3,3,3,3,3,3],
  [3,0,5,0,0,3,0,0,0,0,1,2,2,0,3,3,3,3,3,3,3,3],
  [3,3,3,3,3,3,3,3,3,3,29,3,3,3,3,3,3,3,3,3,3,3]
];

// 第二章「熔岩溫泉鄉 (Lava Spa)」地圖代碼：
// 1石板湯道, 16火山岩壁, 17冒氣藍色溫泉池, 18暖橘火山沙岩草地(可遇敵),
// 19返回新手村入口, 20奇蹟溫泉治癒池, 21奇蹟大湯屋本體,
// 30水晶洞窟入口（位於下方南側，前往第六章水晶地底洞窟）
const LAVA_SPA_MAP = [
  [16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16],
  [16,18,18,16,18,18,18,16,21,21,21,21,21,16,18,18,18,18,16,18,18,16],
  [16,18,17,17,18,18,18,1, 21,21,21,21,21,1, 18,17,17,18,18,18,18,16],
  [16,18,17,17,18,18,18,1, 21,21,21,21,21,1, 18,17,17,18,18,16,18,16],
  [16,18,18,18,18,16,18,1, 1, 1, 1, 1, 1, 1, 18,18,18,18,18,18,18,16],
  [16,16,18,18,18,18,18,1, 18,18,1, 1, 18,18,18,18,16,18,18,17,18,16],
  [16,18,18,17,17,18,18,1, 18,18,1, 18,18,18,17,17,17,18,18,17,18,16],
  [16,18,18,17,17,18,1, 1, 16,18,1, 18,16,18,17,17,17,18,18,18,18,16],
  [16,18,18,18,18,18,1, 18,18,18,1, 18,18,18,18,18,18,18,16,18,18,16],
  [16,18,16,18,18,1, 1, 18,17,17,1, 17,17,18,18,18,16,18,18,18,18,16],
  [16,18,18,18,18,1, 18,18,17,20,1, 17,17,18,18,18,18,18,17,17,18,16],
  [16,18,18,18,18,1, 18,18,17,17,1, 17,17,18,16,18,18,18,17,17,18,16],
  [16,18,17,17,18,1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 18,18,18,18,18,16],
  [16,18,17,17,18,18,18,18,18,1, 18,18,18,18,16,1, 18,18,18,16,18,16],
  [16,18,18,18,18,16,18,18,18,1, 18,18,17,17,18,1, 1, 1, 18,18,18,16],
  [16,18,18,18,18,18,18,16,18,1, 18,18,17,17,18,18,18,1, 18,18,18,16],
  [16,16,18,18,18,1, 1, 1, 1, 1, 18,18,18,18,18,18,18,1, 17,17,18,16],
  [19,1, 1, 1, 1, 1, 18,18,18,18,18,16,18,18,18,18,1, 1, 17,17,18,16],
  [16,16,18,18,18,18,18,16,18,18,18,18,18,18,18,18,1, 18,18,18,18,16],
  [16,18,18,18,16,18,18,18,18,18,18,18,16,18,18,18,1, 18,18,18,18,16],
  [16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,30,16,16,16,16,16]
];

// 第三章「迷霧橡果森林 (Acorn Woods)」地圖代碼：
// 1落葉林道, 24巨型橡樹樹壁(不可通行), 25落葉地毯草叢(可遇敵),
// 26陽光斑駁林間空地(可遇敵/日光光斑), 27林間湧泉治癒池, 28返回新手村東側入口
const ACORN_WOODS_MAP = [
  [24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24],
  [24,25,25,24,26,26,26,24,25,25,25,25,24,25,25,26,26,25,25,25,25,24],
  [24,25,26,24,26,26,26,24,25,25,26,25,25,25,26,26,25,25,24,25,25,24],
  [24,25,26,26,26,26,26,1, 1, 1, 26,25,24,25,25,25,25,24,24,25,25,24],
  [24,24,26,26,1, 1, 1, 1, 25,1, 25,25,24,25,26,26,25,25,25,25,26,24],
  [24,25,26,26,26,26,26,1, 25,1, 1, 1, 1, 1, 26,26,25,24,25,26,26,24],
  [24,25,25,24,26,26,24,1, 25,25,25,24,1, 25,25,25,25,25,25,26,25,24],
  [24,25,25,25,25,25,25,1, 1, 1, 25,25,1, 25,24,25,26,26,25,25,25,24],
  [24,24,25,26,26,25,25,25,24,1, 25,1, 1, 1, 25,25,26,26,25,24,25,24],
  [24,25,25,26,26,25,24,25,25,1, 1, 1, 27,1, 25,25,25,25,25,25,25,24],
  [24,25,25,25,25,25,25,25,25,1, 25,1, 1, 1, 1, 1, 25,24,25,26,25,24],
  [24,25,24,25,25,26,26,25,24,1, 25,25,24,25,25,1, 25,25,25,26,26,24],
  [24,25,25,25,26,26,25,25,25,1, 1, 1, 1, 25,25,1, 25,25,26,26,25,24],
  [24,25,25,25,25,25,25,24,25,25,25,24,1, 25,26,1, 1, 1, 25,25,25,24],
  [24,26,26,25,24,25,25,25,25,26,25,25,1, 25,26,25,24,1, 25,25,24,24],
  [24,26,26,25,25,25,26,26,25,26,25,25,1, 1, 1, 1, 1, 1, 1, 1, 1, 28],
  [24,25,25,25,25,25,26,25,25,25,24,25,25,25,25,24,25,25,25,26,25,24],
  [24,25,24,25,26,26,25,25,24,25,25,25,26,26,25,25,25,26,26,26,25,24],
  [24,25,25,25,26,25,25,25,25,25,25,25,26,26,25,25,25,26,25,25,25,24],
  [24,25,25,25,25,25,24,25,25,25,25,25,25,25,25,25,24,25,25,25,25,24],
  [24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24,24]
];

// 第五章「星光靜謐湖畔 (Starlight Lake)」地圖代碼：
// 1湖畔木棧道, 31靜謐深湖水(不可通行), 32螢火蘆葦草叢(可遇敵),
// 33夜光花草地(可遇敵), 34星光許願泉治癒點, 35返回新手村北側入口,
// 41極光冰晶雪原北側入口（位於上方北邊，前往第七章極光冰晶雪原）
const STARLIGHT_LAKE_MAP = [
  [31,31,31,31,31,31,31,31,31,31,35,31,31,31,31,31,31,41,31,31,31,31],
  [31,33,33,32,32,33,33,1, 1, 1, 1, 1, 1, 33,33,32,32,1, 33,32,33,31],
  [31,33,32,32,32,33,1, 1, 31,31,1, 31,1, 1, 33,32,32,1, 33,32,33,31],
  [31,32,32,33,33,1, 1, 32,31,31,1, 31,31,1, 1, 33,32,1, 33,33,32,31],
  [31,32,33,33,1, 1, 32,32,31,31,1, 31,31,32,1, 1, 33,33,32,32,33,31],
  [31,33,33,1, 1, 32,32,31,31,31,1, 31,31,31,32,1, 1, 32,32,33,33,31],
  [31,33,32,1, 32,32,31,31,31,31,1, 31,31,31,31,32,1, 1, 32,33,33,31],
  [31,32,32,1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 32,32,33,32,31],
  [31,32,33,33,1, 33,32,31,31,31,1, 31,31,31,32,33,1, 33,32,32,32,31],
  [31,33,33,32,1, 1, 1, 31,31,31,1, 31,31,31,32,33,1, 33,33,32,33,31],
  [31,33,32,32,1, 34,1, 31,31,31,1, 31,31,31,31,32,1, 1, 33,33,33,31],
  [31,32,32,33,1, 1, 1, 1, 31,31,1, 31,31,31,32,32,32,1, 32,32,33,31],
  [31,32,33,33,32,32,33,1, 31,31,1, 31,31,32,32,33,33,1, 1, 32,33,31],
  [31,33,33,32,32,33,33,1, 1, 1, 1, 1, 1, 1, 33,33,32,32,1, 33,33,31],
  [31,33,32,32,33,33,32,32,31,31,1, 31,31,1, 33,32,32,33,1, 33,32,31],
  [31,32,32,33,33,32,32,31,31,1, 1, 1, 31,1, 1, 32,32,33,1, 32,32,31],
  [31,32,33,33,32,32,31,31,31,1, 1, 1, 31,31,1, 1, 33,33,1, 32,33,31],
  [31,33,33,32,32,33,33,32,31,1, 1, 1, 31,32,32,1, 1, 33,33,33,33,31],
  [31,33,32,32,33,33,32,32,32,1, 1, 1, 32,32,33,33,1, 1, 32,32,33,31],
  [31,32,33,33,32,32,33,33,32,32,1, 32,32,33,33,32,32,33,33,32,32,31],
  [31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31,31]
];

// 第六章「水晶地底洞窟 (Crystal Cavern)」地圖代碼：
// 1礦石石道, 36幽暗結晶岩壁(不可通行), 37紫晶碎石地(可遇敵),
// 38地底螢光苔蘚區(可遇敵), 39地底靈泉回復點, 40返回熔岩溫泉鄉北側入口
const CRYSTAL_CAVERN_MAP = [
  [36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,40,36,36,36,36,36],
  [36,37,37,38,38,36,38,38,37,37,36,37,37,38,38,1, 1, 1, 37,37,38,36],
  [36,37,38,38,37,36,38,37,37,38,36,37,38,38,1, 1, 37,1, 37,38,38,36],
  [36,38,38,37,37,37,37,37,38,38,38,37,38,1, 1, 37,37,1, 1, 38,37,36],
  [36,38,37,37,36,36,37,38,38,36,38,37,1, 1, 38,38,37,37,1, 37,37,36],
  [36,37,37,36,36,38,38,38,36,36,37,1, 1, 38,38,37,36,37,1, 38,38,36],
  [36,37,38,38,37,37,36,37,37,38,1, 1, 37,37,36,36,36,38,1, 38,37,36],
  [36,38,38,37,37,38,37,37,38,1, 1, 37,37,38,38,37,37,38,1, 37,37,36],
  [36,38,37,37,36,38,38,38,1, 1, 39,1, 38,38,37,37,36,37,1, 37,38,36],
  [36,37,37,36,36,37,37,1, 1, 1, 1, 1, 1, 1, 1, 37,37,38,1, 38,38,36],
  [36,37,38,38,37,37,1, 1, 38,38,1, 37,37,38,1, 1, 38,38,1, 38,37,36],
  [36,38,38,37,37,1, 1, 37,37,38,1, 37,38,38,38,1, 1, 37,1, 37,37,36],
  [36,38,37,37,1, 1, 37,37,36,37,1, 38,38,36,37,37,1, 1, 1, 37,38,36],
  [36,37,37,38,1, 38,38,36,36,37,1, 1, 1, 36,37,38,38,37,37,38,38,36],
  [36,37,38,38,1, 1, 1, 1, 37,37,38,38,1, 1, 1, 38,38,37,37,38,37,36],
  [36,38,38,37,37,1, 1, 1, 37,38,38,37,37,38,1, 1, 37,37,38,38,37,36],
  [36,38,37,37,38,1, 1, 1, 38,38,37,37,38,38,38,1, 1, 38,38,37,37,36],
  [36,37,37,38,38,1, 1, 1, 38,37,37,38,38,37,37,37,1, 37,37,38,38,36],
  [36,37,38,38,37,37,1, 37,37,38,38,37,37,38,38,37,37,37,38,38,37,36],
  [36,38,38,37,37,38,38,38,37,37,38,38,37,37,38,38,37,37,38,37,37,36],
  [36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36,36]
];

// 第七章「極光冰晶雪原 (Aurora Snowfield)」地圖代碼：
// 1雪地石徑, 42冰晶樹／雪松壁(不可通行), 43純白深雪叢(可遇敵),
// 44極光晶雪地(可遇敵), 45極光冰晶治癒湧泉, 46返回星光靜謐湖畔南側入口,
// 47雪原圓頂冰屋(不可通行，門前為第7道館頭目雪莉), 52極光冰晶冰湖(可湖畔尋寶)
const AURORA_SNOWFIELD_MAP = [
  [42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42],
  [42,43,43,44,44,42,44,44,47,47,47,47,47,44,44,42,43,43,44,44,43,42],
  [42,43,44,44,43,42,44,1, 47,47,47,47,47,1, 44,44,43,44,44,43,43,42],
  [42,44,44,43,43,43,1, 1, 47,47,47,47,47,1, 1, 44,44,43,44,44,44,42],
  [42,44,43,43,42,44,1, 1, 1, 1, 1, 1, 1, 1, 44,44,43,1, 44,43,43,42],
  [42,43,43,42,42,44,44,43,1, 43,1, 43,44,1, 43,43,42,1, 43,43,44,42],
  [42,43,44,44,43,43,42,44,1, 43,1, 43,44,1, 43,44,44,1, 44,44,43,42],
  [42,44,44,43,43,44,44,1, 1, 44,1, 44,1, 1, 44,44,43,1, 43,43,43,42],
  [42,44,43,43,42,43,1, 1, 43,44,1, 44,43,1, 1, 43,42,1, 43,44,44,42],
  [42,43,43,42,42,43,1, 44,44,1, 45,1, 44,44,1, 43,43,1, 44,44,43,42],
  [42,43,44,44,43,1, 1, 44,43,1, 1, 1, 43,44,1, 1, 44,1, 44,43,43,42],
  [42,44,44,43,43,1, 43,43,42,1, 43,1, 42,43,43,1, 1, 1, 43,43,44,42],
  [42,44,43,43,1, 1, 43,44,44,1, 1, 1, 44,44,43,43,44,1, 44,44,43,42],
  [42,43,43,44,1, 44,44,42,43,43,1, 43,43,42,44,44,43,1, 43,43,43,42],
  [42,43,44,44,1, 1, 1, 43,43,44,1, 44,43,43,1, 1, 1, 1, 43,44,44,42],
  [42,44,44,43,43,44,1, 44,44,1, 1, 1, 44,44,1, 52,52,1, 44,44,43,42],
  [42,44,43,43,44,44,1, 1, 1, 1, 43,1, 1, 1, 1, 52,52,1, 44,43,43,42],
  [42,43,43,44,44,43,43,44,44,1, 44,44,43,43,44,44,43,1, 43,43,44,42],
  [42,43,44,44,43,43,44,44,43,1, 1, 1, 43,44,44,43,43,1, 43,44,44,42],
  [42,44,44,43,43,44,44,43,43,44,44,43,43,44,44,43,43,1, 44,44,43,42],
  [42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,42,46,42,42,42,42]
];

// v2.9 最終殿堂「Oinklings 冠軍神殿 (Champion Hall)」地圖代碼：
// 1金色紅毯大道, 50大理石金磚地板(可通行), 51聖殿黃金石柱(不可通行), 49返回新手村南側金梯
const CHAMPION_HALL_MAP = [
  [51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51,51],
  [51,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,51],
  [51,50,51,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,50,51,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,50,50,51,50,50,50,1, 1, 1, 1, 1, 50,50,50,50,51,50,50,50,51],
  [51,50,50,50,50,50,50,50,1, 1, 1, 1, 1, 50,50,50,50,50,50,50,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,51,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,51,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,50,50,51,50,50,50,50,1, 1, 1, 50,50,50,50,50,51,50,50,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,51,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,51,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,50,50,51,50,50,50,50,1, 1, 1, 50,50,50,50,50,51,50,50,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,51,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,51,50,51],
  [51,50,50,50,50,50,50,50,50,1, 1, 1, 50,50,50,50,50,50,50,50,50,51],
  [51,50,50,50,50,50,50,50,50,50,1, 50,50,50,50,50,50,50,50,50,50,51],
  [51,51,51,51,51,51,51,51,51,51,49,51,51,51,51,51,51,51,51,51,51,51]
];

const RANCH_BOUNDS = { minTx: 1, maxTx: 4, minTy: 9, maxTy: 11 };
const RANCH_GATE_POS = { tx: 4, ty: 11 };
const DOJO_BOUNDS = { minTx: 2, maxTx: 4, minTy: 2, maxTy: 3 };
const DOJO_DOOR_POS = { tx: 3, ty: 4 };
const CUSTOM_GYM_BOUNDS = { minTx: 12, maxTx: 13, minTy: 1, maxTy: 2 };
const CUSTOM_GYM_DOOR_POS = { tx: 12, ty: 3 };
const SAKURA_TREE_POS = { tx: 11, ty: 4 };
const BOUNTY_BOARD_POS = { tx: 8, ty: 8 };
const ARENA_NPC_POS = { tx: 11, ty: 2 };
const VILLAGE_SPA_EXIT = { tx: 21, ty: 17 };
const SPA_VILLAGE_EXIT = { tx: 0, ty: 17 };
const SPA_HEAL_POS = { tx: 9, ty: 10 };
const VILLAGE_FOREST_EXIT = { tx: 0, ty: 15 };
const FOREST_VILLAGE_EXIT = { tx: 21, ty: 15 };
const FOREST_HEAL_POS = { tx: 12, ty: 9 };
const VILLAGE_LAKE_EXIT = { tx: 10, ty: 20 };
const LAKE_VILLAGE_EXIT = { tx: 10, ty: 0 };
const LAKE_HEAL_POS = { tx: 5, ty: 10 };
const SPA_CAVERN_EXIT = { tx: 16, ty: 20 };
const CAVERN_SPA_EXIT = { tx: 16, ty: 0 };
const CAVERN_HEAL_POS = { tx: 10, ty: 8 };
const LAKE_SNOW_EXIT = { tx: 17, ty: 0 };
const SNOW_LAKE_EXIT = { tx: 17, ty: 20 };
const SNOW_HEAL_POS = { tx: 10, ty: 9 };
const VILLAGE_CHAMPION_EXIT = { tx: 7, ty: 0 };
const CHAMPION_VILLAGE_EXIT = { tx: 10, ty: 20 };

const BOBBI_POS = { tx: 19, ty: 4 };
const AMEI_POS = { tx: 11, ty: 4 };
const LEO_POS = { tx: 5, ty: 4 };
const AHAI_POS = { tx: 10, ty: 15 };
const PROF_POS = { tx: 6, ty: 15 };
const SHERRY_POS = { tx: 10, ty: 4 };
const CHAMPION_THRONE_POS = { tx: 10, ty: 5 };
const BATHHOUSE_BOUNDS = { minTx: 8, maxTx: 12, minTy: 1, maxTy: 3 };
const IGLOO_BOUNDS = { minTx: 8, maxTx: 12, minTy: 1, maxTy: 3 };

// 第 3 位道館頭目「森林管理員・里歐」王牌陣容（Lv.14 三打三）
const LEO_BOSS_TEAM = [
  { speciesId: 'flufflord', level: 14 },
  { speciesId: 'lunabun',   level: 14 },
  { speciesId: 'spikeking', level: 14 }
];

// 第 5 位道館頭目「湖畔尋寶客・阿海」王牌陣容（Lv.15 三打三）
const AHAI_BOSS_TEAM = [
  { speciesId: 'bladeotter', level: 15 },
  { speciesId: 'thundtoad',  level: 15 },
  { speciesId: 'mystowl',    level: 15 }
];

// 第 6 位道館頭目「地底考古學家・博士」王牌陣容（Lv.16 三打三）
const PROF_BOSS_TEAM = [
  { speciesId: 'amethybat',  level: 16 },
  { speciesId: 'gemmole',    level: 16 },
  { speciesId: 'magmasnail', level: 16 }
];

// 第 7 位道館頭目「極光守護者・雪莉」王牌陣容（Lv.18 三打三）
const SHERRY_BOSS_TEAM = [
  { speciesId: 'aurofox',    level: 18 },
  { speciesId: 'glaciopeng', level: 18 },
  { speciesId: 'frostbear',  level: 18 }
];

// v2.8 四大季節傳說神獸祭壇（集齊 7 枚徽章後於各地隱藏祭壇現身）
const LEGENDARY_ALTARS = [
  {
    key: 'spring',
    season: '春',
    speciesId: 'floradeer',
    map: 'acorn_woods',
    tx: 2,
    ty: 18,
    level: 20,
    altarName: '春之花神祭壇',
    color: '#FF9EBB',
    desc: '迷霧橡果森林深處的花瓣祭壇正散發著春日神聖微光！'
  },
  {
    key: 'summer',
    season: '夏',
    speciesId: 'solaleo',
    map: 'lava_spa',
    tx: 19,
    ty: 2,
    level: 20,
    altarName: '夏之火山頂祭壇',
    color: '#FF7B47',
    desc: '熔岩溫泉火山頂祭壇燃起金色太陽聖火，傳說炎獅王在此守候！'
  },
  {
    key: 'autumn',
    season: '秋',
    speciesId: 'zephyhawk',
    map: 'starlight_lake',
    tx: 2,
    ty: 18,
    level: 20,
    altarName: '秋之星光高塔',
    color: '#FFD166',
    desc: '星光湖畔的古老高塔迴盪著秋風長鳴，神鷹的雙眼閃耀金光！'
  },
  {
    key: 'winter',
    season: '冬',
    speciesId: 'genepig',
    map: 'aurora_snowfield',
    tx: 18,
    ty: 4,
    level: 20,
    altarName: '冬之冰湖神殿',
    color: '#7CE0F4',
    desc: '極光雪原冰湖神殿的晶瑩世界樹發出共鳴，冬之創世玄武豬現身了！'
  }
];

// v2.9 「Oinklings 冠軍聯盟」連續挑戰（4 位屬性天王 + 神秘總冠軍，無中途免費補血）
const CHAMPION_LEAGUE_STAGES = [
  {
    id: 'e4_1',
    title: '第一天王・森羅導師 芙蘿拉',
    subtitle: '草與水翠綠之試煉',
    npcKind: 'leo',
    intro: '能集齊七枚大師徽章踏入冠軍神殿，實力不容小覷！先接下我森羅翠綠之陣的洗禮吧！',
    team: [
      { speciesId: 'jadebun',    level: 19 },
      { speciesId: 'flufflord',  level: 19 },
      { speciesId: 'jadeturtle', level: 19 }
    ]
  },
  {
    id: 'e4_2',
    title: '第二天王・熾雷武將 凱炎',
    subtitle: '烈焰與雷霆之試煉',
    npcKind: 'amei',
    intro: '哈哈！熱血沸騰起來了嗎？面對烈焰獅鷲與雷霆獨角獸的猛攻，千萬別眨眼喔！',
    team: [
      { speciesId: 'steamhog',   level: 19 },
      { speciesId: 'flamegriff', level: 19 },
      { speciesId: 'volticorn',  level: 19 }
    ]
  },
  {
    id: 'e4_3',
    title: '第三天王・星夢占卜師 露娜',
    subtitle: '超能與幻夢之試煉',
    npcKind: 'prof',
    intro: '命運的星盤早已映照出你的到來……讓我看看你的夥伴能否看破星辰幻夢的陷阱吧。',
    team: [
      { speciesId: 'magepig', level: 19 },
      { speciesId: 'mystowl', level: 19 },
      { speciesId: 'starcat', level: 19 }
    ]
  },
  {
    id: 'e4_4',
    title: '第四天王・極光劍豪 雷恩',
    subtitle: '極寒與結晶之試煉',
    npcKind: 'sherry',
    intro: '我是最後一道防線！唯有突破極光風暴與絕對零度的考驗，才有資格站到總冠軍面前！',
    team: [
      { speciesId: 'frostseal',  level: 19 },
      { speciesId: 'magmasnail', level: 19 },
      { speciesId: 'frostbear',  level: 19 }
    ]
  },
  {
    id: 'champion',
    title: '👑 神秘總冠軍・阿爾法大師',
    subtitle: '四季神獸與創世巔峰戰',
    npcKind: 'champion',
    intro: '恭喜你連破四大天王！我便是《Oinklings》聯盟神秘總冠軍！就讓傳說中的四季神獸見證你與夥伴之間真正的羈絆吧！！',
    team: [
      { speciesId: 'floradeer', level: 20 },
      { speciesId: 'solaleo',   level: 20 },
      { speciesId: 'genepig',   level: 20 }
    ]
  }
];

const MIRACLE_TREES = [
  { key: '15,5', tx: 15, ty: 5 },
  { key: '18,12', tx: 18, ty: 12 }
];

const VILLAGE_LAMPS = [
  { x: 6 * TILE_SIZE - 2,  y: 3 * TILE_SIZE - 4 },
  { x: 10 * TILE_SIZE + 4, y: 6 * TILE_SIZE - 4 },
  { x: 5 * TILE_SIZE + 4,  y: 10 * TILE_SIZE + 28 },
  { x: 8 * TILE_SIZE + 4,  y: 13 * TILE_SIZE + 8 },
  { x: 15 * TILE_SIZE + 2, y: 7 * TILE_SIZE + 24 },
  { x: 18 * TILE_SIZE + 4, y: 8 * TILE_SIZE - 2 },
  { x: 14 * TILE_SIZE + 4, y: 17 * TILE_SIZE - 4 },
  { x: 2 * TILE_SIZE + 12, y: 15 * TILE_SIZE - 4 }
];

const SPA_LAMPS = [
  { x: 7 * TILE_SIZE + 10,  y: 4 * TILE_SIZE + 12 },
  { x: 13 * TILE_SIZE + 34, y: 4 * TILE_SIZE + 12 },
  { x: 10 * TILE_SIZE + 22, y: 12 * TILE_SIZE - 4 },
  { x: 5 * TILE_SIZE + 6,   y: 12 * TILE_SIZE - 4 },
  { x: 15 * TILE_SIZE + 36, y: 12 * TILE_SIZE - 4 },
  { x: 2 * TILE_SIZE + 12,  y: 17 * TILE_SIZE - 4 }
];

const LAKE_LANTERNS = [
  { x: 10 * TILE_SIZE + 22, y: 1 * TILE_SIZE + 6 },
  { x: 10 * TILE_SIZE + 22, y: 7 * TILE_SIZE + 8 },
  { x: 4 * TILE_SIZE + 14,  y: 10 * TILE_SIZE + 6 },
  { x: 10 * TILE_SIZE + 22, y: 13 * TILE_SIZE + 8 },
  { x: 9 * TILE_SIZE + 6,   y: 15 * TILE_SIZE + 10 },
  { x: 11 * TILE_SIZE + 36, y: 15 * TILE_SIZE + 10 }
];

const SNOW_LANTERNS = [
  { x: 7 * TILE_SIZE + 16,  y: 4 * TILE_SIZE + 12 },
  { x: 13 * TILE_SIZE + 28, y: 4 * TILE_SIZE + 12 },
  { x: 10 * TILE_SIZE + 22, y: 8 * TILE_SIZE + 10 },
  { x: 17 * TILE_SIZE + 22, y: 12 * TILE_SIZE + 10 },
  { x: 17 * TILE_SIZE + 22, y: 18 * TILE_SIZE + 10 }
];

const CAVERN_CRYSTAL_NODES = [
  { x: 16 * TILE_SIZE + 22, y: 1 * TILE_SIZE + 12,  color: '#D58BFF', r: 58 },
  { x: 10 * TILE_SIZE + 22, y: 8 * TILE_SIZE + 22,  color: '#6CF2FF', r: 78 },
  { x: 5 * TILE_SIZE + 18,  y: 11 * TILE_SIZE + 18, color: '#D58BFF', r: 64 },
  { x: 15 * TILE_SIZE + 22, y: 13 * TILE_SIZE + 18, color: '#7CFFCB', r: 62 },
  { x: 6 * TILE_SIZE + 22,  y: 15 * TILE_SIZE + 22, color: '#FFB870', r: 84 }
];

const FOREST_SUNBEAMS = [
  { x: 5 * TILE_SIZE + 22,  y: 4 * TILE_SIZE + 22,  r: 92 },
  { x: 15 * TILE_SIZE + 22, y: 4 * TILE_SIZE + 22,  r: 74 },
  { x: 12 * TILE_SIZE + 22, y: 9 * TILE_SIZE + 22,  r: 82 },
  { x: 4 * TILE_SIZE + 22,  y: 9 * TILE_SIZE + 22,  r: 70 },
  { x: 18 * TILE_SIZE + 22, y: 12 * TILE_SIZE + 22, r: 78 },
  { x: 6 * TILE_SIZE + 22,  y: 15 * TILE_SIZE + 22, r: 80 },
  { x: 13 * TILE_SIZE + 22, y: 18 * TILE_SIZE + 22, r: 72 }
];

const FIREFLIES = Array.from({ length: 28 }, (_, i) => {
  const inOrchard = i >= 18;
  const tx = inOrchard ? (15 + (i * 3) % 6) : (1 + (i * 5) % 13);
  const ty = inOrchard ? (3 + (i * 4) % 11) : (2 + (i * 7) % 17);
  return {
    baseX: tx * TILE_SIZE + 22,
    baseY: ty * TILE_SIZE + 22,
    phase: i * 0.9,
    speed: 0.7 + (i % 5) * 0.18,
    ampX: 14 + (i % 4) * 6,
    ampY: 10 + (i % 3) * 5
  };
});

const SPA_EMBERS = Array.from({ length: 24 }, (_, i) => {
  const tx = 1 + (i * 5) % 20;
  const ty = 2 + (i * 7) % 17;
  return {
    baseX: tx * TILE_SIZE + 22,
    baseY: ty * TILE_SIZE + 22,
    phase: i * 1.15,
    speed: 0.65 + (i % 4) * 0.2,
    ampX: 12 + (i % 3) * 6,
    ampY: 12 + (i % 4) * 4
  };
});

const FOREST_MOTES = Array.from({ length: 26 }, (_, i) => {
  const tx = 1 + (i * 5) % 20;
  const ty = 1 + (i * 7) % 19;
  return {
    baseX: tx * TILE_SIZE + 22,
    baseY: ty * TILE_SIZE + 22,
    phase: i * 0.85,
    speed: 0.55 + (i % 4) * 0.16,
    ampX: 16 + (i % 3) * 6,
    ampY: 11 + (i % 4) * 4
  };
});

const LAKE_STARLIGHTS = Array.from({ length: 26 }, (_, i) => {
  const tx = 1 + (i * 5) % 20;
  const ty = 1 + (i * 7) % 19;
  return {
    baseX: tx * TILE_SIZE + 22,
    baseY: ty * TILE_SIZE + 22,
    phase: i * 0.95,
    speed: 0.6 + (i % 4) * 0.18,
    ampX: 14 + (i % 3) * 5,
    ampY: 10 + (i % 4) * 4
  };
});

const CAVERN_SPARKLES = Array.from({ length: 28 }, (_, i) => {
  const tx = 1 + (i * 5) % 20;
  const ty = 1 + (i * 7) % 19;
  return {
    baseX: tx * TILE_SIZE + 22,
    baseY: ty * TILE_SIZE + 22,
    phase: i * 1.05,
    speed: 0.75 + (i % 5) * 0.15,
    ampX: 12 + (i % 3) * 5,
    ampY: 12 + (i % 4) * 4
  };
});

const SNOW_FLAKES = Array.from({ length: 34 }, (_, i) => {
  const tx = 1 + (i * 5) % 20;
  const ty = 1 + (i * 7) % 19;
  return {
    baseX: tx * TILE_SIZE + 22,
    baseY: ty * TILE_SIZE + 22,
    phase: i * 0.75,
    speed: 0.7 + (i % 4) * 0.22,
    ampX: 18 + (i % 4) * 5,
    ampY: 14 + (i % 3) * 6,
    size: 1.8 + (i % 3) * 0.8
  };
});

const WILD_SPAWN_ZONES = [
  { speciesId: 'mushroom', homeTx: 2,  homeTy: 6,  level: 2 },
  { speciesId: 'chili',    homeTx: 12, homeTy: 6,  level: 3 },
  { speciesId: 'bubble',   homeTx: 12, homeTy: 14, level: 3 },
  { speciesId: 'cloud',    homeTx: 3,  homeTy: 17, level: 4 },
  { speciesId: 'crystal',  homeTx: 9,  homeTy: 16, level: 4, nightOnly: true },
  { speciesId: 'crystal',  homeTx: 10, homeTy: 4,  level: 4, nightOnly: true },
  { speciesId: 'truffle',  homeTx: 16, homeTy: 6,  level: 6, orchardZone: true },
  { speciesId: 'crystal',  homeTx: 17, homeTy: 12, level: 7, orchardZone: true },
  { speciesId: 'truffle',  homeTx: 19, homeTy: 11, level: 8, orchardZone: true }
];

const SPA_WILD_SPAWN_ZONES = [
  { speciesId: 'onsenpig',   homeTx: 3,  homeTy: 5,  level: 9 },
  { speciesId: 'sulfboar',   homeTx: 16, homeTy: 4,  level: 10 },
  { speciesId: 'magmapig',   homeTx: 14, homeTy: 8,  level: 10 },
  { speciesId: 'onsenpig',   homeTx: 17, homeTy: 14, level: 10 },
  { speciesId: 'lava_boar',  homeTx: 6,  homeTy: 15, level: 11 },
  { speciesId: 'magmapig',   homeTx: 13, homeTy: 17, level: 11 },
  { speciesId: 'flamegriff', homeTx: 18, homeTy: 19, level: 14 },
  { speciesId: 'crystal',    homeTx: 19, homeTy: 9,  level: 10, nightOnly: true }
];

const FOREST_WILD_SPAWN_ZONES = [
  { speciesId: 'acornrel',   homeTx: 15, homeTy: 4,  level: 11 },
  { speciesId: 'dandebun',   homeTx: 18, homeTy: 7,  level: 12 },
  { speciesId: 'chesthog',   homeTx: 14, homeTy: 12, level: 12 },
  { speciesId: 'acornrel',   homeTx: 4,  homeTy: 10, level: 12 },
  { speciesId: 'dandebun',   homeTx: 5,  homeTy: 15, level: 13 },
  { speciesId: 'chesthog',   homeTx: 17, homeTy: 17, level: 13 },
  { speciesId: 'jadeturtle', homeTx: 4,  homeTy: 18, level: 15 },
  { speciesId: 'truffle',    homeTx: 10, homeTy: 2,  level: 12 }
];

const LAKE_WILD_SPAWN_ZONES = [
  { speciesId: 'shellotter', homeTx: 5,  homeTy: 3,  level: 13 },
  { speciesId: 'bubbfrog',   homeTx: 16, homeTy: 4,  level: 13 },
  { speciesId: 'shellotter', homeTx: 4,  homeTy: 13, level: 14 },
  { speciesId: 'bubbfrog',   homeTx: 16, homeTy: 13, level: 14 },
  { speciesId: 'starowl',    homeTx: 3,  homeTy: 7,  level: 14, nightOnly: true },
  { speciesId: 'starowl',    homeTx: 18, homeTy: 9,  level: 14, nightOnly: true },
  { speciesId: 'starowl',    homeTx: 6,  homeTy: 18, level: 15, nightOnly: true },
  { speciesId: 'volticorn',  homeTx: 15, homeTy: 18, level: 16 }
];

const CAVERN_WILD_SPAWN_ZONES = [
  { speciesId: 'echobat',   homeTx: 14, homeTy: 3,  level: 14 },
  { speciesId: 'drillmole', homeTx: 7,  homeTy: 5,  level: 14 },
  { speciesId: 'glowsnail', homeTx: 4,  homeTy: 10, level: 14 },
  { speciesId: 'echobat',   homeTx: 18, homeTy: 10, level: 15 },
  { speciesId: 'drillmole', homeTx: 13, homeTy: 15, level: 15 },
  { speciesId: 'glowsnail', homeTx: 11, homeTy: 17, level: 15 },
  { speciesId: 'starcat',   homeTx: 16, homeTy: 15, level: 16, nightOnly: true },
  { speciesId: 'crystal',   homeTx: 3,  homeTy: 15, level: 14 }
];

const SNOW_WILD_SPAWN_ZONES = [
  { speciesId: 'snowfox',   homeTx: 4,  homeTy: 7,  level: 15 },
  { speciesId: 'scarfpeng', homeTx: 14, homeTy: 6,  level: 15 },
  { speciesId: 'honeybear', homeTx: 4,  homeTy: 13, level: 16 },
  { speciesId: 'snowfox',   homeTx: 15, homeTy: 11, level: 16 },
  { speciesId: 'scarfpeng', homeTx: 8,  homeTy: 17, level: 16 },
  { speciesId: 'honeybear', homeTx: 13, homeTy: 17, level: 17 },
  { speciesId: 'starcat',   homeTx: 3,  homeTy: 18, level: 17, nightOnly: true }
];

/* =========================================================================
   v4.0「奇幻生活與驚喜冒險」系統資料
   ========================================================================= */
const EXPEDITION_ROUTES_ORDER = ['sunlit_grove', 'sunken_ship', 'volcano_truffle', 'aurora_peaks'];
const EXPEDITION_ROUTES_DB = {
  sunlit_grove: {
    id: 'sunlit_grove',
    name: '陽光樹林野餐探險',
    icon: '🌳',
    durationSec: 1800, // 30 分鐘
    durationLabel: '30 分鐘',
    rewardPreview: '🫐 香甜漿果×3 · 🌰 野生松露×2 · EXP +45',
    xp: 45,
    rewards: { sweetBerries: 3, wildTruffles: 2 },
    stoneChance: 0.20,
    diaryTag: 'grove'
  },
  sunken_ship: {
    id: 'sunken_ship',
    name: '探索深海沉船寶庫',
    icon: '⚓',
    durationSec: 3600, // 1 小時
    durationLabel: '1 小時',
    rewardPreview: '🍙 香甜松露×3 · 🌟 奇蹟果實×1 · 💎 50%進化石 · EXP +75',
    xp: 75,
    rewards: { truffles: 3, miracleFruits: 1 },
    stoneChance: 0.50,
    diaryTag: 'ship'
  },
  volcano_truffle: {
    id: 'volcano_truffle',
    name: '挖掘火山松露秘境',
    icon: '🌋',
    durationSec: 7200, // 2 小時
    durationLabel: '2 小時',
    rewardPreview: '🌰 野生松露×4 · 🍄 黃金松露×1 · 💎 80%進化石 · EXP +115',
    xp: 115,
    rewards: { wildTruffles: 4, goldTruffle: 1 },
    stoneChance: 0.80,
    diaryTag: 'volcano'
  },
  aurora_peaks: {
    id: 'aurora_peaks',
    name: '極光雪嶺尋星之旅',
    icon: '🌠',
    durationSec: 14400, // 4 小時
    durationLabel: '4 小時',
    rewardPreview: '🌟 奇蹟果實×2 · 🌸 閃光香薰×1 · 💎 必得進化石 · EXP +180',
    xp: 180,
    rewards: { miracleFruits: 2, shinyIncense: 1 },
    stoneChance: 1.0,
    diaryTag: 'aurora'
  }
};

const EXPEDITION_DIARY_TEMPLATES = {
  common: [
    '{name} 在路上打了一個響亮的大噴嚏，意外震落滿樹的香甜漿果！',
    '{name} 把圓滾滾的松露當成保齡球滾出去，結果撞開了藏寶樹洞！',
    '{name} 乘著熱氣球在雲端打瞌睡，做夢時差點把雲朵咬下一大口。',
    '{name} 看見自己的影子以為是新朋友，熱情地原地轉了五圈！',
    '{name} 偷偷把零食藏在背包最深處，還好出發前有記得帶上水壺。'
  ],
  grove: [
    '{name} 在樹林草坪舉辦了一場熱鬧的小豬野餐會，連松鼠都跑來湊熱鬧！',
    '{name} 聞著松露香氣一路挖呀挖，挖出了一整籃新鮮果實！'
  ],
  ship: [
    '{name} 在神秘沉船甲板上跳起踢踏舞，意外從船長木箱踢出一串亮晶晶的發光珍珠！',
    '{name} 戴上生鏽的船長望遠鏡，結果裡面飛出一顆閃閃發光的果實！'
  ],
  volcano: [
    '{name} 在滾燙岩石旁用小蹄子精準定位，一鏟挖出閃耀金光的傳說松露！',
    '{name} 趁著火山微風順便把午餐烤得香噴噴，隊友們一致給了五星好評！'
  ],
  aurora: [
    '{name} 對著極光許下願望，天上真的飄落了一顆晶瑩剔透的元素進化石！',
    '{name} 在雪地上滾成一顆可愛大雪球，滾到終點時身上黏滿了星光粉塵！'
  ]
};

const RACCOON_SHOP_ITEMS = [
  {
    id: 'giant_potion',
    name: '巨大化藥水',
    icon: '🧪',
    cost: { wildTruffles: 4, goldTruffle: 0 },
    desc: '讓指定夥伴體型永久變大 1.3 倍！無論在戰鬥舞台或地圖上散步都霸氣可愛！'
  },
  {
    id: 'rainbow_dye',
    name: '彩虹染色劑',
    icon: '🎨',
    cost: { wildTruffles: 3, goldTruffle: 0 },
    desc: '神奇植物萃取染料！隨機變換指定夥伴的身體主色調，打造專屬異彩造型！'
  },
  {
    id: 'mystery_egg',
    name: '神秘未鑑定蛋',
    icon: '🥚',
    cost: { wildTruffles: 5, goldTruffle: 1 },
    desc: '來歷成謎的斑點奇蹟蛋！買下後立刻現場孵化出高資質（能力強化＋15%閃光率）的稀有夥伴！'
  }
];

const RACCOON_EGG_POOL = [
  'truffle', 'crystal', 'acornrel', 'dandebun', 'chesthog',
  'shellotter', 'bubbfrog', 'starowl', 'echobat', 'drillmole',
  'glowsnail', 'snowfox', 'scarfpeng', 'honeybear',
  'flamegriff', 'volticorn', 'jadeturtle', 'starcat'
];

const RACCOON_SPAWN_POINTS = {
  village:          [ { tx: 2, ty: 17 }, { tx: 11, ty: 17 }, { tx: 1, ty: 6 }, { tx: 12, ty: 2 } ],
  lava_spa:         [ { tx: 2, ty: 1 },  { tx: 19, ty: 2 },  { tx: 2, ty: 18 }, { tx: 19, ty: 18 } ],
  acorn_woods:      [ { tx: 2, ty: 2 },  { tx: 19, ty: 2 },  { tx: 2, ty: 18 }, { tx: 19, ty: 18 } ],
  starlight_lake:   [ { tx: 2, ty: 2 },  { tx: 19, ty: 2 },  { tx: 2, ty: 18 }, { tx: 19, ty: 18 } ],
  crystal_cavern:   [ { tx: 2, ty: 2 },  { tx: 19, ty: 2 },  { tx: 2, ty: 18 }, { tx: 19, ty: 18 } ],
  aurora_snowfield: [ { tx: 2, ty: 2 },  { tx: 19, ty: 2 },  { tx: 2, ty: 18 }, { tx: 19, ty: 18 } ]
};

const WILD_SPECIAL_ACTIONS = {
  eat_berry:   { id: 'eat_berry',   icon: '🍓', label: '抱果子吃' },
  blow_bubble: { id: 'blow_bubble', icon: '🫧', label: '吹大泡泡' },
  nap_sleep:   { id: 'nap_sleep',   icon: '💤', label: '打瞌睡' }
};
const WILD_SPECIAL_ACTION_KEYS = Object.keys(WILD_SPECIAL_ACTIONS);

/* =========================================================================
   v4.5「牧場狂歡與創意競技」系統資料
   ========================================================================= */
const DIY_SALON_COLORS = [
  { id: 'pink',   label: '草莓粉', hex: '#FF5D8F' },
  { id: 'gold',   label: '奶油金', hex: '#FFB703' },
  { id: 'sky',    label: '晴空藍', hex: '#38B6FF' },
  { id: 'mint',   label: '薄荷紫', hex: '#8E5CC9' }
];

const RACE_NPC_POOL = [
  { speciesId: 'dandebun',  name: '棉尾小閃', baseSpd: 14, trait: 'timid' },
  { speciesId: 'acornrel',  name: '松果快腿', baseSpd: 15, trait: 'jolly' },
  { speciesId: 'chili',     name: '辣辣衝鋒', baseSpd: 13, trait: 'grumpy' },
  { speciesId: 'shellotter',name: '浪花水手', baseSpd: 14, trait: 'calm' },
  { speciesId: 'snowfox',   name: '雪球疾風', baseSpd: 16, trait: 'timid' },
  { speciesId: 'mushroom',  name: '菇菇跑手', baseSpd: 12, trait: 'glutton' }
];

const ARENA_TIERS_DB = [
  {
    id: 'rookie_duo',
    name: '新星雙打組',
    subtitle: 'Lv.10 · 草火雙重奏',
    level: 10,
    enemies: [
      { speciesId: 'mushroom_king', level: 10 },
      { speciesId: 'lava_boar',     level: 10 }
    ],
    rewardDesc: '🌰 野生松露×2 · EXP +70'
  },
  {
    id: 'storm_duo',
    name: '激流電光組',
    subtitle: 'Lv.14 · 水電連攜試煉',
    level: 14,
    enemies: [
      { speciesId: 'bladeotter', level: 14 },
      { speciesId: 'thundtoad',  level: 14 }
    ],
    rewardDesc: '🌰 野生松露×3 · 🌟 奇蹟果實×1 · EXP +115'
  },
  {
    id: 'legend_duo',
    name: '極光幻夢王牌組',
    subtitle: 'Lv.18 · 冰晶與星辰巔峰雙打',
    level: 18,
    enemies: [
      { speciesId: 'aurofox',    level: 18 },
      { speciesId: 'flamegriff', level: 18 }
    ],
    rewardDesc: '🍄 黃金松露×1 · 🌟 奇蹟果實×1 · 🌸 閃光香薰×1 · EXP +175'
  }
];

const UNISON_COMBOS_DB = [
  {
    id: 'overload_thunder_fire',
    name: '超載雷火砲',
    icon: '⚡🔥',
    condType: 'elements',
    pair: ['fire', 'electric'],
    element: 'fire',
    power: 42,
    flashColor: 'rgba(255, 165, 55, 0.78)',
    desc: '火系＋電系聯手！雙重高壓雷火光束轟炸全體敵人並附帶【麻痺】！',
    inflictStatus: 'paralyzed'
  },
  {
    id: 'life_verdant_symphony',
    name: '生命森羅萬象',
    icon: '🌿💧',
    condType: 'elements',
    pair: ['grass', 'water'],
    element: 'grass',
    power: 36,
    healAllyPct: 0.32,
    flashColor: 'rgba(95, 235, 165, 0.75)',
    desc: '草系＋水系聯手！綻放神聖森羅生機，重創全體敵人並為我方回復 32% HP！'
  },
  {
    id: 'piggy_bunny_bounce',
    name: '彈跳重壓',
    icon: '🐷🐰',
    condType: 'groups',
    pair: ['pig', 'rabbit'],
    element: 'earth',
    power: 44,
    flashColor: 'rgba(255, 175, 210, 0.75)',
    desc: '豬豬＋兔子聯手！高空雙人合體旋轉彈跳重壓全體敵陣！'
  },
  {
    id: 'aurora_star_prison',
    name: '極光星辰封',
    icon: '❄️🔮',
    condType: 'elements',
    pair: ['ice', 'psychic'],
    element: 'ice',
    power: 41,
    inflictStatus: 'frost',
    flashColor: 'rgba(130, 235, 255, 0.78)',
    desc: '冰系＋超能系聯手！凍結星海光束席捲全場並附加【寒霜】！'
  },
  {
    id: 'magma_meteor_slam',
    name: '熔岩隕石爆',
    icon: '🌋🪨',
    condType: 'elements',
    pair: ['fire', 'earth'],
    element: 'fire',
    power: 43,
    inflictStatus: 'flammable',
    flashColor: 'rgba(255, 115, 70, 0.78)',
    desc: '火系＋土系聯手！召喚熾熱地心隕石連環撞擊敵陣！'
  },
  {
    id: 'miracle_duo_rush',
    name: '奇蹟雙星合擊',
    icon: '✨💫',
    condType: 'any',
    element: 'electric',
    power: 34,
    healAllyPct: 0.14,
    flashColor: 'rgba(255, 230, 120, 0.72)',
    desc: '任意雙人默契聯手！同步衝刺發動全場雙重撞擊並小幅振奮回復！'
  }
];

/* =========================================================================
   v5.0.1「湖底奇幻寶物圖鑑與夢幻甜點」系統資料（12 種湖畔寶物水結晶 ＋ 3 位村民支線）
   ========================================================================= */
const FISH_ORDER = [
  'star_droplet',
  'crystal_shell',
  'moonstone_shard',
  'star_bottle',
  'rainbow_water_fruit',
  'lotus_dew_gem',
  'glow_pearl',
  'frost_crystal_core',
  'aurora_prism',
  'snow_sapphire',
  'ancient_gold_truffle',
  'ancient_chest'
];

const FISH_DB = {
  star_droplet: {
    id: 'star_droplet', name: '星光水滴晶', icon: '💧', water: 'lake', rarity: '普通', weight: 15,
    color: '#72EFDD', lore: '凝結了星光湖畔夜露的清澈水結晶，純作收藏與蝴蝶結飾品鑲嵌材料，不能食用喔！'
  },
  crystal_shell: {
    id: 'crystal_shell', name: '水晶貝殼', icon: '🐚', water: 'both', rarity: '普通', weight: 15,
    color: '#F5D0FE', lore: '湖底自然礦化而成的半透明空殼寶物，純粹作為飾品雕刻與風鈴收藏材料，不當食物。'
  },
  moonstone_shard: {
    id: 'moonstone_shard', name: '月光石碎片', icon: '🌙', water: 'lake', rarity: '普通', weight: 14,
    color: '#9CC8FF', lore: '吸收月華而散發柔白微光的湖底礦石碎片，磨成小吊墜戴在夥伴身上超可愛！'
  },
  star_bottle: {
    id: 'star_bottle', name: '星光漂流瓶', icon: '🍾', water: 'both', rarity: '稀有', weight: 12,
    color: '#FFE082', lore: '裝著閃亮星砂與古老祝福紙條的玻璃瓶，是湖畔最受歡迎的夢幻紀念收藏品！'
  },
  rainbow_water_fruit: {
    id: 'rainbow_water_fruit', name: '彩虹水滴果', icon: '🌈', water: 'lake', rarity: '稀有', weight: 11,
    color: '#FF85A1', lore: '晶瑩剔透如彩虹玻璃珠般的湖畔結晶果實，純供觀賞與茶具點綴裝飾，梅婆一直想收藏！'
  },
  lotus_dew_gem: {
    id: 'lotus_dew_gem', name: '睡蓮露珠石', icon: '🪷', water: 'lake', rarity: '珍稀', weight: 9,
    color: '#FF9EBB', lore: '晨曦時凝結在湖面睡蓮上的結晶寶石，據說是製作小皇冠飾品最頂級的鑲嵌材料。'
  },
  glow_pearl: {
    id: 'glow_pearl', name: '發光珍珠', icon: '🔮', water: 'both', rarity: '超稀有', weight: 7,
    color: '#E0AAFF', lore: '圓潤無瑕、在夜裡會自行散發溫柔月光的奇幻珍珠，是深海珍珠鯨豬最愛頂在頭上的寶貝！'
  },
  frost_crystal_core: {
    id: 'frost_crystal_core', name: '霜結晶寶石', icon: '🧊', water: 'snow', rarity: '普通', weight: 14,
    color: '#A5E8FF', lore: '在雪原冰湖底層慢慢凝結的六角冰鑽，觸感清涼剔透，適合作為冰冠飾品材料。'
  },
  aurora_prism: {
    id: 'aurora_prism', name: '極光稜鏡石', icon: '💠', water: 'snow', rarity: '稀有', weight: 11,
    color: '#9CF6E6', lore: '封存了一縷翡翠色與粉紫色極光的湖底水結晶，蒼風夢寐以求想親眼欣賞的極地寶物！'
  },
  snow_sapphire: {
    id: 'snow_sapphire', name: '冰湖藍寶石', icon: '💎', water: 'snow', rarity: '珍稀', weight: 9,
    color: '#5CE1E6', lore: '宛如極地夜空般深邃澄澈的純淨藍寶石，在雪地陽光下閃耀著星辰光彩。'
  },
  ancient_gold_truffle: {
    id: 'ancient_gold_truffle', name: '古代黃金松露', icon: '🍄', water: 'snow', rarity: '超稀有', weight: 6,
    color: '#FFD166', lore: '被冰湖礦脈封存千年的化石級黃金松露擺飾，純收藏珍品不可食用，是頂級尋寶家的夢幻逸品！'
  },
  ancient_chest: {
    id: 'ancient_chest', name: '古代寶箱', icon: '🧰', water: 'both', rarity: '傳說彩蛋', weight: 5,
    color: '#FFB703', lore: '沉睡在湖底多年的木頭寶箱！撈上來打開時常能獲得野生松露或奇蹟果實！'
  }
};

const VILLAGER_QUESTS_ORDER = ['grandma', 'painter', 'traveler', 'xiaoyou'];
const VILLAGER_QUESTS_DB = {
  grandma: {
    id: 'grandma',
    mapId: 'village',
    tx: 5,
    ty: 6,
    name: '梅婆',
    title: '熱愛夢幻甜點與湖畔寶物的老奶奶',
    icon: '👵',
    tagColor: 'rgba(255, 240, 232, 0.96)',
    accentColor: '#A8482B',
    rewardFurniture: 'grandma_teapot',
    rewardStone: 'light_stone',
    stages: [
      {
        stage: 1,
        goalTitle: '在星光湖畔撈起【🌈 彩虹水滴果】',
        intro: '「哎呀，是可愛的小訓練家呀～奶奶我最近在收集閃閃發亮的湖畔飾品材料，好想把星光湖畔七彩透明的【彩虹水滴果】鑲在花茶壺蓋上喔……你去湖畔尋寶時，能幫我撈一顆並登錄圖鑑嗎？」',
        hint: '前往南方「星光靜謐湖畔」水邊點擊【💎 湖畔尋寶】，撈起「彩虹水滴果」即可回報！',
        completeText: '「天哪，這就是那顆七彩晶瑩的彩虹水滴果！光看著它折射出的夢幻光芒，心情就像吃了一口舒芙蕾一樣幸福，先收下這些松露點心吧！」',
        rewardText: '🍙 香甜松露×3 · 🌰 野生松露×2'
      },
      {
        stage: 2,
        goalTitle: '透過節奏料理做出 1 道【★★★ 三星夢幻甜點】',
        intro: '「多虧你找到彩虹水滴果！對了，聽說村子裡的料理鍋只要跟著節拍抓準時機烘焙翻炒，就能做出閃閃發光的『三星米其林級』黃金松露舒芙蕾與夢幻甜點，能讓奶奶見識一次嗎？」',
        hint: '點擊右下角【🍳 料理】，在 15 秒節奏打擊中衝出高連擊取得「★★★ 三星評級」！',
        completeText: '「這股奶香與松露甜香簡直飄滿整個新手村呀！蓬鬆軟綿又香甜不膩，這顆我珍藏的奇蹟果實就當作甜點小費囉！」',
        rewardText: '🌟 奇蹟果實×2'
      },
      {
        stage: 3,
        goalTitle: '累積烹飪甜點料理 3 次且做出至少 2 道【三星級】',
        intro: '「看著你認真烘焙甜點的樣子，讓奶奶想起了年輕時和老伴一起在村口開夢幻甜點茶屋的時光呢……再幫奶奶多做幾道拿手點心與鬆餅分享給小豬們吧！」',
        hint: '累計料理次數達 3 次，且「三星料理」累積達 2 道即可完成最終篇章！',
        completeText: '「嗚嗚……實在太香甜、太溫暖了！這張陪伴我們數十年的花茶桌，現在最適合擺在充滿小豬歡笑聲的牧場裡啦！」',
        rewardText: '🫖 紀念家具【奶奶的暖心茶桌】· ✨ 光之石×1'
      }
    ]
  },
  painter: {
    id: 'painter',
    mapId: 'lava_spa',
    tx: 4,
    ty: 11,
    name: '小彩',
    title: '迷路的畫家少女',
    icon: '🎨',
    tagColor: 'rgba(255, 236, 246, 0.96)',
    accentColor: '#9C2760',
    rewardFurniture: 'painter_easel',
    rewardStone: 'thunder_stone',
    bonusStone: 'dark_stone',
    stages: [
      {
        stage: 1,
        goalTitle: '用拍立得收集至少 2 張【奇幻生態相片】',
        intro: '「嗚哇～寫生太入迷結果在溫泉霧氣裡迷路了！我想畫一幅充滿生命力的作品，你能開啟右側【📷 拍照】幫我拍下 2 張野生夥伴的生態寫真嗎？」',
        hint: '點擊地圖右側【📷 拍照】切換相機模式，點擊草地上的野生夥伴拍照累積 2 張！',
        completeText: '「哇！！這兩張拍立得的色調也太活潑了吧！看來我的靈感顏料又湧出來了呢～」',
        rewardText: '🫐 香甜漿果×3 · 🍎 紅蘋果×3'
      },
      {
        stage: 2,
        goalTitle: '收集至少 4 種不同的【湖底奇幻寶物圖鑑】',
        intro: '「可是調色盤裡還是缺了那種清透又神祕的湖水藍與珍珠光澤……你能去湖泊或冰湖尋寶，收集至少 4 種不同的湖底寶物與水結晶，讓我臨摹牠們的折射光彩嗎？」',
        hint: '於星光湖畔或極光雪原冰湖點擊【💎 湖畔尋寶】，讓【湖底寶物圖鑑】達到 4/12 種！',
        completeText: '「太夢幻了！水結晶的藍綠色與發光珍珠的粉彩交織在一起，畫布一下子就亮起來了！這瓶閃光香薰送給你當謝禮！」',
        rewardText: '🌸 閃光香薰×1'
      },
      {
        stage: 3,
        goalTitle: '擊敗熔岩溫泉鄉館主阿梅 或 捕獲圖鑑達 15 種',
        intro: '「最後只差氣勢磅礴的火山暖橘色與冒險感了！如果你贏過溫泉鄉的阿梅老闆娘，或帶著超過 15 種圖鑑夥伴回來，我的代表作就能完成了！」',
        hint: '挑戰「熔岩溫泉鄉」老闆娘阿梅獲勝，或讓圖鑑收服數達 15 隻！',
        completeText: '「完成了——！這幅《蒸汽與星光之歌》能畫出來全是你的功勞！我的木頭畫架就送給你的牧場，讓夥伴們也當小畫家吧！」',
        rewardText: '🎨 紀念家具【畫家少女的畫架】· ⚡ 雷之石×1 · 🌑 暗之石×1'
      }
    ]
  },
  traveler: {
    id: 'traveler',
    mapId: 'aurora_snowfield',
    tx: 14,
    ty: 10,
    name: '蒼風',
    title: '想看極光的旅行者',
    icon: '🧣',
    tagColor: 'rgba(226, 248, 255, 0.96)',
    accentColor: '#13577A',
    rewardFurniture: 'aurora_lantern',
    rewardStone: 'ice_stone',
    stages: [
      {
        stage: 1,
        goalTitle: '在雪原冰湖撈起【💠 極光稜鏡石】',
        intro: '「呼……從溫暖南方跋山涉水來到極光雪原，就是為了親眼見證極地奇景！聽說下方冰湖裡沉睡著封存了極光光輝的【極光稜鏡石】，能幫我從湖底撈起來看一眼嗎？」',
        hint: '走到雪原下方東南側的藍色「極光冰湖」旁，點擊【💎 湖畔尋寶】撈起「極光稜鏡石」！',
        completeText: '「喔喔！結晶映出的光澤簡直就像水面下的迷你極光！謝謝你幫我邁出圓夢的第一步！」',
        rewardText: '🍙 香甜松露×4'
      },
      {
        stage: 2,
        goalTitle: '隊伍中帶著【九尾極光狐 / 冰川紳士企鵝 / 冰晶海豹】任一隻',
        intro: '「真想看見更耀眼的極光呀……聽說只有與極寒共鳴的【九尾極光狐】、【冰川紳士企鵝】或【冰晶海豹】才能引動極光光輝，能帶其中一隻來見我嗎？」',
        hint: '將雪狐／企鵝進化，或用冰之石進化貝殼小獺成冰晶海豹，並編入出戰隊伍！',
        completeText: '「哇啊……那道垂落天際的翡翠色極光真的被喚出來了！！你跟你的夥伴簡直是奇蹟的旅伴！」',
        rewardText: '🌟 奇蹟果實×2'
      },
      {
        stage: 3,
        goalTitle: '贏得雪原第 7 徽章 或 湖底寶物圖鑑達 8 種',
        intro: '「旅程即將迎來最美的一章了！若你能通過守護者雪莉的冰原試煉，或是收集滿 8 種湖底奇幻寶物圖鑑，我便要把這趟旅行最珍貴的寶物託付給你！」',
        hint: '擊敗極光雪原「守護者雪莉」取得第 7 枚徽章，或湖底寶物圖鑑達 8/12 種！',
        completeText: '「旅程最美的風景果然是沿途遇見的溫柔夥伴呀！這盞封存了整片極光的【極光許願提燈】就送給你裝飾牧場吧！」',
        rewardText: '🏮 紀念家具【極光許願提燈】· ❄️ 冰之石×1'
      }
    ]
  },
  xiaoyou: {
    id: 'xiaoyou',
    mapId: 'village',
    tx: 11,
    ty: 5,
    name: '星願少女・小悠',
    title: '櫻花樹下的星願守護者 · 星願花田的秘密約定',
    icon: '🎀',
    tagColor: 'rgba(255, 232, 244, 0.98)',
    accentColor: '#A8265B',
    isYuyubunQuest: true,
    stages: [
      {
        stage: 1,
        goalTitle: '尋找甜蜜心意：親手製作 1 份【★★★ 三星米其林夢幻甜點】',
        intro: '「你好呀～我是天天在櫻花樹下許願的小悠！傳說喜歡甜蜜香氣的夢幻兔神獸【#053 鈺鈺兔】正悄悄注視著這座花田呢……你能透過節奏料理，親手做 1 份『三星米其林級』的夢幻甜點（黃金松露舒芙蕾、莓果蜂蜜鬆餅或彩虹果凍布丁）來招待嗎？」',
        hint: '打開右下角【🍳 料理】選擇甜點食譜，在 15 秒節奏烘焙衝出高連擊取得「★★★ 三星評級」吧！',
        completeText: '「哇啊……好香甜蓬鬆的味道！櫻花瓣好像都跟著這股甜蜜氣息輕輕旋轉起來了呢！先收下這些點心當作謝禮吧～」',
        rewardText: '🍓 香甜漿果×3 · 🍙 香甜松露×3'
      },
      {
        stage: 2,
        goalTitle: '收集湖畔星光：在星光湖畔尋寶獲得【🔮 發光珍珠】或【🍾 星光漂流瓶】',
        intro: '「太棒了！接下來我們還需要一點點夜空與湖水的星光魔法～你能前往南方【星光靜謐湖畔】的水邊尋寶，撈起 1 顆閃亮的『發光珍珠』或『星光漂流瓶』嗎？（如果之前已經收進寶物圖鑑或背包，也可以直接回報喔！）」',
        hint: '在「星光靜謐湖畔」水邊點擊【💎 湖畔尋寶】，收集到「發光珍珠」或「星光漂流瓶」即可提交！',
        completeText: '「好耀眼、好溫柔的星光折射呀！小悠感覺櫻花樹周圍正聚集起暖呼呼的粉色星塵呢……！」',
        rewardText: '🌟 奇蹟果實×2 · 🌸 閃光香薰×1'
      },
      {
        stage: 3,
        goalTitle: '通過夢境考驗：帶著隊長通關 1 次牧場【💤 夢境迷宮】',
        intro: '「最後一個約定囉！櫻花樹精靈說，只有擁有保護夥伴勇氣的訓練家才能喚醒傳說神獸。請前往新手村左側的【🏡 豬豬牧場】，點擊【💤 夢境迷宮】獨自帶著隊長突破 3 層夢境並擊敗夢魘守衛吧！」',
        hint: '進入新手村西方「豬豬牧場」，點擊上方【💤 夢境迷宮】（或牧場內的超大松露抱枕），通關第 3 層夢魘守衛即可回報！',
        completeText: '「太不可思議了……櫻花樹與流星雨同時亮起來了！！你看，從星光之中跳出來的，就是一直守護著花田的——#053 鈺鈺兔！！」',
        rewardText: '🐰 專屬傳說神獸 Lv.20【#053 鈺鈺兔】（含 👑小皇冠 ＋ 滿格親密度）正式加入！'
      }
    ]
  }
};

/* =========================================================================
   v5.5 / v5.5.1「奇幻夢境迷宮」與「玩家自訂榮譽道館」資料
   ========================================================================= */
const DREAM_BLESSINGS_DB = {
  atk_up_30: {
    id: 'atk_up_30',
    name: '星光蓄能',
    icon: '⚔️',
    desc: '迷宮內所有攻擊威力提升 30%'
  },
  vampire_15: {
    id: 'vampire_15',
    name: '櫻花汲取',
    icon: '🩷',
    desc: '攻擊命中時回復造成傷害的 15% 體力'
  },
  shield_25: {
    id: 'shield_25',
    name: '夢境微光盾',
    icon: '🛡️',
    desc: '迷宮內受到的所有傷害減少 25%'
  },
  crit_25: {
    id: 'crit_25',
    name: '幸運星芒',
    icon: '💥',
    desc: '迷宮內暴擊機率額外 +25%'
  },
  regen_10: {
    id: 'regen_10',
    name: '安眠暖流',
    icon: '✨',
    desc: '每回合結束時額外回復 10% 最大體力'
  }
};
const DREAM_BLESSING_ORDER = Object.keys(DREAM_BLESSINGS_DB);

const DREAM_MAZE_MONSTERS = [
  'starowl', 'amethybat', 'lunabun', 'magepig', 'starcat', 'glowsnail', 'mystowl', 'jadebun'
];

const NIGHTMARE_GUARDIAN_CONFIG = {
  speciesId: 'genepig',
  title: '🌀 夢魘守衛・深淵幻獸',
  minLevel: 16
};

const CUSTOM_GYM_RULES_DB = {
  regen: {
    id: 'regen',
    name: '溫馨生命泉',
    icon: '🌿',
    desc: '每回合結束時，雙方參戰夥伴皆回復 12% 最大體力，適合持久耐力戰！'
  },
  storm: {
    id: 'storm',
    name: '永久雷雨天',
    icon: '⛈️',
    desc: '每回合結束時有 50% 機率令雙方沾染【💧 潮濕】，且水系與電系招式威力 +25%！'
  },
  turbo: {
    id: 'turbo',
    name: '雙倍極速戰',
    icon: '⚡',
    desc: '全場雙方速度 +50%，且所有攻擊傷害額外提升 25%，享受電光火石的快節奏！'
  }
};
const CUSTOM_GYM_RULE_ORDER = ['regen', 'storm', 'turbo'];

const CUSTOM_GYM_TIERS = [
  { minStreak: 0, id: 'cabin',   name: '溫馨小木屋',   icon: '🪵', desc: '質樸溫暖的木造起點道館（2 連勝升級為星光彩繪館）' },
  { minStreak: 2, id: 'painted', name: '星光彩繪館',   icon: '🌟', desc: '繽紛彩繪與星光旗幟閃耀的熱門道館（5 連勝升級為水晶宮殿）' },
  { minStreak: 5, id: 'crystal', name: '華麗水晶宮殿', icon: '💎', desc: '連勝 5 場以上的傳奇水晶殿堂！閃爍七彩結晶光環！' }
];

const CUSTOM_GYM_CHALLENGER_NAMES = [
  '踢館天才・小翔', '星夜挑戰者・蕾娜', '秘境旅人・凱爾', '甜點師傅・米娜', '極光獵人・洛伊'
];

/* =========================================================================
   11. v5.13~v5.14 圖鑑「💬 動物生態小劇場」53 隻全物種三幕式可愛劇本庫（陣列版）
   ========================================================================= */
const THEATER_AUDIO_RHYTHMS = {
  nap:     { cue: 'nap',     pattern: '輕柔搖籃雙音（緩拍 220ms）', wave: 'sine',     tempoMs: 220, notes: [392, 330], durations: [0.18, 0.24], vol: 0.045 },
  sparkle: { cue: 'sparkle', pattern: '亮晶晶上升三連音（100ms）', wave: 'triangle', tempoMs: 100, notes: [784, 1046.5, 1318.5], durations: [0.08, 0.09, 0.18], vol: 0.075 },
  startle: { cue: 'startle', pattern: '驚嚇跳音雙拍（85ms）',      wave: 'triangle', tempoMs: 85,  notes: [520, 960], durations: [0.07, 0.12], vol: 0.08 },
  inhale:  { cue: 'inhale',  pattern: '深呼吸滑升長音（240ms）',   wave: 'sine',     tempoMs: 240, notes: [240, 390], durations: [0.14, 0.18], vol: 0.06 },
  sneeze:  { cue: 'sneeze',  pattern: '哈啾噴火急促反轉（70ms）', wave: 'sawtooth', tempoMs: 70,  notes: [680, 220], durations: [0.06, 0.16], vol: 0.055 },
  munch:   { cue: 'munch',   pattern: '卡滋卡滋輕快咀嚼（110ms）', wave: 'triangle', tempoMs: 110, notes: [440, 520, 659], durations: [0.06, 0.07, 0.1], vol: 0.07 },
  boing:   { cue: 'boing',   pattern: 'Q彈跳躍滑音（130ms）',      wave: 'sine',     tempoMs: 130, notes: [280, 560], durations: [0.08, 0.14], vol: 0.08 },
  blush:   { cue: 'blush',   pattern: '害羞心動雙音（115ms）',    wave: 'sine',     tempoMs: 115, notes: [659, 880], durations: [0.09, 0.15], vol: 0.07 },
  cheer:   { cue: 'cheer',   pattern: '謝幕歡呼大三和弦（95ms）',  wave: 'triangle', tempoMs: 95,  notes: [523.25, 659.25, 783.99, 1046.5], durations: [0.08, 0.08, 0.1, 0.18], vol: 0.085 },
  splash:  { cue: 'splash',  pattern: '水花波紋雙音（95ms）',      wave: 'sine',     tempoMs: 95,  notes: [290, 430], durations: [0.08, 0.11], vol: 0.075 },
  zap:     { cue: 'zap',     pattern: '電光劈啪脈衝（75ms）',      wave: 'square',   tempoMs: 75,  notes: [780, 1180, 980], durations: [0.05, 0.06, 0.09], vol: 0.05 },
  purr:    { cue: 'purr',    pattern: '溫暖呼嚕低鳴（170ms）',    wave: 'triangle', tempoMs: 170, notes: [210, 250], durations: [0.14, 0.16], vol: 0.06 },
  oink:    { cue: 'oink',    pattern: '可愛噗噗雙哼聲（125ms）',  wave: 'triangle', tempoMs: 125, notes: [195, 245], durations: [0.09, 0.1], vol: 0.07 }
};

const OINK_THEATERS = [
  {
    id: 'mushroom', speciesId: 'mushroom', dexNo: '#001', name: '蘑菇豬',
    title: '陽光下的小蘑菇驚魂記', backdrop: 'meadow',
    acts: [
      { text: '在暖呼呼的陽光下瞇起眼睛打瞌睡，小耳朵也跟著輕輕晃動。', anim: 'nap_sway', prop: 'sunbeam', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '頭頂的小蘑菇突然發出柔和微光，「啵！」地長大了一點！', anim: 'glow_grow', prop: 'mushroom_glow', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '自己被頭頂變大的影子嚇了一跳，急忙在原地轉起圈圈來！', anim: 'startle_spin', prop: 'shadow_spot', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle }
    ]
  },
  {
    id: 'mushroom_king', speciesId: 'mushroom_king', dexNo: '#002', name: '菇王豬',
    title: '森之王冠的午睡禮儀', backdrop: 'forest',
    acts: [
      { text: '挺直腰桿想展現王者風範，結果午風一吹眼皮又慢慢垂下來。', anim: 'nap_sway', prop: 'crown', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '頭頂大蘑菇散發出金色胞子，把旁邊的小草照得像魔法花園！', anim: 'glow_grow', prop: 'mushroom_glow', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '發現訓練師正笑著看牠，立刻咳一聲戴正王冠比出帥氣姿勢！', anim: 'tail_thumbsup', prop: 'crown', bubble: '👑', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'chili', speciesId: 'chili', dexNo: '#003', name: '辣椒豬',
    title: '鼻孔癢癢的烤松露奇蹟', backdrop: 'meadow',
    acts: [
      { text: '覺得鼻孔癢癢的，鼓起臉頰深深吸了一大口新鮮空氣……', anim: 'inhale_puff', prop: 'truffle', bubble: '😤', sfx: 'inhale', audioRhythm: THEATER_AUDIO_RHYTHMS.inhale },
      { text: '「哈啾！」響亮地噴出一團橘紅色的可愛小火苗！', anim: 'sneeze_fire', prop: 'fire_spark', bubble: '🔥', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '剛好把眼前的野生松露烤得香噴噴，開心地搖著尾巴大口吃掉！', anim: 'happy_munch', prop: 'roast_truffle', bubble: '😋', sfx: 'munch', audioRhythm: THEATER_AUDIO_RHYTHMS.munch }
    ]
  },
  {
    id: 'lava_boar', speciesId: 'lava_boar', dexNo: '#004', name: '熔岩野豬',
    title: '鐵板烤果實主廚秀', backdrop: 'fire',
    acts: [
      { text: '把撿來的香甜果實排成一排，背脊上的熔岩開始微微發熱。', anim: 'inhale_puff', prop: 'roast_truffle', bubble: '🔥', sfx: 'inhale', audioRhythm: THEATER_AUDIO_RHYTHMS.inhale },
      { text: '帥氣甩動火焰尾巴「轟！」地一聲點亮天然烤盤！', anim: 'sneeze_fire', prop: 'fire_spark', bubble: '✨', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '趁熱咬下一口焦糖果實，幸福得整張豬臉都笑成了小太陽！', anim: 'happy_munch', prop: 'roast_truffle', bubble: '😋', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'bubble', speciesId: 'bubble', dexNo: '#005', name: '泡泡豬',
    title: '不會破的七彩大泡泡', backdrop: 'water',
    acts: [
      { text: '鼓起水嫩嫩的臉頰，小心翼翼吹出一顆晶瑩剔透的大泡泡。', anim: 'inhale_puff', prop: 'bubble', bubble: '🫧', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '輕輕用豬鼻尖頂了一下，大泡泡竟然彈起高度把牠自己包進去！', anim: 'hop_bounce', prop: 'bubble', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '在泡泡裡開心地像太空漫步一樣飄浮轉圈，還朝外面揮揮小蹄！', anim: 'swim_splash', prop: 'bubble', bubble: '💕', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle }
    ]
  },
  {
    id: 'wave_pig', speciesId: 'wave_pig', dexNo: '#006', name: '海浪豬',
    title: '小水池的浪花紳士', backdrop: 'water',
    acts: [
      { text: '用三叉水冠把湖面當成鏡子，優雅地梳理著浪花般的鬃毛。', anim: 'mirror_preen', prop: 'mirror', bubble: '💧', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '突然看見一隻小泡泡飄過來，忍不住帥氣地踏起微型衝浪步！', anim: 'swim_splash', prop: 'bubble', bubble: '🌊', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '落水後完美定格還灑出一道小彩虹，得意地眨了眨閃亮雙眼！', anim: 'sparkle_dazzle', prop: 'pearl', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'cloud', speciesId: 'cloud', dexNo: '#007', name: '綿雲豬',
    title: '軟綿綿雲朵舒芙蕾', backdrop: 'meadow',
    acts: [
      { text: '蜷縮在草地上打滾，看起來簡直就像一顆剛出爐的雲朵棉花糖。', anim: 'nap_sway', prop: 'cloud', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '搖晃閃電小尾巴時「啪滋！」冒出小火花，整團蓬毛膨脹兩倍！', anim: 'glow_grow', prop: 'lightning', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '像熱氣球一樣輕飄飄離地三公分，開心地在空中彈來彈去！', anim: 'hop_bounce', prop: 'cloud', bubble: '🎵', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing }
    ]
  },
  {
    id: 'thunder_cloud', speciesId: 'thunder_cloud', dexNo: '#008', name: '雷雲豬',
    title: '金色雷電的空中芭蕾', backdrop: 'night',
    acts: [
      { text: '雙角上的金色小電弧劈啪作響，像是在為夜晚演奏前奏曲。', anim: 'inhale_puff', prop: 'lightning', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '隨著節拍轉出華麗一圈，身後畫出閃耀金光的閃電小愛心！', anim: 'sparkle_dazzle', prop: 'star', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '放電過頭把自己炸成圓滾滾的大毛球，害羞地甩甩頭笑出聲！', anim: 'blush_puff', prop: 'cloud', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'truffle', speciesId: 'truffle', dexNo: '#009', name: '松露豬',
    title: '松露獵人的黃金鼻子', backdrop: 'forest',
    acts: [
      { text: '把圓圓豬鼻貼近落葉堆「嗅嗅嗅」，尾巴像天線一樣筆直豎起！', anim: 'inhale_puff', prop: 'leaf', bubble: '👃', sfx: 'oink', audioRhythm: THEATER_AUDIO_RHYTHMS.oink },
      { text: '「找到了！」前蹄飛快刨開鬆軟泥土，挖出一顆超香黑松露！', anim: 'dig_pop', prop: 'truffle', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '捨不得自己獨吞，小心地把松露推到訓練師腳邊獻寶撒嬌！', anim: 'happy_munch', prop: 'truffle', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'crystal', speciesId: 'crystal', dexNo: '#010', name: '水晶豬',
    title: '鏡子前的水晶閃亮亮', backdrop: 'cave',
    acts: [
      { text: '在水晶洞窟發現一面閃亮冰鏡，好奇地湊近想看看背後的紫水晶。', anim: 'mirror_preen', prop: 'mirror', bubble: '💎', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '洞頂微光照到背脊結晶，瞬間折射出七彩光束直接閃到自己眼睛！', anim: 'startle_spin', prop: 'crystal', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '瞇起眼睛甩甩小頭後，發現這樣超酷又立刻擺出閃耀偶像姿勢！', anim: 'sparkle_dazzle', prop: 'crystal', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'onsenpig', speciesId: 'onsenpig', dexNo: '#011', name: '溫泉蛋豬',
    title: '頭頂毛巾不能掉大作戰', backdrop: 'water',
    acts: [
      { text: '舒舒服服泡進暖呼呼泉水裡，頭頂的小毛巾摺得方方正正。', anim: 'nap_sway', prop: 'onsen_towel', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '打了個好大的哈欠，毛巾晃呀晃眼看就要滑進溫泉池裡了！', anim: 'wobble_balance', prop: 'onsen_towel', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '千鈞一髮用鼻子頂了兩下接回頭頂，滿意地呼出幸福白煙！', anim: 'tail_thumbsup', prop: 'onsen_towel', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'sulfboar', speciesId: 'sulfboar', dexNo: '#012', name: '硫磺野豬',
    title: '外冷內熱的溫泉按摩師', backdrop: 'fire',
    acts: [
      { text: '雙手抱胸站在一旁裝酷，鼻孔卻忍不住冒出兩朵小煙圈。', anim: 'inhale_puff', prop: 'fire_spark', bubble: '😤', sfx: 'oink', audioRhythm: THEATER_AUDIO_RHYTHMS.oink },
      { text: '看到路過的小夥伴腳痠了，偷偷幫忙把溫泉石踩得暖呼呼的。', anim: 'dig_pop', prop: 'truffle', bubble: '♨️', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '被道謝時耳朵瞬間紅透，扭過頭去嘴角卻偷偷揚起微笑！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'magmapig', speciesId: 'magmapig', dexNo: '#013', name: '岩漿史萊姆豬',
    title: 'Q彈果凍的熔岩泡泡浴', backdrop: 'fire',
    acts: [
      { text: '半透明的橘紅身體跟著節奏一彈一彈，肚子裡的氣泡噗通冒泡！', anim: 'hop_bounce', prop: 'fire_spark', bubble: '🫧', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '故意鼓起全身「咻！」地噴出亮晶晶的小火球雜耍給大家看。', anim: 'sneeze_fire', prop: 'fire_spark', bubble: '🔥', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '雜耍成功後融化成一攤暖呼呼小布丁，朝訓練師比出愛心！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'steamhog', speciesId: 'steamhog', dexNo: '#014', name: '蒸氣巨豬',
    title: '茶壺汽笛的湯屋交響曲', backdrop: 'water',
    acts: [
      { text: '背上的兩個茶壺蒸氣閥「咕嘟咕嘟」開始燒開暖暖溫泉水。', anim: 'inhale_puff', prop: 'onsen_towel', bubble: '♨️', sfx: 'inhale', audioRhythm: THEATER_AUDIO_RHYTHMS.inhale },
      { text: '時間一到「嗚——噗！」吹出超宏亮又帶點音律的蒸氣汽笛！', anim: 'sneeze_fire', prop: 'cloud', bubble: '🎵', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '白霧散去後頂著大浴巾得意晃頭，宣布今日湯屋正式開張！', anim: 'tail_thumbsup', prop: 'onsen_towel', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'acornrel', speciesId: 'acornrel', dexNo: '#015', name: '橡果松鼠',
    title: '臉頰鼓鼓的超大橡果危機', backdrop: 'forest',
    acts: [
      { text: '努力把一顆比自己臉還大的橡果一點一點塞進嘴巴！', anim: 'cheek_stuff', prop: 'giant_acorn', bubble: '🌰', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '臉頰鼓得像兩顆大氣球，重心太重差點往前翻跟斗！', anim: 'wobble_balance', prop: 'acorn', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '用蓬鬆大尾巴穩穩撐住地板，回頭得意地比了個讚！', anim: 'tail_thumbsup', prop: 'acorn', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'flufflord', speciesId: 'flufflord', dexNo: '#016', name: '蓬尾大將軍',
    title: '蓬尾大將軍的威風午茶', backdrop: 'forest',
    acts: [
      { text: '頭戴翠綠樹葉盔甲，帥氣地巡視橡果森林的每一棵大樹。', anim: 'mirror_preen', prop: 'leaf', bubble: '🌿', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '一陣風吹來差點把頭盔吹歪，急忙抓緊大尾巴保持平衡！', anim: 'wobble_balance', prop: 'acorn', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '從披風暗袋掏出備用小點心，大方地分一半給身邊的夥伴！', anim: 'tail_thumbsup', prop: 'acorn', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'dandebun', speciesId: 'dandebun', dexNo: '#017', name: '蒲公英兔',
    title: '蒲公英隨風飄飄旅行', backdrop: 'meadow',
    acts: [
      { text: '坐在草坡上搖晃長長垂耳，身後的蓬鬆尾巴被微風吹得癢癢的。', anim: 'nap_sway', prop: 'leaf', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '一陣暖風拂過，「咻！」地帶著小兔飛到半空中輕盈轉圈！', anim: 'glide_soar', prop: 'cloud', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '像棉絮一樣軟綿綿降落在花叢裡，開心地抖抖耳朵笑不停！', anim: 'hop_bounce', prop: 'sakura', bubble: '💕', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing }
    ]
  },
  {
    id: 'lunabun', speciesId: 'lunabun', dexNo: '#018', name: '月光疾風兔',
    title: '月牙下的銀色電光舞步', backdrop: 'night',
    acts: [
      { text: '額間的金色月牙在夜色中亮起微光，優雅地豎起修長雙耳。', anim: 'glow_grow', prop: 'star', bubble: '🌙', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '雙腳輕點草尖「唰！」地沿著月光劃出一道青金色閃電舞步！', anim: 'glide_soar', prop: 'lightning', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '轉身收尾時還對夜空比出愛心耳語，帥氣又溫柔地眨眨眼！', anim: 'sparkle_dazzle', prop: 'star', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'chesthog', speciesId: 'chesthog', dexNo: '#019', name: '栗子刺蝟',
    title: '圓滾滾栗子刺球散步趣', backdrop: 'forest',
    acts: [
      { text: '邁著短短小腳在橡果小徑慢悠悠地散步，嘴裡嚼著香甜野果。', anim: 'happy_munch', prop: 'acorn', bubble: '🌰', sfx: 'munch', audioRhythm: THEATER_AUDIO_RHYTHMS.munch },
      { text: '突然聽到樹葉沙沙聲，緊張地「咻！」縮成一顆帶刺小栗子！', anim: 'curl_roll', prop: 'leaf', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '探出小鼻子發現原來是蝴蝶飛過，不好意思地害羞紅了臉！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'spikeking', speciesId: 'spikeking', dexNo: '#020', name: '鋼針刺蝟王',
    title: '刺蝟王的黃金王冠亮晶晶', backdrop: 'forest',
    acts: [
      { text: '對著晨露鏡子擦亮頭頂的黃金王冠，每根鋼針都閃著銀光！', anim: 'mirror_preen', prop: 'crown', bubble: '👑', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '試著威嚴地往前滾翻登場，結果因為王冠太大卡在落葉堆！', anim: 'curl_roll', prop: 'leaf', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '把王冠戴好後假裝剛剛是特技表演，還驕傲地挺起胸膛！', anim: 'tail_thumbsup', prop: 'crown', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'shellotter', speciesId: 'shellotter', dexNo: '#021', name: '貝殼小獺',
    title: '水獺的敲敲貝殼點心時間', backdrop: 'water',
    acts: [
      { text: '仰躺在星光湖畔上，把最心愛的粉紅扇貝當成小餐桌抱在肚子上！', anim: 'swim_splash', prop: 'shell', bubble: '🐚', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '舉起圓圓小石子「叩、叩、叩！」有節奏地敲開剛撿到的鮮甜貝殼！', anim: 'shell_crack', prop: 'shell', bubble: '🎵', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '裡面竟然藏著一顆閃亮小珍珠，興奮地舉高高獻給訓練師看！', anim: 'sparkle_dazzle', prop: 'pearl', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'bladeotter', speciesId: 'bladeotter', dexNo: '#022', name: '浪花劍客獺',
    title: '湖面斬浪花的雙刀劍豪', backdrop: 'water',
    acts: [
      { text: '緊綁額前藍色浪花頭帶，雙爪握緊一對貝殼劍閉目靜心。', anim: 'inhale_puff', prop: 'shell', bubble: '🌊', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '「喝！」猛然揮劍劈開空中落下的水滴，畫出閃亮十字水花！', anim: 'shell_crack', prop: 'bubble', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '收刀時不小心被自己濺起的水花淋濕鼻頭，吐吐舌頭露齒大笑！', anim: 'blush_puff', prop: 'pearl', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'bubbfrog', speciesId: 'bubbfrog', dexNo: '#023', name: '泡泡小蛙',
    title: '荷葉上的泡泡合唱團', backdrop: 'water',
    acts: [
      { text: '鼓起臉頰兩側的藍色大水泡，「呱——呱！」唱起輕快小曲。', anim: 'inhale_puff', prop: 'bubble', bubble: '🎵', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '唱到高音時臉頰泡泡吹得太大，「啵！」地彈出一串音符泡泡！', anim: 'hop_bounce', prop: 'bubble', bubble: '🫧', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '自己開心地拍拍小手，邀所有湖畔小夥伴一起加入大合唱！', anim: 'swim_splash', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'thundtoad', speciesId: 'thundtoad', dexNo: '#024', name: '雷鳴大蟾蜍',
    title: '打雷下雨前的氣象預報員', backdrop: 'water',
    acts: [
      { text: '背脊上的金色閃電紋路發出暖暖微光，像雷達一樣感應雲朵。', anim: 'glow_grow', prop: 'lightning', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '「呱轟！」深吸一口氣，大聲囊震出一陣帶有閃電的響亮蛙鳴！', anim: 'sneeze_fire', prop: 'bubble', bubble: '❗', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '預測雨雲散去後立刻露出太陽，得意地叉起雙腰點頭稱讚自己！', anim: 'tail_thumbsup', prop: 'sunbeam', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'starowl', speciesId: 'starowl', dexNo: '#025', name: '星星夜梟',
    title: '夜晚偷吃小甜點的小夜梟', backdrop: 'night',
    acts: [
      { text: '趁著大家熟睡的深夜，躡手躡腳飛到森林餐桌旁偷瞄草莓小蛋糕！', anim: 'sleep_sneak', prop: 'cake', bubble: '🍰', sfx: 'oink', audioRhythm: THEATER_AUDIO_RHYTHMS.oink },
      { text: '小口咬下奶油的瞬間太滿足，星星大眼睛忍不住亮成兩盞小燈泡！', anim: 'glow_grow', prop: 'strawberry', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '發現嘴角沾了一圈白白鮮奶油，急忙用翅膀遮臉裝作剛路過！', anim: 'blush_puff', prop: 'cake', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'mystowl', speciesId: 'mystowl', dexNo: '#026', name: '占卜大貓頭鷹',
    title: '星光占卜屋的宵夜時間', backdrop: 'night',
    acts: [
      { text: '戴著星紋巫師帽凝視占卜水晶球，認真預測明天的好運星象。', anim: 'mirror_preen', prop: 'star', bubble: '🔮', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '水晶球裡突然浮現出甜甜草莓塔的預知畫面，口水差點滴下來！', anim: 'wobble_balance', prop: 'cake', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '咳一聲把神秘甜點藏進巫師帽裡，笑著預言今天一定會有好事發生！', anim: 'sparkle_dazzle', prop: 'star', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'echobat', speciesId: 'echobat', dexNo: '#027', name: '音波小蝠',
    title: '大耳朵的回音捉迷藏', backdrop: 'cave',
    acts: [
      { text: '倒掛在洞窟小石筍上打哈欠，露出兩顆可愛的小小虎牙。', anim: 'nap_sway', prop: 'crystal', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '輕輕叫了一聲「啾咪！」，整個洞窟竟然同時回傳十幾個啾咪回音！', anim: 'glide_soar', prop: 'star', bubble: '🎵', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '以為有很多新朋友來找牠玩，開心地在半空中繞起愛心飛行圈！', anim: 'twirl_hug', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'amethybat', speciesId: 'amethybat', dexNo: '#028', name: '紫晶翼蝠',
    title: '紫晶雙翼的洞窟演奏會', backdrop: 'cave',
    acts: [
      { text: '展開鑲嵌著夢幻紫水晶的雙翼，翼尖的電光點亮黑暗角落。', anim: 'glow_grow', prop: 'crystal', bubble: '💎', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '輕輕振翅敲響岩壁上的水晶柱，奏出如風鈴般清脆的共鳴樂章！', anim: 'glide_soar', prop: 'lightning', bubble: '🎵', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '整座晶洞閃耀紫色星光，牠在最中央優雅地行了個謝幕禮！', anim: 'sparkle_dazzle', prop: 'crystal', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'drillmole', speciesId: 'drillmole', dexNo: '#029', name: '鑽頭小鼴',
    title: '鼻尖小鑽頭的尋寶直線', backdrop: 'cave',
    acts: [
      { text: '鼻尖上的銀色小鑽頭開始「嗡嗡嗡」高速旋轉預熱！', anim: 'inhale_puff', prop: 'gem', bubble: '💎', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '「咻——！」一頭鑽進地底，不到三秒就從旁邊冒出一顆圓腦袋！', anim: 'dig_pop', prop: 'truffle', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '頭頂還頂著一塊閃亮亮的小寶石，開心地舉起雙爪獻寶！', anim: 'tail_thumbsup', prop: 'gem', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'gemmole', speciesId: 'gemmole', dexNo: '#030', name: '寶石礦工鼴',
    title: '頭燈礦工的寶石鑑定課', backdrop: 'cave',
    acts: [
      { text: '打開黃色安全帽上的探照燈，「喀嚓！」照向眼前閃閃發光的岩壁。', anim: 'glow_grow', prop: 'gem', bubble: '💎', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '用鑽石爪輕敲兩下辨別成色，竟然真的滾出一大顆粉紅心形寶石！', anim: 'dig_pop', prop: 'crystal', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '把最漂亮的一顆擦得亮晶晶，掛在安全帽旁邊當作幸運徽章！', anim: 'tail_thumbsup', prop: 'gem', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'glowsnail', speciesId: 'glowsnail', dexNo: '#031', name: '螢光蝸牛',
    title: '洞窟裡的溫柔螢光小夜燈', backdrop: 'cave',
    acts: [
      { text: '背著半透明青綠色螢光螺殼，在暗暗的洞窟草地上慢慢爬行。', anim: 'nap_sway', prop: 'mushroom_glow', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '看到迷路的小螢火蟲，立刻把背上的螺殼調成最暖和的小夜燈模式！', anim: 'glow_grow', prop: 'star', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '小夥伴們都靠過來取暖，小蝸牛幸福得觸角都彎成了愛心形狀！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'magmasnail', speciesId: 'magmasnail', dexNo: '#032', name: '熔岩晶螺',
    title: '暖暖火山螺的冬日取暖器', backdrop: 'fire',
    acts: [
      { text: '紅寶石火山螺殼冒著橘紅暖光，像一座會自己走路的小暖爐。', anim: 'glow_grow', prop: 'fire_spark', bubble: '🔥', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '打噴嚏時螺殼頂端噗地噴出小巧煙火，在洞頂畫出燦爛金點！', anim: 'sneeze_fire', prop: 'fire_spark', bubble: '✨', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '趕緊用小火苗把剛摘的野果烘熱，邀請大家一起圍在螺殼邊取暖！', anim: 'happy_munch', prop: 'roast_truffle', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'jadebun', speciesId: 'jadebun', dexNo: '#033', name: '玉兔仙子',
    title: '月華仙環的星願祈福舞', backdrop: 'sakura',
    acts: [
      { text: '對著晨露梳理繫著金色絲帶的長耳，仙環隨著呼吸泛起柔光。', anim: 'mirror_preen', prop: 'mirror', bubble: '🌸', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '輕輕墊起腳尖起舞，身後紛紛飄落溫暖治癒的月光花瓣雨！', anim: 'twirl_hug', prop: 'sakura', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer },
      { text: '在漫天飛花中朝訓練師綻放溫柔微笑，送出最純淨的星光祝福！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'glidehog', speciesId: 'glidehog', dexNo: '#034', name: '飛鼠滑翔俠',
    title: '乘風滑翔的橡果快遞員', backdrop: 'forest',
    acts: [
      { text: '戴好帥氣護目防風鏡，雙手緊緊抓著剛打包好的橡果便當盒。', anim: 'inhale_puff', prop: 'acorn', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '從樹梢一躍而下展開滑翔翼膜，「咻！」乘著氣流高速俯衝！', anim: 'glide_soar', prop: 'leaf', bubble: '✨', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '零失誤完美著陸在訓練師面前，還帥氣扶了扶護目鏡比出讚！', anim: 'tail_thumbsup', prop: 'acorn', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'frostseal', speciesId: 'frostseal', dexNo: '#035', name: '冰晶海豹',
    title: '冰冠小海豹的冰上滾球秀', backdrop: 'snow',
    acts: [
      { text: '圍著雪花絨圍巾在冰面上優雅滑行，頭頂的冰冠在陽光下閃閃發亮。', anim: 'swim_splash', prop: 'snowflake', bubble: '❄️', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '吹出一口極光冰息，把飄落的雪花凝結成一顆晶瑩雪球頂在鼻尖！', anim: 'wobble_balance', prop: 'pearl', bubble: '✨', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '「啪啪啪！」開心拍著前鰭為自己的雜耍鼓掌，笑得眼睛彎彎的！', anim: 'hop_bounce', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'magepig', speciesId: 'magepig', dexNo: '#036', name: '幻夢巫師豬',
    title: '暗夜法杖的星空甜點魔法', backdrop: 'night',
    acts: [
      { text: '戴上紫黑色星辰尖頂帽，一本正經地對著發光松露法杖唸起咒語。', anim: 'glow_grow', prop: 'star', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '法杖頂端「嘭！」地炸出一團紫粉色煙霧，掉出三顆香甜草莓蛋糕！', anim: 'startle_spin', prop: 'cake', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '原來魔法是偷偷準備下午茶，開心地捧起蛋糕分給大家一起享用！', anim: 'happy_munch', prop: 'strawberry', bubble: '😋', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'snowfox', speciesId: 'snowfox', dexNo: '#037', name: '雪球小狐',
    title: '雪球大尾巴的雪地躲貓貓', backdrop: 'snow',
    acts: [
      { text: '一頭扎進軟綿綿的白雪堆裡，只露出一顆蓬鬆大雪球尾巴！', anim: 'dig_pop', prop: 'snowflake', bubble: '❄️', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '以為自己藏得天衣無縫，其實尾巴尖一直在偷偷跟著節拍搖晃！', anim: 'hop_bounce', prop: 'snowflake', bubble: '🎵', sfx: 'oink', audioRhythm: THEATER_AUDIO_RHYTHMS.oink },
      { text: '被輕輕戳了一下尾巴後「咻」跳出來，眨著大眼睛害羞撒嬌！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'aurofox', speciesId: 'aurofox', dexNo: '#038', name: '九尾極光狐',
    title: '九尾極光的夜空極光秀', backdrop: 'snow',
    acts: [
      { text: '在靜謐雪原夜空下緩緩綻放九條綠紫漸層發光長尾。', anim: 'glow_grow', prop: 'star', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '隨著輕盈舞步躍起，整個天幕都被渲染成夢幻極光星河！', anim: 'twirl_hug', prop: 'snowflake', bubble: '🌟', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer },
      { text: '落回雪地後回眸一笑，用毛茸茸的極光尾巴輕輕圍住訓練師！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'scarfpeng', speciesId: 'scarfpeng', dexNo: '#039', name: '圍巾小企鵝',
    title: '紅圍巾小企鵝的肚皮滑冰', backdrop: 'snow',
    acts: [
      { text: '認真整理好暖呼呼的紅毛線圍巾，準備挑戰今日最長滑冰距離！', anim: 'inhale_puff', prop: 'snowflake', bubble: '❄️', sfx: 'oink', audioRhythm: THEATER_AUDIO_RHYTHMS.oink },
      { text: '助跑三步「咻——！」直接用圓滾滾的肚皮貼著冰面高速溜過去！', anim: 'glide_soar', prop: 'snowflake', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '滑到盡頭剛好撞進一團鬆軟雪堆變成小雪人，自己哈哈大笑起來！', anim: 'hop_bounce', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'glaciopeng', speciesId: 'glaciopeng', dexNo: '#040', name: '冰川紳士企鵝',
    title: '冰川紳士的雪原下午茶', backdrop: 'snow',
    acts: [
      { text: '扶正小禮帽與晶亮冰晶領結，對著前方有禮貌地深鞠一躬。', anim: 'mirror_preen', prop: 'snowflake', bubble: '🎩', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '掏出冰雕小茶杯正想倒茶，腳底冰面突然「咕溜」滑了一下！', anim: 'wobble_balance', prop: 'pearl', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '帥氣一個單腳冰上旋轉穩穩接住茶杯，從容地舉杯致意！', anim: 'sparkle_dazzle', prop: 'crown', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'honeybear', speciesId: 'honeybear', dexNo: '#041', name: '蜂蜜小熊',
    title: '抱緊發光蜂蜜罐的小熊', backdrop: 'forest',
    acts: [
      { text: '懷裡緊緊抱著一罐金黃發光蜂蜜，走起路來一搖一擺超滿足。', anim: 'nap_sway', prop: 'honey', bubble: '🍯', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '忍不住伸出小舌頭偷舔了一大口，「哇～！」幸福得耳朵直抖！', anim: 'happy_munch', prop: 'honey', bubble: '😋', sfx: 'munch', audioRhythm: THEATER_AUDIO_RHYTHMS.munch },
      { text: '把手指上沾到的一點點蜂蜜遞給訓練師分享，眼睛笑成小月牙！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'frostbear', speciesId: 'frostbear', dexNo: '#042', name: '霜甲巨熊',
    title: '冰甲巨熊的冬眠小抱枕', backdrop: 'snow',
    acts: [
      { text: '雙肩覆蓋晶瑩極地冰甲，威風凜凜地守護著雪原邊界。', anim: 'inhale_puff', prop: 'snowflake', bubble: '❄️', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '看到一隻迷路的小雪兔發抖，立刻收起爪子用厚實毛肚皮幫忙擋風！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush },
      { text: '自己也跟著暖呼呼地靠在雪松旁打起瞌睡，發出安心的小呼嚕聲！', anim: 'nap_sway', prop: 'honey', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap }
    ]
  },
  {
    id: 'flamegriff', speciesId: 'flamegriff', dexNo: '#043', name: '烈焰獅鷲獸',
    title: '烈焰獅鷲的太陽羽翼伸展操', backdrop: 'fire',
    acts: [
      { text: '站在火山高岩上梳理金色羽毛，連每一片羽尖都閃爍著火光。', anim: 'mirror_preen', prop: 'fire_spark', bubble: '🔥', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '雙翼猛然展開在空中帥氣翻飛，掀起一道華麗的黃金火環！', anim: 'glide_soar', prop: 'lightning', bubble: '⚡', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '降落後意外讓訓練師輕撫自己下巴，立刻乖乖瞇眼呼嚕撒嬌！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'purr', audioRhythm: THEATER_AUDIO_RHYTHMS.purr }
    ]
  },
  {
    id: 'volticorn', speciesId: 'volticorn', dexNo: '#044', name: '雷霆獨角獸',
    title: '星湖邊的雷霆獨角獸倒影', backdrop: 'night',
    acts: [
      { text: '雪白鬃毛隨著湖畔夜風飄逸，額前結晶獨角閃爍著星銀電流。', anim: 'mirror_preen', prop: 'mirror', bubble: '⚡', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '輕踏星光湖面奔馳一圈，每一步都綻放出不會熄滅的金藍電花！', anim: 'sparkle_dazzle', prop: 'lightning', bubble: '✨', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '回到岸邊溫柔地用鼻尖輕觸訓練師掌心，傳遞安心的暖流！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'jadeturtle', speciesId: 'jadeturtle', dexNo: '#045', name: '翡翠聖靈龜',
    title: '背上小泉水的苔蘚庭園', backdrop: 'meadow',
    acts: [
      { text: '背殼上的翠玉苔蘚與迷你清泉在陽光下散發出清新的森林水氣。', anim: 'nap_sway', prop: 'leaf', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '兩隻小蝴蝶停在龜殼噴泉邊喝水休息，牠一動也不敢動生怕吵到客人！', anim: 'wobble_balance', prop: 'bubble', bubble: '❗', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '等蝴蝶飛走後才舒出一口大氣，慢悠悠地伸個懶腰露出滿足笑容！', anim: 'happy_munch', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'starcat', speciesId: 'starcat', dexNo: '#046', name: '星辰幻影貓',
    title: '踩出銀河腳印的星辰貓咪', backdrop: 'night',
    acts: [
      { text: '無聲無息躍上晶洞高處，雙尾搖擺時灑出冰藍色銀河星塵。', anim: 'sleep_sneak', prop: 'star', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '突然被地上會反光的星光點吸引，化身小獵豹撲過去追著光點跑！', anim: 'hop_bounce', prop: 'star', bubble: '❗', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '抱住那顆發光小星星舔舔爪子，跳進訓練師懷裡呼嚕呼嚕打盹！', anim: 'nap_sway', prop: 'hearts', bubble: '💤', sfx: 'purr', audioRhythm: THEATER_AUDIO_RHYTHMS.purr }
    ]
  },
  {
    id: 'floradeer', speciesId: 'floradeer', dexNo: '#047', name: '春之花鹿神',
    title: '春之花鹿神的櫻花甦醒禮', backdrop: 'sakura',
    acts: [
      { text: '盤踞櫻花與翡翠嫩芽的神聖鹿角微微亮起，迎來溫暖春風。', anim: 'glow_grow', prop: 'sakura', bubble: '🌸', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '每踏出優雅一步，腳邊枯草瞬間綻放出滿滿粉白嫩綠的小花！', anim: 'twirl_hug', prop: 'leaf', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer },
      { text: '溫柔垂下鹿角把一朵最美的小櫻花送到訓練師髮間！', anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush }
    ]
  },
  {
    id: 'solaleo', speciesId: 'solaleo', dexNo: '#048', name: '夏之炎獅王',
    title: '夏之炎獅王的太陽鬃毛吹整', backdrop: 'fire',
    acts: [
      { text: '剛睡醒的炎獅王發現太陽鬃毛睡得亂蓬蓬，對著溫泉鏡發愁。', anim: 'mirror_preen', prop: 'mirror', bubble: '❗', sfx: 'startle', audioRhythm: THEATER_AUDIO_RHYTHMS.startle },
      { text: '「吼——！」乾脆用力一甩頭迸發金色雷炎，一秒吹乾又蓬鬆！', anim: 'sneeze_fire', prop: 'fire_spark', bubble: '🔥', sfx: 'sneeze', audioRhythm: THEATER_AUDIO_RHYTHMS.sneeze },
      { text: '滿意地欣賞自己帥氣閃亮的夏陽鬃毛，霸氣又可愛地比出大讚！', anim: 'tail_thumbsup', prop: 'crown', bubble: '👍', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'zephyhawk', speciesId: 'zephyhawk', dexNo: '#049', name: '秋之風神鷹',
    title: '秋之風神鷹的楓葉空中特技', backdrop: 'night',
    acts: [
      { text: '立於高塔之巔望著秋夜星海，雙翼閃爍琥珀楓紅與星電微光。', anim: 'mirror_preen', prop: 'leaf', bubble: '🍁', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '迎著疾風俯衝劃過天際，捲起漫天發光紅葉在空中拼成巨型星環！', anim: 'glide_soar', prop: 'star', bubble: '⚡', sfx: 'zap', audioRhythm: THEATER_AUDIO_RHYTHMS.zap },
      { text: '穩穩落回塔欄，用尖喙小心接住最後一片楓葉當成紀念品送給你！', anim: 'sparkle_dazzle', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'genepig', speciesId: 'genepig', dexNo: '#050', name: '冬之創世玄武豬',
    title: '創世玄武豬的迷你世界樹盆栽', backdrop: 'snow',
    acts: [
      { text: '看似呆萌圓滾的玄武豬正專心照顧背上那株閃耀冰晶的小世界樹。', anim: 'glow_grow', prop: 'crystal', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '輕輕晃動身體替世界樹抖掉多餘積雪，還不小心打出個圓滾小哈欠！', anim: 'nap_sway', prop: 'snowflake', bubble: '💤', sfx: 'nap', audioRhythm: THEATER_AUDIO_RHYTHMS.nap },
      { text: '世界樹頂端結出一顆閃亮星果掉到鼻尖上，牠驚喜地搖起小尾巴！', anim: 'hop_bounce', prop: 'star', bubble: '❗', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'whalepig', speciesId: 'whalepig', dexNo: '#051', name: '深海珍珠鯨豬',
    title: '深海珍珠鯨豬的噴泉雜耍', backdrop: 'water',
    acts: [
      { text: '浮出靜謐湖面，頭頂小噴泉噴出晶瑩水柱把發光珍珠高高頂起！', anim: 'swim_splash', prop: 'pearl', bubble: '🫧', sfx: 'splash', audioRhythm: THEATER_AUDIO_RHYTHMS.splash },
      { text: '把珍珠拋到空中轉了兩圈，完美用圓圓豬鼻再一次穩穩接住！', anim: 'wobble_balance', prop: 'pearl', bubble: '✨', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '灑出一陣涼爽星光水霧彩虹，轉圈圈邀請大家一起來湖邊尋寶！', anim: 'sparkle_dazzle', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'soufflebear', speciesId: 'soufflebear', dexNo: '#052', name: '蓬蓬舒芙蕾熊',
    title: '舒芙蕾熊的現烤草莓出爐秀', backdrop: 'meadow',
    acts: [
      { text: '散發濃郁奶香的蓬鬆小熊剛端出金黃烤箱，頭頂草莓鮮紅欲滴！', anim: 'glow_grow', prop: 'strawberry', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '開心地原地抖了兩下「ㄉㄨㄞ ㄉㄨㄞ～」像極了剛做好的雲朵舒芙蕾！', anim: 'hop_bounce', prop: 'cake', bubble: '🍰', sfx: 'boing', audioRhythm: THEATER_AUDIO_RHYTHMS.boing },
      { text: '切下一塊最蓬鬆的蜂蜜舒芙蕾遞到訓練師面前，滿臉期待看著你！', anim: 'happy_munch', prop: 'cake', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  },
  {
    id: 'yuyubun', speciesId: 'yuyubun', dexNo: '#053', name: '鈺鈺兔',
    title: '櫻花樹下的星願小約定', backdrop: 'sakura',
    acts: [
      { text: '在櫻花樹下照著小鏡子，仔細整理頭頂小皇冠與金色星星蝴蝶結。', anim: 'mirror_preen', prop: 'mirror', bubble: '🪞', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: '看到訓練師走過來，害羞得長耳朵「噗！」地鼓成兩朵粉紅棉花糖！', anim: 'blush_puff', prop: 'sakura', bubble: '💕', sfx: 'blush', audioRhythm: THEATER_AUDIO_RHYTHMS.blush },
      { text: '轉一圈灑出滿天星光與愛心，開心撲進訓練師懷裡甜甜撒嬌！', anim: 'twirl_hug', prop: 'hearts', bubble: '✨', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  }
];

const OINK_THEATERS_BY_ID = Object.fromEntries(OINK_THEATERS.map(entry => [entry.speciesId, entry]));

function getCreatureTheater(speciesId) {
  if (OINK_THEATERS_BY_ID[speciesId]) return OINK_THEATERS_BY_ID[speciesId];
  const sp = SPECIES_DB[speciesId] || SPECIES_DB.mushroom;
  const elemBackdrop = {
    grass: 'meadow', fire: 'fire', water: 'water',
    electric: 'night', earth: 'forest', ice: 'snow', psychic: 'sakura'
  };
  return {
    id: sp.id,
    speciesId: sp.id,
    dexNo: sp.dexNo,
    name: sp.name,
    title: `${sp.name}的日常小劇場`,
    backdrop: elemBackdrop[sp.element] || 'meadow',
    acts: [
      { text: `${sp.name}正在奇幻草地上悠閒地散步，好奇地東張西望。`, anim: 'hop_bounce', prop: 'leaf', bubble: '🎵', sfx: 'oink', audioRhythm: THEATER_AUDIO_RHYTHMS.oink },
      { text: `突然閃過一道奇幻星光，讓${sp.name}興奮得在原地轉起圈圈！`, anim: 'sparkle_dazzle', prop: 'star', bubble: '✨', sfx: 'sparkle', audioRhythm: THEATER_AUDIO_RHYTHMS.sparkle },
      { text: `${sp.name}開心地跑到訓練師身邊，綻放出最治癒的笑容！`, anim: 'blush_puff', prop: 'hearts', bubble: '💕', sfx: 'cheer', audioRhythm: THEATER_AUDIO_RHYTHMS.cheer }
    ]
  };
}




