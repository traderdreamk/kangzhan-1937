import { EdgeType, FactionId, TerrainInfo, TerrainType } from '../types/game';

export const TERRAIN_DATA: Record<TerrainType, TerrainInfo> = {
  plains: {
    id: 'plains',
    name: '華北平原',
    defenseMult: 1.0,
    description: '地勢開闊，無額外防禦掩護，利於日軍砲兵與機械化部隊展開。',
    badgeColor: '#c4b48f',
  },
  barracks: {
    id: 'barracks',
    name: '兵營駐地',
    defenseMult: 1.15,
    description: '設有常駐營房與簡易土壘，提供基礎防禦（+15%）。',
    badgeColor: '#9d9575',
  },
  port: {
    id: 'port',
    name: '海運港口',
    defenseMult: 1.15,
    description: '濱海港口與碼頭倉庫，具重要後勤登陸價值（+15%）。',
    badgeColor: '#6d8a96',
  },
  hills: {
    id: 'hills',
    name: '丘陵高地',
    defenseMult: 1.25,
    description: '起伏地形能有效削弱直射火力與裝甲突擊（+25%）。',
    badgeColor: '#a68d65',
  },
  city: {
    id: 'city',
    name: '大型都市',
    defenseMult: 1.3,
    description: '巷戰與堅固建築有利守軍遲滯敵軍（+30%），戰略分數高。',
    badgeColor: '#8d7a64',
  },
  walled_town: {
    id: 'walled_town',
    name: '古城要隘',
    defenseMult: 1.35,
    description: '明清磚石城垣扼守交通咽喉，如宛平城（+35%）。',
    badgeColor: '#7f6d58',
  },
  mountain_pass: {
    id: 'mountain_pass',
    name: '長城險關',
    defenseMult: 1.5,
    description: '燕山、太行崇山峻嶺，一夫當關萬夫莫開（+50%）。',
    badgeColor: '#78634a',
  },
};

export const EDGE_INFO: Record<
  EdgeType,
  { name: string; mpCost: number; supplyDecay: number; description: string }
> = {
  railway: {
    name: '鐵路幹線',
    mpCost: 1.0,
    supplyDecay: 10,
    description: '高機動、低補給衰減，為雙方爭奪核心命脈。',
  },
  road: {
    name: '公路大道',
    mpCost: 1.5,
    supplyDecay: 20,
    description: '一般陸路幹線，補給衰減中等。',
  },
  mountain_pass: {
    name: '山道關隘',
    mpCost: 2.0,
    supplyDecay: 30,
    description: '崎嶇山路，行軍緩慢且後勤困難。',
  },
};

export const FACTION_META: Record<
  FactionId,
  { name: string; shortName: string; color: string; bg: string; desc: string }
> = {
  roc_29th: {
    name: '第29軍（西北系）',
    shortName: '29軍',
    color: '#254a7c',
    bg: '#dce6f4',
    desc: '宋哲元部，擅長近戰大刀夜襲，但重武器與彈藥嚴重不足。',
  },
  roc_central: {
    name: '國民政府中央軍',
    shortName: '中央軍',
    color: '#1b3864',
    bg: '#d0ddf0',
    desc: '裝備與訓練較佳之中央直屬精銳，如湯恩伯第13軍。',
  },
  roc_northeast: {
    name: '東北軍系',
    shortName: '東北軍',
    color: '#346374',
    bg: '#d9eaef',
    desc: '流亡關內之東北舊部，抗日意願強烈，編制待整補。',
  },
  roc_security: {
    name: '地方保安團隊',
    shortName: '保安隊',
    color: '#4c6582',
    bg: '#e3e8ee',
    desc: '維護治安與城防之二線武裝，火力薄弱但熟悉地形。',
  },
  ija_garrison: {
    name: '日軍中國駐屯軍',
    shortName: '駐屯軍',
    color: '#8d2b24',
    bg: '#f5dedc',
    desc: '依辛丑條約駐紮平津，裝備精良且常年針對盧溝橋演訓。',
  },
  ija_kwantung: {
    name: '日軍關東軍',
    shortName: '關東軍',
    color: '#6e1d18',
    bg: '#efd1cf',
    desc: '自東北南下增援之精銳旅團，含裝甲與機械化支援。',
  },
  ija_korea: {
    name: '日軍朝鮮軍',
    shortName: '朝鮮軍',
    color: '#9e3a28',
    bg: '#f7e1dc',
    desc: '自朝鮮半島急調入關之常設師團（如第20師團）。',
  },
  ija_mainland: {
    name: '日軍本土常設師團',
    shortName: '本土師團',
    color: '#5a1612',
    bg: '#e8c7c4',
    desc: '日本本土動員之甲種常設師團（如板垣第5師團），砲火猛烈。',
  },
};
