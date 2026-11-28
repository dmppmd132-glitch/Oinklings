/* =========================================================================
   Oinklings 遊戲資料庫與地圖定義 (data.js) - v2.1 世界觀擴充版
   包含：20 種完整連續奇幻夥伴圖鑑（#001-#020）、4 大種族被動特性、
         39 種技能與雙屬性支援、性格、飾品料理、新手村、熔岩溫泉鄉與第三章「迷霧橡果森林」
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
  poison:    { label: '☠️ 中毒', className: 'status-poison',    turns: 3 },
  slowed:    { label: '🍃 減速', className: 'status-slowed',    turns: 3 }
};

// v2.0 種族專屬被動特性系統（依據 SPECIES_DB[id].speciesGroup 套用）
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
  }
};

const SKILLS_DB = {
  // --- 草系技能 ---
  spore_powder:      { id: 'spore_powder',      name: '孢子粉',     element: 'grass',    power: 10, contact: false, inflictStatus: 'flammable', statusChance: 1.0,  desc: '威力10 · 必附【易燃】' },
  mushroom_bonk:     { id: 'mushroom_bonk',     name: '香菇頭槌',   element: 'grass',    power: 18, contact: true,  desc: '威力18 · 近身草系撞擊' },
  vine_tickle:       { id: 'vine_tickle',       name: '藤蔓撓癢',   element: 'grass',    power: 14, contact: true,  inflictStatus: 'flammable', statusChance: 0.5,  desc: '威力14 · 近身 · 50%附【易燃】' },
  forest_crown_slam: { id: 'forest_crown_slam', name: '森林巨槌',   element: 'grass',    power: 24, contact: true,  desc: '威力24 · 近身 · 菇王專屬重擊' },
  seed_machine_gun:  { id: 'seed_machine_gun',  name: '種子機關槍', element: 'grass',    power: 19, contact: false, desc: '威力19 · 遠程高速連射橡果籽' },
  cheek_hoard:       { id: 'cheek_hoard',       name: '頰囊囤積',   element: 'grass',    power: 0,  contact: false, healPct: 0.35, desc: '咀嚼囤積樹果 · 回復 35% 體力' },
  timber_smash:      { id: 'timber_smash',      name: '巨木重擊',   element: 'grass',    power: 27, contact: true,  desc: '威力27 · 近身 · 揮動巨尾轟擊' },
  cotton_spore:      { id: 'cotton_spore',      name: '綿孢子',     element: 'grass',    power: 10, contact: false, inflictStatus: 'slowed', statusChance: 1.0, spdDebuffTurns: 3, desc: '威力10 · 必附【減速】降低對手速度' },
  hyper_combo:       { id: 'hyper_combo',       name: '極速連擊',   element: 'grass',    power: 24, contact: true,  priority: 1, desc: '威力24 · 近身 · 先制高速連打' },

  // --- 火系技能 ---
  chili_spark:       { id: 'chili_spark',       name: '辣椒火花',   element: 'fire',     power: 15, contact: false, desc: '威力15 · 引爆【易燃】' },
  pepper_dash:       { id: 'pepper_dash',       name: '噴火衝撞',   element: 'fire',     power: 20, contact: true,  desc: '威力20 · 近身 · 強力火系衝刺' },
  warm_sneeze:       { id: 'warm_sneeze',       name: '鼻孔噴嚏',   element: 'fire',     power: 12, contact: false, desc: '威力12 · 快速火苗連彈' },
  magma_charge:      { id: 'magma_charge',      name: '熔岩爆衝',   element: 'fire',     power: 25, contact: true,  desc: '威力25 · 近身 · 引爆【易燃】猛擊' },
  lava_jet:          { id: 'lava_jet',          name: '熔岩噴射',   element: 'fire',     power: 22, contact: false, desc: '威力22 · 引爆【易燃】火柱' },
  heat_shield:       { id: 'heat_shield',       name: '高溫護體',   element: 'fire',     power: 0,  contact: false, shieldTurns: 2, healPct: 0.16, desc: '減傷護盾 2 回合＋小幅回血' },

  // --- 水系技能 ---
  mud_splash:        { id: 'mud_splash',        name: '泥巴水花',   element: 'water',    power: 11, contact: false, inflictStatus: 'wet',       statusChance: 1.0,  desc: '威力11 · 必附【潮濕】' },
  bubble_pop:        { id: 'bubble_pop',        name: '七彩泡泡',   element: 'water',    power: 17, contact: false, desc: '威力17 · 水系彈跳攻擊' },
  aqua_crown:        { id: 'aqua_crown',        name: '水冠波紋',   element: 'water',    power: 14, contact: false, inflictStatus: 'wet',       statusChance: 0.6,  desc: '威力14 · 60%附【潮濕】' },
  tidal_surge:       { id: 'tidal_surge',       name: '巨浪衝擊',   element: 'water',    power: 24, contact: true,  inflictStatus: 'wet',       statusChance: 0.4,  desc: '威力24 · 近身 · 40%附【潮濕】' },
  hot_splash:        { id: 'hot_splash',        name: '熱水潑濺',   element: 'water',    power: 15, contact: false, inflictStatus: 'wet',       statusChance: 1.0,  desc: '威力15 · 必附【潮濕】' },
  onsen_heal:        { id: 'onsen_heal',        name: '溫泉療癒',   element: 'water',    power: 0,  contact: false, healPct: 0.38, clearStatus: true, desc: '回復 38% 體力並淨化狀態' },
  steam_cannon:      { id: 'steam_cannon',      name: '高壓蒸氣砲', element: 'water',    power: 27, contact: false, inflictStatus: 'wet',       statusChance: 0.75, desc: '威力27 · 75%附【潮濕】' },

  // --- 電系技能 ---
  cloud_zap:         { id: 'cloud_zap',         name: '綿雲電擊',   element: 'electric', power: 15, contact: false, desc: '威力15 · 連鎖【潮濕】麻痺' },
  thunder_wag:       { id: 'thunder_wag',       name: '閃電搖尾',   element: 'electric', power: 19, contact: true,  desc: '威力19 · 近身 · 強勁電流' },
  static_nuzzle:     { id: 'static_nuzzle',     name: '靜電蹭蹭',   element: 'electric', power: 11, contact: true,  inflictStatus: 'paralyzed', statusChance: 0.35, desc: '威力11 · 近身 · 35%直接【麻痺】' },
  storm_bolt:        { id: 'storm_bolt',        name: '轟雷落擊',   element: 'electric', power: 24, contact: false, desc: '威力24 · 連鎖【潮濕】麻痺' },
  quick_flash:       { id: 'quick_flash',       name: '電光一閃',   element: 'electric', power: 16, contact: true,  priority: 1, desc: '威力16 · 近身 · 疾風先制突襲' },
  moonlight_bolt:    { id: 'moonlight_bolt',    name: '月光閃電',   element: 'electric', power: 25, contact: false, desc: '威力25 · 月華電弧連鎖【潮濕】' },

  // --- 土系技能 ---
  truffle_dig:       { id: 'truffle_dig',       name: '松露突進',   element: 'earth',    power: 18, contact: true,  desc: '威力18 · 近身 · 土系紮實衝撞' },
  stone_slam:        { id: 'stone_slam',        name: '大地重踏',   element: 'earth',    power: 22, contact: true,  desc: '威力22 · 近身 · 震撼地面重擊' },
  crystal_prism:     { id: 'crystal_prism',     name: '水晶稜光',   element: 'earth',    power: 20, contact: false, inflictStatus: 'flammable', statusChance: 0.5,  desc: '威力20 · 50%附【易燃】' },
  amber_dust:        { id: 'amber_dust',        name: '琥珀粉塵',   element: 'earth',    power: 13, contact: false, inflictStatus: 'flammable', statusChance: 0.85, desc: '威力13 · 85%附【易燃】' },
  mud_throw:         { id: 'mud_throw',         name: '泥漿投擲',   element: 'earth',    power: 20, contact: false, desc: '威力20 · 滾燙火山泥重擊' },
  toxic_fumes:       { id: 'toxic_fumes',       name: '毒氣煙霧',   element: 'earth',    power: 11, contact: false, inflictStatus: 'poison',    statusChance: 1.0,  desc: '威力11 · 必附【中毒】扣血' },
  earth_guard:       { id: 'earth_guard',       name: '大地守護',   element: 'earth',    power: 0,  contact: false, shieldTurns: 2, healPct: 0.22, desc: '岩木護盾 2 回合＋回復 22% 體力' },
  roll_tackle:       { id: 'roll_tackle',       name: '滾動衝撞',   element: 'earth',    power: 18, contact: true,  desc: '威力18 · 近身 · 縮成栗子球滾撞' },
  spike_defense:     { id: 'spike_defense',     name: '尖刺防禦',   element: 'earth',    power: 0,  contact: false, shieldTurns: 2, healPct: 0.14, desc: '架起尖刺護盾 2 回合＋小幅回血' },
  thousand_needles:  { id: 'thousand_needles',  name: '千針齊發',   element: 'earth',    power: 26, contact: false, desc: '威力26 · 漫天鋼針齊射穿透防線' },
  iron_counter:      { id: 'iron_counter',      name: '鐵壁反擊',   element: 'earth',    power: 22, contact: true,  shieldTurns: 1, desc: '威力22 · 近身 · 撞擊並張開 1 回合鐵壁' }
};

const SPECIES_DB = {
  mushroom: {
    id: 'mushroom', dexNo: '#001', name: '蘑菇豬', speciesGroup: 'pig', element: 'grass', baseHp: 44, atk: 11, def: 10, spd: 11,
    evolveTo: 'mushroom_king', evolveLevel: 7,
    habitat: '常出沒於森林樹蔭旁（Lv.7 進化）',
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
    habitat: '秘密果園／夜晚草叢限定・稀有土系豬豬',
    lore: '體表閃耀著夢幻紫水晶簇的神秘生物，日光穿過晶體時會折射出如風鈴般清脆的共鳴聲。',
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

  // === v2.0 打破全豬陣容：6 隻全新 Q 版奇幻小動物（連續編號 #015 ～ #020）===
  acornrel: {
    id: 'acornrel', dexNo: '#015', name: '橡果松鼠', enName: 'Acornrel', speciesGroup: 'squirrel',
    element: 'grass', baseHp: 46, atk: 13, def: 10, spd: 15,
    evolveTo: 'flufflord', evolveLevel: 14,
    habitat: '迷霧橡果森林限定（Lv.14 進化為蓬尾大將軍）',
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
    habitat: '由蒲公英兔於 Lv.14 進化而成（草／電雙屬性）',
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
  'chesthog', 'spikeking'
];
const STARTER_SPECIES = ['mushroom', 'chili', 'bubble', 'cloud'];

// v1.4 升級領悟技能對照表（於 Lv.5、Lv.8、Lv.12 自動領悟，超過 4 招可選擇遺忘替換並永久保留於道場池）
const LEVEL_LEARN_SKILLS = {
  mushroom:      { 5: 'toxic_fumes',    8: 'chili_spark',      12: 'onsen_heal' },
  mushroom_king: { 5: 'toxic_fumes',    8: 'chili_spark',      12: 'onsen_heal' },
  chili:         { 5: 'heat_shield',    8: 'lava_jet',         12: 'mud_throw' },
  lava_boar:     { 5: 'heat_shield',    8: 'lava_jet',         12: 'toxic_fumes' },
  bubble:        { 5: 'onsen_heal',     8: 'hot_splash',       12: 'steam_cannon' },
  wave_pig:      { 5: 'onsen_heal',     8: 'hot_splash',       12: 'steam_cannon' },
  cloud:         { 5: 'hot_splash',     8: 'toxic_fumes',      12: 'storm_bolt' },
  thunder_cloud: { 5: 'hot_splash',     8: 'toxic_fumes',      12: 'heat_shield' },
  truffle:       { 5: 'toxic_fumes',    8: 'mud_throw',        12: 'onsen_heal' },
  crystal:       { 5: 'hot_splash',     8: 'heat_shield',      12: 'steam_cannon' },
  onsenpig:      { 5: 'cloud_zap',      8: 'aqua_crown',       12: 'steam_cannon' },
  steamhog:      { 5: 'heat_shield',    8: 'lava_jet',         12: 'tidal_surge' },
  sulfboar:      { 5: 'chili_spark',    8: 'heat_shield',      12: 'lava_jet' },
  magmapig:      { 5: 'mud_throw',      8: 'toxic_fumes',      12: 'magma_charge' },
  acornrel:      { 5: 'amber_dust',     8: 'stone_slam',       12: 'timber_smash' },
  flufflord:     { 5: 'amber_dust',     8: 'stone_slam',       12: 'toxic_fumes' },
  dandebun:      { 5: 'spore_powder',   8: 'thunder_wag',      12: 'moonlight_bolt' },
  lunabun:       { 5: 'spore_powder',   8: 'storm_bolt',       12: 'onsen_heal' },
  chesthog:      { 5: 'toxic_fumes',    8: 'stone_slam',       12: 'thousand_needles' },
  spikeking:     { 5: 'toxic_fumes',    8: 'earth_guard',      12: 'mud_throw' }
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
  }
];

/* =========================================================================
   地圖矩陣與場景設定（新手村 + 秘密果園 + 技能道場 + 熔岩溫泉鄉 + 第三章「迷霧橡果森林」）
   ========================================================================= */
const TILE_SIZE = 44;
const MAP_COLS = 22;
const MAP_ROWS = 21;

// 新手村代碼：
// 0草地, 1石板路, 2水池, 3森林樹木, 4治癒泉水, 5花叢草地, 6果樹, 7秘密奇異樹,
// 8果園豐收籃, 9果園花瓣草地, 10發光奇蹟果樹, 11牧場木柵欄草地, 12牧場入口拱門,
// 13技能道場小屋本體, 14技能道場門口地墊, 15溫泉山道出口（前往第二章熔岩溫泉鄉）,
// 22森林小徑入口（位於左側西邊，前往第三章「迷霧橡果森林」）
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
  [22,1,1,1,1,1,1,1,1,0,0,5,0,0,3,3,6,6,6,6,3,3],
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

const RANCH_BOUNDS = { minTx: 1, maxTx: 4, minTy: 9, maxTy: 11 };
const RANCH_GATE_POS = { tx: 4, ty: 11 };
const DOJO_BOUNDS = { minTx: 2, maxTx: 4, minTy: 2, maxTy: 3 };
const DOJO_DOOR_POS = { tx: 3, ty: 4 };
const VILLAGE_SPA_EXIT = { tx: 21, ty: 17 };
const SPA_VILLAGE_EXIT = { tx: 0, ty: 17 };
const SPA_HEAL_POS = { tx: 9, ty: 10 };
const VILLAGE_FOREST_EXIT = { tx: 0, ty: 15 };
const FOREST_VILLAGE_EXIT = { tx: 21, ty: 15 };
const FOREST_HEAL_POS = { tx: 12, ty: 9 };
const BOBBI_POS = { tx: 19, ty: 4 };
const AMEI_POS = { tx: 11, ty: 4 };
const LEO_POS = { tx: 5, ty: 4 };
const BATHHOUSE_BOUNDS = { minTx: 8, maxTx: 12, minTy: 1, maxTy: 3 };

// 第 3 位道館頭目「森林管理員・里歐」王牌陣容（Lv.14 三打三）
const LEO_BOSS_TEAM = [
  { speciesId: 'flufflord', level: 14 },
  { speciesId: 'lunabun',   level: 14 },
  { speciesId: 'spikeking', level: 14 }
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
  { speciesId: 'onsenpig',  homeTx: 3,  homeTy: 5,  level: 9 },
  { speciesId: 'sulfboar',  homeTx: 16, homeTy: 4,  level: 10 },
  { speciesId: 'magmapig',  homeTx: 14, homeTy: 8,  level: 10 },
  { speciesId: 'onsenpig',  homeTx: 17, homeTy: 14, level: 10 },
  { speciesId: 'lava_boar', homeTx: 6,  homeTy: 15, level: 11 },
  { speciesId: 'magmapig',  homeTx: 13, homeTy: 17, level: 11 },
  { speciesId: 'crystal',   homeTx: 19, homeTy: 9,  level: 10, nightOnly: true }
];

const FOREST_WILD_SPAWN_ZONES = [
  { speciesId: 'acornrel', homeTx: 15, homeTy: 4,  level: 11 },
  { speciesId: 'dandebun', homeTx: 18, homeTy: 7,  level: 12 },
  { speciesId: 'chesthog', homeTx: 14, homeTy: 12, level: 12 },
  { speciesId: 'acornrel', homeTx: 4,  homeTy: 10, level: 12 },
  { speciesId: 'dandebun', homeTx: 5,  homeTy: 15, level: 13 },
  { speciesId: 'chesthog', homeTx: 17, homeTy: 17, level: 13 },
  { speciesId: 'truffle',  homeTx: 10, homeTy: 2,  level: 12 }
];
