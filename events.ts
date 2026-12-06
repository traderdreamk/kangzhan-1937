import { HistoricalEvent } from '../types/game';

export const HISTORICAL_EVENTS_1937: HistoricalEvent[] = [
  {
    id: 'evt_lugouqiao',
    triggerTurn: 1,
    dateLabel: '民國26年7月7日',
    title: '七七事變・宛平槍聲',
    sourceTag: '北平急電｜第29軍司令部',
    body: '今夜十時許，駐豐台日軍於盧溝橋畔荷槍實彈夜演，藉口士兵失蹤要求強行入宛平城搜查。守軍第219團吉星文部嚴詞拒絕，日軍已包圍城垣並架設山砲。軍長宋哲元尚在山東樂陵，南京統帥部必須立即下達第一道指示。',
    historicalContext:
      '史實中，第37師師長馮治安與副軍長秦德純下令「盧溝橋即爾等之墳墓，應與橋共存亡」，8日晨日軍砲轟宛平城，全面抗戰由此揭幕。',
    isUrgent: true,
    choices: [
      {
        id: 'firm_stand',
        label: '嚴令死守宛平，準備全面抗戰',
        summary: '拒絕任何入城要求，激勵第29軍士氣並令後方加速備戰。',
        effectTags: ['抗戰意志 +8', '國軍組織度 +8', '軍火 +15', '國際關注 +4'],
        effect: {
          warWill: 8,
          ammo: 15,
          intlSupport: 4,
          buffSideOrg: { side: 'ROC', amount: 8 },
          setFlag: 'firm_stand_lugou',
        },
        logText: '【密電】統帥部嚴令第29軍死守宛平與盧溝橋，不得退讓一步！',
      },
      {
        id: 'talk_and_prepare',
        label: '邊談邊備，密調第132師北上',
        summary: '口頭同意派員共查爭取時間，同時暗中撥付協餉與糧彈。',
        effectTags: ['第29軍協調 +8', '法幣 +30萬', '糧食 +40噸', '抗戰意志 -2'],
        effect: {
          factionLoyalty: 8,
          money: 30,
          food: 40,
          warWill: -2,
          setFlag: 'delay_tactic',
        },
        logText: '【密電】指示冀察當局一面周旋調查，一面緊急撥款補充糧彈。',
      },
      {
        id: 'local_restraint',
        label: '定調地方衝突，約束前線開火',
        summary: '力求避免戰火驟然擴大，爭取國際調停空間，但前線將士不滿。',
        effectTags: ['國際關注 +10', 'CPI -2', '抗戰意志 -8', '第29軍協調 -5'],
        effect: {
          intlSupport: 10,
          cpi: -2,
          warWill: -8,
          factionLoyalty: -5,
        },
        logText: '【密電】外交部照會各國要求調停，前線官兵對克制命令頗有微詞。',
      },
    ],
  },
  {
    id: 'evt_song_return',
    triggerTurn: 2,
    dateLabel: '民國26年7月10日',
    title: '現地談判與日軍緩兵之計',
    sourceTag: '天津情報｜冀察政務委員會',
    body: '宋哲元將軍已趕返天津主持大局。日軍駐屯軍一邊派代表提出「現地停戰協議」，情報卻顯示關東軍與朝鮮軍正秘密向山海關與古北口集結，司令官田代皖一郎病重，東京已改派香月清司接任。',
    historicalContext:
      '1937年7月9日、11日、19日雙方三度談判，卻為日軍贏得從東北與朝鮮調兵入關的關鍵兩週時間。',
    choices: [
      {
        id: 'reject_truce',
        label: '識破緩兵之計，緊急徵發軍糧與彈藥',
        summary: '不寄望停戰幻想，搶先充實平津與保定防線物資。',
        effectTags: ['軍火 +30', '糧食 +50噸', '法幣 -35萬', 'CPI +3'],
        effect: {
          ammo: 30,
          food: 50,
          money: -35,
          cpi: 3,
        },
        logText: '【情報】統帥部認定日方意在拖延增兵，緊急搶運糧彈北上。',
      },
      {
        id: 'subsidize_song',
        label: '電匯專款安撫宋哲元，統一指揮權',
        summary: '穩住第29軍高層與南京之間的互信，避免政令不一。',
        effectTags: ['第29軍協調 +12', '法幣 -40萬', '抗戰意志 +3'],
        effect: {
          factionLoyalty: 12,
          money: -40,
          warWill: 3,
        },
        logText: '【政務】南京撥付協餉予冀察當局，第29軍對中央配合度顯著提升。',
      },
    ],
  },
  {
    id: 'evt_lushan_speech',
    triggerTurn: 4,
    dateLabel: '民國26年7月17日',
    title: '廬山談話：最後關頭',
    sourceTag: '廬山牯嶺｜國民政府委員長辦公室',
    body: '「如果戰端一開，那就是地無分南北，年無分老幼，無論何人，皆有守土抗戰之責任，皆應抱定犧牲一切之決心！」全國各省軍政領袖與民眾正緊盯南京表態，這場談話將決定全國動員的力道。',
    historicalContext:
      '1937年7月17日蔣中正發表《對於盧溝橋事件之嚴正表示》，各地派系（川、桂、晉、滇、西北及中共等）陸續表態擁護全面抗戰。',
    isUrgent: true,
    choices: [
      {
        id: 'full_mobilization',
        label: '全文公開發表，啟動全國戰時動員',
        summary: '大幅振奮抗戰意志與兵員募集，同時發行首批救國公債。',
        effectTags: ['抗戰意志 +12', '人力 +4,500', '法幣 +50萬', 'CPI +4'],
        effect: {
          warWill: 12,
          manpower: 4500,
          money: 50,
          cpi: 4,
          setFlag: 'lushan_full',
        },
        logText: '【全國通電】廬山聲明震撼中外，各地青年踴躍從軍，各派系電賀支持！',
      },
      {
        id: 'measured_mobilization',
        label: '留有外交轉圜措辭，穩健整備後方',
        summary: '兼顧物價穩定與英美觀感，溫和動員兵員。',
        effectTags: ['抗戰意志 +5', '國際關注 +8', '人力 +2,200', '軍火 +20'],
        effect: {
          warWill: 5,
          intlSupport: 8,
          manpower: 2200,
          ammo: 20,
        },
        logText: '【外交】廬山聲明兼顧強硬底線與外交克制，英美使館表達關切。',
      },
    ],
  },
  {
    id: 'evt_kwantung_11',
    triggerTurn: 5,
    dateLabel: '民國26年7月19日',
    title: '關東軍南下：獨立混成第11旅團入關',
    sourceTag: '敵情急報｜密雲前哨',
    body: '偵察回報，日軍關東軍獨立混成第11旅團（鈴木重康部）已越過古北口方向南下，配備野砲與工兵部隊，正威脅北平北翼與南口側背！',
    historicalContext:
      '1937年7月中旬起，日軍自東北關東軍急調獨立混成第1、第11旅團入關，對平津形成三面包圍。',
    choices: [
      {
        id: 'ack_k11_reinforce',
        label: '令北苑與南口加強戒備',
        summary: '急撥彈藥支援北線防務（日軍獨立混成第11旅團抵達密雲／通州）。',
        effectTags: ['日軍增援：混成第11旅團', '軍火 -12', '國軍組織度 +5'],
        effect: {
          ammo: -12,
          buffSideOrg: { side: 'ROC', amount: 5 },
          spawnUnits: [
            {
              templateId: 'ija_k11',
              preferredNodes: ['miyun', 'tongzhou', 'beiyuan'],
            },
          ],
        },
        logText: '【敵情】日軍關東軍獨立混成第11旅團越過長城線投入華北戰場！',
      },
      {
        id: 'ack_k11_scorch',
        label: '秘密破壞密雲通往北苑山道',
        summary: '延緩北路日軍補給線傳導，但耗費工兵經費。',
        effectTags: ['日軍增援：混成第11旅團', '破壞密雲—北苑路線', '法幣 -20萬'],
        effect: {
          money: -20,
          damageEdges: ['e_miyun_beiyuan'],
          spawnUnits: [
            {
              templateId: 'ija_k11',
              preferredNodes: ['miyun', 'tongzhou'],
            },
          ],
        },
        logText: '【工兵】我軍爆破密雲至北苑山道橋涵，日軍混成第11旅團推進受阻。',
      },
    ],
  },
  {
    id: 'evt_langfang_20d',
    triggerTurn: 7,
    dateLabel: '民國26年7月25日',
    title: '廊坊衝突與朝鮮軍第20師團抵達',
    sourceTag: '北寧鐵路急電｜第38師',
    body: '日軍自朝鮮半島急調之第20師團（川岸文三郎部）已於塘沽登陸並沿北寧線西進！今晨日軍藉口修理軍用電線強攻廊坊車站，平津鐵路大動脈岌岌可危。',
    historicalContext:
      '1937年7月25–26日相繼爆發廊坊事件與廣安門事件，日軍隨即發出最後通牒，平津大戰全面點燃。',
    isUrgent: true,
    choices: [
      {
        id: 'defend_railway',
        label: '死守廊坊與天津，力保北寧線',
        summary: '勉勵第38師與日軍血戰到底，振奮全國視聽。',
        effectTags: ['日軍增援：第20師團', '抗戰意志 +6', '第29軍協調 +4'],
        effect: {
          warWill: 6,
          factionLoyalty: 4,
          spawnUnits: [
            {
              templateId: 'ija_20d',
              preferredNodes: ['tanggu', 'yangcun', 'langfang'],
            },
          ],
        },
        logText: '【戰報】日軍朝鮮軍第20師團登陸入戰，北寧鐵路沿線爆發激戰！',
      },
      {
        id: 'prepare_retreat',
        label: '核准彈性撤守方案，優先保存第29軍骨幹',
        summary: '將部分後勤物資提前南運保定，準備長期抗戰。',
        effectTags: ['日軍增援：第20師團', '糧食 +45噸', '軍火 +25', '抗戰意志 -4'],
        effect: {
          food: 45,
          ammo: 25,
          warWill: -4,
          spawnUnits: [
            {
              templateId: 'ija_20d',
              preferredNodes: ['tanggu', 'yangcun', 'langfang'],
            },
          ],
        },
        logText: '【後勤】統帥部提前將平津部分糧彈南撤保定，日軍第20師團已抵塘沽。',
      },
    ],
  },
  {
    id: 'evt_nanyuan_assault',
    triggerTurn: 8,
    dateLabel: '民國26年7月28日',
    title: '最後通牒到期・平津總攻',
    sourceTag: '十萬火急｜南苑司令部',
    body: '香月清司發出之撤軍通牒已到期！日軍集結重砲、戰車與航空隊，同時關東軍獨立混成第1旅團（酒井鎬次機械化部隊）投入戰場，對北平四郊發動總攻。',
    historicalContext:
      '1937年7月28日拂曉日軍總攻南苑，第29軍副軍長佟麟閣、第132師師長趙登禹壯烈殉國；當夜宋哲元撤往保定，29日北平陷、30日天津陷。',
    isUrgent: true,
    choices: [
      {
        id: 'rally_nanyuan',
        label: '發動全民捐輸，誓與平津共存亡',
        summary: '盡最後可能補充士氣與預備隊，準備慘烈城防戰。',
        effectTags: ['日軍增援：混成第1旅團（機械化）', '國軍組織度 +10', '人力 +2,000'],
        effect: {
          buffSideOrg: { side: 'ROC', amount: 10 },
          manpower: 2000,
          spawnUnits: [
            {
              templateId: 'ija_k1_mech',
              preferredNodes: ['tongzhou', 'miyun', 'yangcun'],
            },
          ],
        },
        logText: '【總攻警報】日軍關東軍機械化混成第1旅團加入平津總攻，戰局空前危急！',
      },
      {
        id: 'scorch_fengtai',
        label: '炸毀豐台—長辛店鐵路橋，阻滯敵軍南下',
        summary: '減緩日軍沿平漢線長驅直入保定的速度。',
        effectTags: ['日軍增援：混成第1旅團（機械化）', '破壞豐台—廊坊鐵路', '抗戰意志 -2'],
        effect: {
          warWill: -2,
          damageEdges: ['e_fengtai_langfang'],
          spawnUnits: [
            {
              templateId: 'ija_k1_mech',
              preferredNodes: ['tongzhou', 'miyun', 'yangcun'],
            },
          ],
        },
        logText: '【工兵】我軍破壞北寧線關鍵路基，但日軍機械化旅團已逼近北平東郊。',
      },
    ],
  },
  {
    id: 'evt_central_reinforce',
    triggerTurn: 10,
    dateLabel: '民國26年8月3日',
    title: '中央軍與東北軍馳援華北',
    sourceTag: '保定行營｜軍委會調度處',
    body: '經過日夜鐵路搶運，湯恩伯將軍所部中央軍第13軍第89師已急赴南口方向搶佔燕山險關，東北軍第53軍先遣師亦已抵達保定佈防！',
    historicalContext:
      '1937年8月初，中央軍第13軍（湯恩伯）沿平綏線進駐南口，與日軍板垣第5師團及關東軍展開悲壯的南口戰役。',
    choices: [
      {
        id: 'priority_nankou',
        label: '重點補強南口與保定雙支點',
        summary: '兩支精銳援軍即刻投入戰場，並撥發中央軍標準彈藥。',
        effectTags: ['增援：中央軍第89師', '增援：第53軍先遣師', '軍火 +35'],
        effect: {
          ammo: 35,
          spawnUnits: [
            {
              templateId: 'roc_89d',
              preferredNodes: ['nankou', 'zhangjiakou', 'xiyuan'],
            },
            {
              templateId: 'roc_53c',
              preferredNodes: ['baoding', 'zhuozhou', 'liangxiang'],
            },
          ],
        },
        logText: '【捷報】中央軍第89師進駐南口方向、第53軍抵達保定，防線獲得生力軍！',
      },
      {
        id: 'priority_finance',
        label: '援軍就位並同步撥款整補第29軍殘部',
        summary: '額外補充人力與協調度，代價為法幣支出上升。',
        effectTags: ['增援：中央軍第89師', '增援：第53軍先遣師', '人力 +3,000', '第29軍協調 +8', '法幣 -30萬'],
        effect: {
          manpower: 3000,
          factionLoyalty: 8,
          money: -30,
          spawnUnits: [
            {
              templateId: 'roc_89d',
              preferredNodes: ['nankou', 'zhangjiakou', 'xiyuan'],
            },
            {
              templateId: 'roc_53c',
              preferredNodes: ['baoding', 'zhuozhou', 'liangxiang'],
            },
          ],
        },
        logText: '【整補】中央軍第89師與第53軍入列，並同步撥款整補第29軍各部。',
      },
    ],
  },
  {
    id: 'evt_nankou_5d',
    triggerTurn: 12,
    dateLabel: '民國26年8月8日',
    title: '南口烽火：板垣第5師團投入戰場',
    sourceTag: '察哈爾前線｜第13軍急電',
    body: '日本本土精銳甲種師團——第5師團（板垣征四郎部）已抵達華北並直指平綏線門戶南口！憑藉長城險峻地形，這是重創日軍銳氣的關鍵一戰。',
    historicalContext:
      '1937年8月8日起，國軍在南口血戰近二十天，以極大代價遲滯日軍西進山西與察哈爾的腳步。',
    choices: [
      {
        id: 'hold_nankou',
        label: '依託燕山險關，死守南口消耗敵軍',
        summary: '全軍士氣大振，準備迎接日軍主力猛攻。',
        effectTags: ['日軍增援：第5師團（板垣）', '抗戰意志 +6', '軍火 +15'],
        effect: {
          warWill: 6,
          ammo: 15,
          spawnUnits: [
            {
              templateId: 'ija_5d',
              preferredNodes: ['miyun', 'beiyuan', 'tongzhou', 'tanggu'],
            },
          ],
        },
        logText: '【強敵現身】日本本土甲種第5師團（板垣征四郎）投入華北前線！',
      },
    ],
  },
  {
    id: 'evt_shanghai_813',
    triggerTurn: 14,
    dateLabel: '民國26年8月13日',
    title: '八一三事變・淞滬戰火點燃',
    sourceTag: '南京統帥部｜最高機密電',
    body: '上海虹橋事件後局勢徹底失控，今晨國軍德械精銳第87、88師已與上海日軍陸戰隊全面開火！開闢華東戰場可迫使日軍分兵、扭轉其「由北向南」進攻軸線，但全國財政與彈藥也必須分流南下。',
    historicalContext:
      '八一三淞滬會戰將中日戰爭推向全面長期化，並成為本作下一版本（v0.2.0）即將實裝的第二大戰役劇本。',
    isUrgent: true,
    choices: [
      {
        id: 'support_shanghai',
        label: '抽調華北部分軍費彈藥支援上海主戰場',
        summary: '減輕日軍後續增兵壓力（日軍士氣受挫），提升國際關注，但華北物資吃緊。',
        effectTags: ['國際關注 +15', '抗戰意志 +8', '日軍組織度 -10', '法幣 -45萬', '軍火 -25'],
        effect: {
          intlSupport: 15,
          warWill: 8,
          money: -45,
          ammo: -25,
          buffSideOrg: { side: 'IJA', amount: -10 },
          setFlag: 'supported_shanghai',
        },
        logText: '【戰略分流】八一三淞滬會戰爆發，統帥部調撥部分糧彈支援上海，國際震動！',
      },
      {
        id: 'hold_north_budget',
        label: '優先保留華北戰區預算，穩住平漢與南口',
        summary: '華北補給維持寬裕，但上海戰線籌資壓力增大、通膨上升。',
        effectTags: ['軍火 +20', '糧食 +40噸', 'CPI +6', '國際關注 +5'],
        effect: {
          ammo: 20,
          food: 40,
          cpi: 6,
          intlSupport: 5,
        },
        logText: '【戰略抉擇】八一三戰火燃起，本戰區獲准保留現有物資全力固守華北！',
      },
    ],
  },
];

export const EVENT_MAP: Record<string, HistoricalEvent> = Object.fromEntries(
  HISTORICAL_EVENTS_1937.map((e) => [e.id, e])
);
