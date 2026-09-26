/**
 * 世界题材设定与题材分类规范
 */

export interface WorldGenreOption {
  id: string;
  label: string;
  category: string;
  description: string;
  suggestedFocus: string[];
}

export const WORLD_GENRE_CATEGORIES = [
  '东方修仙与武侠',
  '西方史诗与奇幻',
  '科幻与近未来',
  '末世与蒸汽朋克',
  '神话悬疑与怪谈',
  '历史与架空推演',
  '都市与现代异能',
  '自定义世界观',
] as const;

export const WORLD_GENRES: WorldGenreOption[] = [
  // 1. 东方修仙与武侠
  {
    id: 'Xianxia',
    label: '东方修仙',
    category: '东方修仙与武侠',
    description: '灵气复苏、宗门林立、功法心诀、渡劫境界与长生天道。',
    suggestedFocus: ['宗门世家', '灵脉洞天', '功法心诀', '境界划分', '法宝灵物'],
  },
  {
    id: 'Wuxia',
    label: '传统武侠',
    category: '东方修仙与武侠',
    description: '快意恩仇、绿林帮会、神兵利刃、门派争霸与朝廷博弈。',
    suggestedFocus: ['门派帮会', '武学秘籍', '天下名剑', '江湖黑市', '六扇门/锦衣卫'],
  },
  {
    id: 'Xuanhuan',
    label: '东方玄幻',
    category: '东方修仙与武侠',
    description: '诸天界域、血脉体质、神魔并立与宏大世界格局。',
    suggestedFocus: ['远古神兽', '皇朝古国', '古战场遗迹', '天地异火', '血脉传承'],
  },

  // 2. 西方史诗与奇幻
  {
    id: 'Fantasy',
    label: '史诗奇幻',
    category: '西方史诗与奇幻',
    description: '多族共存、法师学院、魔导王国、骑士领主与远古文明遗迹。',
    suggestedFocus: ['冒险者公会', '魔法学派', '帝国皇室', '巨龙巢穴', '远古遗迹'],
  },
  {
    id: 'Grimdark',
    label: '暗黑低魔',
    category: '西方史诗与奇幻',
    description: '残酷封建、佣兵战团、疫病饥荒、虔诚教会与深沉人性。',
    suggestedFocus: ['领主骑士', '雇佣兵团', '宗教裁判所', '黑死病与瘟疫', '王位继承争端'],
  },
  {
    id: 'Mythological',
    label: '神话史诗',
    category: '西方史诗与奇幻',
    description: '诸神降世、半神英雄、古老神谕与命运织机。',
    suggestedFocus: ['主神殿堂', '英雄远征', '神圣遗物', '命运预言', '神之血裔'],
  },

  // 3. 科幻与近未来
  {
    id: 'Sci-Fi',
    label: '硬核科幻',
    category: '科幻与近未来',
    description: '星系邦联、轨道要塞、超光速曲率、人工智能与外星文明接触。',
    suggestedFocus: ['星际舰队', '超空间折跃门', '人工智能中枢', '殖民行星', '外星物种'],
  },
  {
    id: 'SpaceExploration',
    label: '深空拓荒',
    category: '科幻与近未来',
    description: '近未来宇宙探险、未开发矿业星、宜居星球改造与科学前哨站。',
    suggestedFocus: ['开拓者殖民地', '地外生态圈', '采矿联合体', '深空科考站', '异星病原体'],
  },

  // 4. 末世与蒸汽朋克
  {
    id: 'Cyberpunk',
    label: '赛博朋克',
    category: '末世与蒸汽朋克',
    description: '高科技与低生活、巨型财阀、仿生神经接口与黑客暗网。',
    suggestedFocus: ['超级财阀', '义体诊所', '暗网协议', '街头帮派', '意识备份'],
  },
  {
    id: 'PostApocalyptic',
    label: '废土末世',
    category: '末世与蒸汽朋克',
    description: '核战或灾难之后、避难所聚落、变异生物与生存法则。',
    suggestedFocus: ['地下避难所', '荒漠掠夺者', '辐射隔离区', '战前科技遗物', '净水与纯粮'],
  },
  {
    id: 'Steampunk',
    label: '蒸汽朋克',
    category: '末世与蒸汽朋克',
    description: '差分机、黄铜齿轮、以太飞艇、皇家科学学会与工业狂想。',
    suggestedFocus: ['浮空飞艇编队', '以太能源引擎', '机械学会', '炼金工坊', '雾都调查局'],
  },

  // 5. 神话悬疑与怪谈
  {
    id: 'Lovecraftian',
    label: '克苏鲁神话',
    category: '神话悬疑与怪谈',
    description: '不可名状之恐惧、理性残损、禁忌古籍手抄本与隐秘调查。',
    suggestedFocus: ['古神旧印', '隐秘集会', '调查员组织', '禁断手抄本', '疯狂与梦境'],
  },
  {
    id: 'ChineseGhost',
    label: '民俗志怪',
    category: '神话悬疑与怪谈',
    description: '民间奇闻、阴阳风水、纸人冥婚、山精野怪与民间异闻。',
    suggestedFocus: ['风水堪舆', '山林精怪', '乡野古祠', '阴阳两界', '镇邪法物'],
  },

  // 6. 历史与架空推演
  {
    id: 'AlternateHistory',
    label: '历史架空',
    category: '历史与架空推演',
    description: '改朝换代、天下争雄、名将谋士、关隘阵图与国力推演。',
    suggestedFocus: ['割据诸侯', '兵书战阵', '险关要塞', '权谋世家', '粮饷漕运'],
  },

  // 7. 都市与现代异能
  {
    id: 'UrbanFantasy',
    label: '都市异能',
    category: '都市与现代异能',
    description: '钢筋水泥之下的里世界、特异能力觉醒者与异常现象收容。',
    suggestedFocus: ['收容组织', '觉醒者公会', '异常收容物', '界域裂隙', '隐形财阀'],
  },
  {
    id: 'Superhero',
    label: '超级英雄',
    category: '都市与现代异能',
    description: '超能力变异、英雄联盟、反派势力、秘密基地与危机应对。',
    suggestedFocus: ['英雄盟会', '秘密基地', '基因血清', '隐藏身份', '危机控制中心'],
  },

  // 8. 自定义世界观
  {
    id: 'Custom',
    label: '自定义题材',
    category: '自定义世界观',
    description: '完全由您定义独特的融合世界观设定。',
    suggestedFocus: ['自由定义实体', '个性化法则体系', '独特历史纪元'],
  },
];

/**
 * 根据 genre ID 获取显示信息
 */
export function getGenreInfo(genreId?: string): WorldGenreOption {
  if (!genreId) {
    return WORLD_GENRES.find((g) => g.id === 'Fantasy') || WORLD_GENRES[0]!;
  }
  const found = WORLD_GENRES.find(
    (g) => g.id.toLowerCase() === genreId.toLowerCase() || g.label.toLowerCase() === genreId.toLowerCase()
  );
  if (found) return found;

  return {
    id: genreId,
    label: genreId,
    category: '自定义世界观',
    description: '自定义世界设定',
    suggestedFocus: ['核心实体', '世界法则', '历史脉络'],
  };
}
