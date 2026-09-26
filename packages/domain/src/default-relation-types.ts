/** Stable built-in relation taxonomy initialized for every new world. */
export const DEFAULT_RELATION_TYPES = [
  { forwardLabel: '盟友', inverseLabel: '盟友', symmetric: true },
  { forwardLabel: '敌对', inverseLabel: '敌对', symmetric: true },
  { forwardLabel: '血亲', inverseLabel: '血亲', symmetric: true },
  { forwardLabel: '隶属于', inverseLabel: '管辖/拥有成员', symmetric: false },
  { forwardLabel: '领袖/统治', inverseLabel: '受其统治', symmetric: false },
  { forwardLabel: '位于/驻扎于', inverseLabel: '容纳/所在地', symmetric: false },
  { forwardLabel: '持有/归属', inverseLabel: '被其持有', symmetric: false },
  { forwardLabel: '师徒/传承', inverseLabel: '拜其为师', symmetric: false },
] as const;
