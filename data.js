/* =========================================================================
   Oinklings 遊戲資料庫與地圖定義 (data.js)
   包含：14 種奇幻豬豬圖鑑、27 種技能與升級領悟表、性格、飾品料理、新手村與熔岩溫泉鄉地圖
   ========================================================================= */

const ELEMENT_INFO = {
  grass:    { label: '草', badgeClass: 'badge-grass',    color: '#4CA66B' },
  fire:     { label: '火', badgeClass: 'badge-fire',     color: '#E56343' },
  water:    { label: '水', badgeClass: 'badge-water',    color: '#3B98C6' },
  electric: { label: '電', badgeClass: 'badge-electric', color: '#D69A15' },
  earth:    { label: '土', badgeClass: 'badge-earth',    color: '#9C6B3B' }
};

const TYPE_ADVANTAGE = {
  grass:    ['water', 'earth'],
  water:    ['fire'],
  fire:     ['grass'],
  electric: ['water'],
  earth:    ['electric', 'fire']
};

const STATUS_INFO = {
  wet:       { label: '💧 潮濕', className: 'status-wet',       turns: 3 },
  flammable: { label: '🌿 易燃', className: 'status-flammable', turns: 3 },
  paralyzed: { label: '⚡ 麻痺', className: 'status-paralyzed', turns: 1 },
  poison:    { label: '☠️ 中毒', className: 'status-poison',    turns: 3 }
};

const SKILLS_DB = {
  spore_powder:      { id: 'spore_powder',      name: '孢子粉',     element: 'grass',    power: 10, inflictStatus: 'flammable', statusChance: 1.0,  desc: '威力10 · 必附【易燃】' },
  mushroom_bonk:     { id: 'mushroom_bonk',     name: '香菇頭槌',   element: 'grass',    power: 18, desc: '威力18 · 草系撞擊' },
  vine_tickle:       { id: 'vine_tickle',       name: '藤蔓撓癢',   element: 'grass',    power: 14, inflictStatus: 'flammable', statusChance: 0.5,  desc: '威力14 · 50%附【易燃】' },
  forest_crown_slam: { id: 'forest_crown_slam', name: '森林巨槌',   element: 'grass',    power: 24, desc: '威力24 · 菇王專屬重擊' },

  chili_spark:       { id: 'chili_spark',       name: '辣椒火花',   element: 'fire',     power: 15, desc: '威力15 · 引爆【易燃】' },
  pepper_dash:       { id: 'pepper_dash',       name: '噴火衝撞',   element: 'fire',     power: 20, desc: '威力20 · 強力火系衝刺' },
  warm_sneeze:       { id: 'warm_sneeze',       name: '鼻孔噴嚏',   element: 'fire',     power: 12, desc: '威力12 · 快速火苗連彈' },
  magma_charge:      { id: 'magma_charge',      name: '熔岩爆衝',   element: 'fire',     power: 25, desc: '威力25 · 引爆【易燃】猛擊' },
  lava_jet:          { id: 'lava_jet',          name: '熔岩噴射',   element: 'fire',     power: 22, desc: '威力22 · 引爆【易燃】火柱' },
  heat_shield:       { id: 'heat_shield',       name: '高溫護體',   element: 'fire',     power: 0,  shieldTurns: 2, healPct: 0.16, desc: '減傷護盾 2 回合＋小幅回血' },

  mud_splash:        { id: 'mud_splash',        name: '泥巴水花',   element: 'water',    power: 11, inflictStatus: 'wet',       statusChance: 1.0,  desc: '威力11 · 必附【潮濕】' },
  bubble_pop:        { id: 'bubble_pop',        name: '七彩泡泡',   element: 'water',    power: 17, desc: '威力17 · 水系彈跳攻擊' },
  aqua_crown:        { id: 'aqua_crown',        name: '水冠波紋',   element: 'water',    power: 14, inflictStatus: 'wet',       statusChance: 0.6,  desc: '威力14 · 60%附【潮濕】' },
  tidal_surge:       { id: 'tidal_surge',       name: '巨浪衝擊',   element: 'water',    power: 24, inflictStatus: 'wet',       statusChance: 0.4,  desc: '威力24 · 40%附【潮濕】' },
  hot_splash:        { id: 'hot_splash',        name: '熱水潑濺',   element: 'water',    power: 15, inflictStatus: 'wet',       statusChance: 1.0,  desc: '威力15 · 必附【潮濕】' },
  onsen_heal:        { id: 'onsen_heal',        name: '溫泉療癒',   element: 'water',    power: 0,  healPct: 0.38, clearStatus: true, desc: '回復 38% 體力並淨化狀態' },
  steam_cannon:      { id: 'steam_cannon',      name: '高壓蒸氣砲', element: 'water',    power: 27, inflictStatus: 'wet',       statusChance: 0.75, desc: '威力27 · 75%附【潮濕】' },

  cloud_zap:         { id: 'cloud_zap',         name: '綿雲電擊',   element: 'electric', power: 15, desc: '威力15 · 連鎖【潮濕】麻痺' },
  thunder_wag:       { id: 'thunder_wag',       name: '閃電搖尾',   element: 'electric', power: 19, desc: '威力19 · 強勁電流' },
  static_nuzzle:     { id: 'static_nuzzle',     name: '靜電蹭蹭',   element: 'electric', power: 11, inflictStatus: 'paralyzed', statusChance: 0.35, desc: '威力11 · 35%直接【麻痺】' },
  storm_bolt:        { id: 'storm_bolt',        name: '轟雷落擊',   element: 'electric', power: 24, desc: '威力24 · 連鎖【潮濕】麻痺' },

  truffle_dig:       { id: 'truffle_dig',       name: '松露突進',   element: 'earth',    power: 18, desc: '威力18 · 土系紮實衝撞' },
  stone_slam:        { id: 'stone_slam',        name: '大地重踏',   element: 'earth',    power: 22, desc: '威力22 · 震撼地面重擊' },
  crystal_prism:     { id: 'crystal_prism',     name: '水晶稜光',   element: 'earth',    power: 20, inflictStatus: 'flammable', statusChance: 0.5,  desc: '威力20 · 50%附【易燃】' },
  amber_dust:        { id: 'amber_dust',        name: '琥珀粉塵',   element: 'earth',    power: 13, inflictStatus: 'flammable', statusChance: 0.85, desc: '威力13 · 85%附【易燃】' },
  mud_throw:         { id: 'mud_throw',         name: '泥漿投擲',   element: 'earth',    power: 20, desc: '威力20 · 滾燙火山泥重擊' },
  toxic_fumes:       { id: 'toxic_fumes',       name: '毒氣煙霧',   element: 'earth',    power: 11, inflictStatus: 'poison',    statusChance: 1.0,  desc: '威力11 · 必附【中毒】扣血' }
};

const SPECIES_DB = {
  mushroom: {
    id: 'mushroom', dexNo: '#001', name: '蘑菇豬', element: 'grass', baseHp: 44, atk: 11, def: 10, spd: 11,
    evolveTo: 'mushroom_king', evolveLevel: 7,
    habitat: '常出沒於森林樹蔭旁（Lv.7 進化）',
    lore: '頭頂的紅白小蘑菇會在夜晚發出暖光，打噴嚏時會飄出讓物品變得容易點燃的奇幻孢子。',
    skills: ['spore_powder', 'mushroom_bonk', 'vine_tickle', 'mud_splash']
  },
  mushroom_king: {
    id: 'mushroom_king', dexNo: '#002', name: '菇王豬', element: 'grass', baseHp: 62, atk: 16, def: 14, spd: 13,
    habitat: '由蘑菇豬於 Lv.7 進化而成',
    lore: '戴上金色王冠的森林守護者，披風上的苔蘚散發著森林清香，一記頭槌便能撼動樹冠。',
    skills: ['spore_powder', 'forest_crown_slam', 'vine_tickle', 'mud_splash']
  },
  chili: {
    id: 'chili', dexNo: '#003', name: '辣椒豬', element: 'fire', baseHp: 40, atk: 13, def: 8, spd: 13,
    evolveTo: 'lava_boar', evolveLevel: 7,
    habitat: '常出沒於石板路與營火周邊（Lv.7 進化）',
    lore: '興奮時鼻孔會噗噗冒出小火花，彎彎的紅辣椒尾巴是全身最辣、最有精神的地方。',
    skills: ['chili_spark', 'pepper_dash', 'warm_sneeze', 'spore_powder']
  },
  lava_boar: {
    id: 'lava_boar', dexNo: '#004', name: '熔岩野豬', element: 'fire', baseHp: 60, atk: 19, def: 12, spd: 15,
    habitat: '由辣椒豬於 Lv.7 進化而成（亦現身於溫泉鄉）',
    lore: '長出威風捲曲獠牙的火焰猛豬，背脊流動著溫暖熔岩，擅長引爆敵人身上的易燃孢子。',
    skills: ['chili_spark', 'magma_charge', 'pepper_dash', 'stone_slam']
  },
  bubble: {
    id: 'bubble', dexNo: '#005', name: '泡泡豬', element: 'water', baseHp: 46, atk: 10, def: 11, spd: 11,
    evolveTo: 'wave_pig', evolveLevel: 7,
    habitat: '常出沒於村莊小水池畔（Lv.7 進化）',
    lore: '身體像果凍與露水般晶瑩剔透，頭頂的小水冠能凝結空氣中的水氣吹出不會破的泡泡。',
    skills: ['mud_splash', 'bubble_pop', 'aqua_crown', 'cloud_zap']
  },
  wave_pig: {
    id: 'wave_pig', dexNo: '#006', name: '海浪豬', element: 'water', baseHp: 64, atk: 15, def: 16, spd: 13,
    habitat: '由泡泡豬於 Lv.7 進化而成',
    lore: '頂著三叉水冠與浪花鬃毛的海洋紳士，走過的地方會留下一片讓電系招式威力倍增的潮濕水漬。',
    skills: ['mud_splash', 'tidal_surge', 'aqua_crown', 'cloud_zap']
  },
  cloud: {
    id: 'cloud', dexNo: '#007', name: '綿雲豬', element: 'electric', baseHp: 41, atk: 12, def: 9, spd: 15,
    evolveTo: 'thunder_cloud', evolveLevel: 7,
    habitat: '常出沒於陽光草原坡地（Lv.7 進化）',
    lore: '全身蓬鬆得像剛出爐的舒芙蕾雲朵，開心地搖晃閃電尾巴時會產生溫暖的靜電。',
    skills: ['cloud_zap', 'thunder_wag', 'static_nuzzle', 'mud_splash']
  },
  thunder_cloud: {
    id: 'thunder_cloud', dexNo: '#008', name: '雷雲豬', element: 'electric', baseHp: 58, atk: 18, def: 13, spd: 18,
    habitat: '由綿雲豬於 Lv.7 進化而成',
    lore: '披著金色雷光蓬毛的暴風雲小豬，雙角與分叉電尾交織著清脆的轟鳴電流。',
    skills: ['cloud_zap', 'storm_bolt', 'thunder_wag', 'mud_splash']
  },
  truffle: {
    id: 'truffle', dexNo: '#009', name: '松露豬', element: 'earth', baseHp: 52, atk: 13, def: 13, spd: 10,
    habitat: '秘密果園限定・稀有土系豬豬',
    lore: '嗅覺無比靈敏的土系美食家，背上背著會散發迷人香氣的珍貴黑松露，深受老農波比喜愛。',
    skills: ['truffle_dig', 'stone_slam', 'amber_dust', 'mud_splash']
  },
  crystal: {
    id: 'crystal', dexNo: '#010', name: '水晶豬', element: 'earth', baseHp: 50, atk: 15, def: 14, spd: 14,
    habitat: '秘密果園／夜晚草叢限定・稀有土系豬豬',
    lore: '體表閃耀著夢幻紫水晶簇的神秘生物，日光穿過晶體時會折射出如風鈴般清脆的共鳴聲。',
    skills: ['crystal_prism', 'stone_slam', 'amber_dust', 'cloud_zap']
  },
  onsenpig: {
    id: 'onsenpig', dexNo: '#011', name: '溫泉蛋豬', element: 'water', baseHp: 52, atk: 13, def: 13, spd: 12,
    evolveTo: 'steamhog', evolveLevel: 12,
    habitat: '熔岩溫泉鄉限定（Lv.12 進化為蒸氣巨豬）',
    lore: '圓滾滾像剛出鍋的白煮溫泉蛋，頭上永遠頂著一條摺得整整齊齊的小毛巾，泡湯時最會使用溫柔的療癒泉水。',
    skills: ['hot_splash', 'onsen_heal', 'bubble_pop', 'spore_powder']
  },
  sulfboar: {
    id: 'sulfboar', dexNo: '#012', name: '硫磺野豬', element: 'earth', baseHp: 58, atk: 17, def: 14, spd: 13,
    habitat: '熔岩溫泉鄉・火山岩坡地限定',
    lore: '披著黃褐色厚實毛皮、嘴邊長著俐落白獠牙的火山居民，鼻孔時常噗噗噴出帶有獨特氣味的硫磺毒煙。',
    skills: ['mud_throw', 'toxic_fumes', 'stone_slam', 'amber_dust']
  },
  magmapig: {
    id: 'magmapig', dexNo: '#013', name: '岩漿史萊姆豬', element: 'fire', baseHp: 54, atk: 18, def: 12, spd: 15,
    habitat: '熔岩溫泉鄉・溫泉地熱口限定',
    lore: '半透明橘紅果凍般的滾燙身體裡看得見噗通跳動的熔岩氣泡，能張開高溫火焰護體抵禦強烈攻勢。',
    skills: ['lava_jet', 'heat_shield', 'chili_spark', 'spore_powder']
  },
  steamhog: {
    id: 'steamhog', dexNo: '#014', name: '蒸氣巨豬', element: 'water', baseHp: 74, atk: 19, def: 18, spd: 14,
    habitat: '由溫泉蛋豬於 Lv.12 進化而成',
    lore: '背上長著兩座茶壺蓋般的白色蒸氣閥、頭頂大浴巾的溫泉湯屋守護神，一聲鼻息就能轟出超高壓蒸氣砲。',
    skills: ['steam_cannon', 'onsen_heal', 'hot_splash', 'cloud_zap']
  }
};

const SPECIES_ORDER = [
  'mushroom', 'mushroom_king',
  'chili', 'lava_boar',
  'bubble', 'wave_pig',
  'cloud', 'thunder_cloud',
  'truffle', 'crystal',
  'onsenpig', 'sulfboar', 'magmapig', 'steamhog'
];
const STARTER_SPECIES = ['mushroom', 'chili', 'bubble', 'cloud'];

// v1.4 升級領悟技能對照表（於 Lv.5、Lv.8、Lv.12 自動領悟，超過 4 招可選擇遺忘替換並永久保留於道場池）
const LEVEL_LEARN_SKILLS = {
  mushroom:      { 5: 'toxic_fumes', 8: 'chili_spark',  12: 'onsen_heal' },
  mushroom_king: { 5: 'toxic_fumes', 8: 'chili_spark',  12: 'onsen_heal' },
  chili:         { 5: 'heat_shield', 8: 'lava_jet',     12: 'mud_throw' },
  lava_boar:     { 5: 'heat_shield', 8: 'lava_jet',     12: 'toxic_fumes' },
  bubble:        { 5: 'onsen_heal',  8: 'hot_splash',   12: 'steam_cannon' },
  wave_pig:      { 5: 'onsen_heal',  8: 'hot_splash',   12: 'steam_cannon' },
  cloud:         { 5: 'hot_splash',  8: 'toxic_fumes',  12: 'storm_bolt' },
  thunder_cloud: { 5: 'hot_splash',  8: 'toxic_fumes',  12: 'heat_shield' },
  truffle:       { 5: 'toxic_fumes', 8: 'mud_throw',    12: 'onsen_heal' },
  crystal:       { 5: 'hot_splash',  8: 'heat_shield',  12: 'steam_cannon' },
  onsenpig:      { 5: 'cloud_zap',   8: 'aqua_crown',   12: 'steam_cannon' },
  steamhog:      { 5: 'heat_shield', 8: 'lava_jet',     12: 'tidal_surge' },
  sulfboar:      { 5: 'chili_spark', 8: 'heat_shield',  12: 'lava_jet' },
  magmapig:      { 5: 'mud_throw',   8: 'toxic_fumes',  12: 'magma_charge' }
};

// v1.2 豬豬性格系統（5 種可愛性格與能力修正）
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
  }
];

/* =========================================================================
   地圖矩陣與場景設定（新手村 + 秘密果園 + 技能道場 + 第二章「熔岩溫泉鄉」）
   ========================================================================= */
const TILE_SIZE = 44;
const MAP_COLS = 22;
const MAP_ROWS = 21;

// 新手村代碼：
// 0草地, 1石板路, 2水池, 3森林樹木, 4治癒泉水, 5花叢草地, 6果樹, 7秘密奇異樹,
// 8果園豐收籃, 9果園花瓣草地, 10發光奇蹟果樹, 11牧場木柵欄草地, 12牧場入口拱門,
// 13技能道場小屋本體, 14技能道場門口地墊, 15溫泉山道出口（前往熔岩溫泉鄉）
const VILLAGE_MAP = [
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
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
  [3,0,0,0,0,0,0,1,1,0,0,5,0,0,3,3,6,6,6,6,3,3],
  [3,0,0,5,0,0,0,0,1,1,0,0,0,3,3,3,3,3,3,3,3,3],
  [3,3,0,0,0,0,5,0,0,1,1,1,1,1,1,1,1,1,1,1,1,15],
  [3,0,0,0,0,0,0,0,0,1,1,0,5,0,0,0,3,3,3,3,3,3],
  [3,0,5,0,0,3,0,0,0,0,0,0,0,0,3,3,3,3,3,3,3,3],
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3]
];

// 第二章「熔岩溫泉鄉 (Lava Spa)」地圖代碼：
// 1石板湯道, 16火山岩壁, 17冒氣藍色溫泉池, 18暖橘火山沙岩草地(可遇敵),
// 19返回新手村入口, 20奇蹟溫泉治癒池, 21奇蹟大湯屋本體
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
  [16,18,18,18,16,18,18,18,18,18,18,18,16,18,18,18,18,18,18,18,18,16],
  [16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16,16]
];

const RANCH_BOUNDS = { minTx: 1, maxTx: 4, minTy: 9, maxTy: 11 };
const RANCH_GATE_POS = { tx: 4, ty: 11 };
const DOJO_BOUNDS = { minTx: 2, maxTx: 4, minTy: 2, maxTy: 3 };
const DOJO_DOOR_POS = { tx: 3, ty: 4 };
const VILLAGE_SPA_EXIT = { tx: 21, ty: 17 };
const SPA_VILLAGE_EXIT = { tx: 0, ty: 17 };
const SPA_HEAL_POS = { tx: 9, ty: 10 };
const BOBBI_POS = { tx: 19, ty: 4 };
const AMEI_POS = { tx: 11, ty: 4 };
const BATHHOUSE_BOUNDS = { minTx: 8, maxTx: 12, minTy: 1, maxTy: 3 };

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
  { x: 14 * TILE_SIZE + 4, y: 17 * TILE_SIZE - 4 }
];

const SPA_LAMPS = [
  { x: 7 * TILE_SIZE + 10,  y: 4 * TILE_SIZE + 12 },
  { x: 13 * TILE_SIZE + 34, y: 4 * TILE_SIZE + 12 },
  { x: 10 * TILE_SIZE + 22, y: 12 * TILE_SIZE - 4 },
  { x: 5 * TILE_SIZE + 6,   y: 12 * TILE_SIZE - 4 },
  { x: 15 * TILE_SIZE + 36, y: 12 * TILE_SIZE - 4 },
  { x: 2 * TILE_SIZE + 12,  y: 17 * TILE_SIZE - 4 }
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
  { speciesId: 'onsenpig', homeTx: 3,  homeTy: 5,  level: 9 },
  { speciesId: 'sulfboar', homeTx: 16, homeTy: 4,  level: 10 },
  { speciesId: 'magmapig', homeTx: 14, homeTy: 8,  level: 10 },
  { speciesId: 'onsenpig', homeTx: 17, homeTy: 14, level: 10 },
  { speciesId: 'lava_boar', homeTx: 6, homeTy: 15, level: 11 },
  { speciesId: 'magmapig', homeTx: 13, homeTy: 17, level: 11 },
  { speciesId: 'crystal',  homeTx: 19, homeTy: 9,  level: 10, nightOnly: true }
];
