/**
 * 实体类型与 Schema 字段的中文翻译与格式化辅助工具
 */

export interface TranslationItem {
  zh: string;
  en: string;
}

export const ENTITY_TYPE_TRANSLATIONS: Record<string, TranslationItem> = {
  character: { zh: '人物', en: 'Character' },
  core_character: { zh: '人物', en: 'Character' },
  place: { zh: '地点', en: 'Place' },
  core_place: { zh: '地点', en: 'Place' },
  faction: { zh: '势力/派系', en: 'Faction' },
  core_faction: { zh: '势力/派系', en: 'Faction' },
  event: { zh: '历史事件', en: 'Event' },
  core_event: { zh: '历史事件', en: 'Event' },
  world: { zh: '世界/位面', en: 'World' },
  core_world: { zh: '世界/位面', en: 'World' },
  planet: { zh: '星球', en: 'Planet' },
  core_planet: { zh: '星球', en: 'Planet' },
  continent: { zh: '大洲/大陆', en: 'Continent' },
  core_continent: { zh: '大洲/大陆', en: 'Continent' },
  ocean: { zh: '大洋', en: 'Ocean' },
  core_ocean: { zh: '大洋', en: 'Ocean' },
  region: { zh: '区域/地貌', en: 'Region' },
  core_region: { zh: '区域/地貌', en: 'Region' },
  country: { zh: '国家/政权', en: 'Country' },
  core_country: { zh: '国家/政权', en: 'Country' },
  province: { zh: '行省/州郡', en: 'Province' },
  core_province: { zh: '行省/州郡', en: 'Province' },
  city: { zh: '城市/聚落', en: 'City' },
  core_city: { zh: '城市/聚落', en: 'City' },
  district: { zh: '城区/街区', en: 'District' },
  core_district: { zh: '城区/街区', en: 'District' },
  location: { zh: '具体场所', en: 'Location' },
  core_location: { zh: '具体场所', en: 'Location' },
  landmark: { zh: '地标/奇观', en: 'Landmark' },
  core_landmark: { zh: '地标/奇观', en: 'Landmark' },
  river: { zh: '河流/水系', en: 'River' },
  core_river: { zh: '河流/水系', en: 'River' },
  mountain: { zh: '山脉/峰峦', en: 'Mountain' },
  core_mountain: { zh: '山脉/峰峦', en: 'Mountain' },
  sea: { zh: '海域/内海', en: 'Sea' },
  core_sea: { zh: '海域/内海', en: 'Sea' },
  family: { zh: '家族/门阀', en: 'Family' },
  core_family: { zh: '家族/门阀', en: 'Family' },
  dynasty: { zh: '王朝/世代', en: 'Dynasty' },
  core_dynasty: { zh: '王朝/世代', en: 'Dynasty' },
  occupation: { zh: '职业/身份', en: 'Occupation' },
  core_occupation: { zh: '职业/身份', en: 'Occupation' },
  title: { zh: '称号/爵位', en: 'Title' },
  core_title: { zh: '称号/爵位', en: 'Title' },
  culture: { zh: '文化/习俗', en: 'Culture' },
  core_culture: { zh: '文化/习俗', en: 'Culture' },
  organization: { zh: '组织/机构', en: 'Organization' },
  core_organization: { zh: '组织/机构', en: 'Organization' },
  government: { zh: '政府/官府', en: 'Government' },
  core_government: { zh: '政府/官府', en: 'Government' },
  army: { zh: '军队/武装', en: 'Army' },
  core_army: { zh: '军队/武装', en: 'Army' },
  company: { zh: '商会/公司', en: 'Company' },
  core_company: { zh: '商会/公司', en: 'Company' },
  guild: { zh: '公会/行会', en: 'Guild' },
  core_guild: { zh: '公会/行会', en: 'Guild' },
  school: { zh: '宗门/学派/学院', en: 'School' },
  core_school: { zh: '宗门/学派/学院', en: 'School' },
  religion: { zh: '宗教/信仰', en: 'Religion' },
  core_religion: { zh: '宗教/信仰', en: 'Religion' },
  ethnicity: { zh: '族群/部族', en: 'Ethnicity' },
  core_ethnicity: { zh: '族群/部族', en: 'Ethnicity' },
  institution: { zh: '典章/体制', en: 'Institution' },
  core_institution: { zh: '典章/体制', en: 'Institution' },
  law: { zh: '律法/条约', en: 'Law' },
  core_law: { zh: '律法/条约', en: 'Law' },
  species: { zh: '物种/生物', en: 'Species' },
  core_species: { zh: '物种/生物', en: 'Species' },
  race: { zh: '种族/血脉', en: 'Race' },
  core_race: { zh: '种族/血脉', en: 'Race' },
  creature: { zh: '魔物/异兽', en: 'Creature' },
  core_creature: { zh: '魔物/异兽', en: 'Creature' },
  plant: { zh: '植物/灵草', en: 'Plant' },
  core_plant: { zh: '植物/灵草', en: 'Plant' },
  disease: { zh: '疫病/诅咒', en: 'Disease' },
  core_disease: { zh: '疫病/诅咒', en: 'Disease' },
  technology: { zh: '科技/机关造物', en: 'Technology' },
  core_technology: { zh: '科技/机关造物', en: 'Technology' },
  magic_system: { zh: '修炼/法术体系', en: 'Magic System' },
  core_magic_system: { zh: '修炼/法术体系', en: 'Magic System' },
  economy: { zh: '经济/货币', en: 'Economy' },
  core_economy: { zh: '经济/货币', en: 'Economy' },
  political_system: { zh: '政治体制', en: 'Political System' },
  core_political_system: { zh: '政治体制', en: 'Political System' },
  economic_system: { zh: '经济体系', en: 'Economic System' },
  core_economic_system: { zh: '经济体系', en: 'Economic System' },
  language: { zh: '语言/文字', en: 'Language' },
  core_language: { zh: '语言/文字', en: 'Language' },
  calendar: { zh: '历法/节令', en: 'Calendar' },
  core_calendar: { zh: '历法/节令', en: 'Calendar' },
  item: { zh: '物品/道具', en: 'Item' },
  core_item: { zh: '物品/道具', en: 'Item' },
  artifact: { zh: '圣物/法宝', en: 'Artifact' },
  core_artifact: { zh: '圣物/法宝', en: 'Artifact' },
  resource: { zh: '资源/矿藏', en: 'Resource' },
  core_resource: { zh: '资源/矿藏', en: 'Resource' },
  concept: { zh: '概念/法则', en: 'Concept' },
  core_concept: { zh: '概念/法则', en: 'Concept' },
  plot_thread: { zh: '剧情线索/伏笔', en: 'Plot Thread' },
  core_plot_thread: { zh: '剧情线索/伏笔', en: 'Plot Thread' },
};

/**
 * 格式化实体类型的展示标签：附带中文解释
 * 例如：Character -> "人物 (Character)"
 * 若本身已包含中文（如自定义类型），则直接保留原样
 */
export function formatEntityTypeLabel(
  typeOrLabel?: { label?: string; typeKey?: string } | string | null
): string {
  if (!typeOrLabel) return '通用类型';

  const label = typeof typeOrLabel === 'string'
    ? typeOrLabel
    : (typeOrLabel.label || typeOrLabel.typeKey || '');

  const typeKey = typeof typeOrLabel === 'string'
    ? typeOrLabel.trim().toLowerCase()
    : (typeOrLabel.typeKey || typeOrLabel.label || '').trim().toLowerCase();

  // 如果原本已包含中文，直接原样呈现
  if (/[\u4e00-\u9fa5]/.test(label)) {
    return label;
  }

  const cleanKey = typeKey.replace(/^core_/, '');
  const match =
    ENTITY_TYPE_TRANSLATIONS[typeKey] ||
    ENTITY_TYPE_TRANSLATIONS[cleanKey] ||
    ENTITY_TYPE_TRANSLATIONS[label.trim().toLowerCase()];

  if (match) {
    return `${match.zh} (${match.en})`;
  }

  return label;
}

/**
 * 属性字段类型的中文展示转换
 */
export const FIELD_TYPE_TRANSLATIONS: Record<string, string> = {
  text: '单行文本',
  longtext: '长文本正文',
  richtext: '富文本',
  number: '数值',
  boolean: '布尔开关',
  select: '单选枚举',
  entityreference: '关联实体',
  entityreferencelist: '多实体关联',
  date: '日期时间',
  json: '结构体 JSON',
};

export function formatFieldType(typeStr?: string): string {
  if (!typeStr) return '文本';
  const key = typeStr.trim().toLowerCase();
  return FIELD_TYPE_TRANSLATIONS[key] || typeStr;
}
