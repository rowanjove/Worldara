'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { EntityType, RelationType } from '../../lib/types';
import {
  IconClock,
  IconScale,
  IconNetwork,
  IconLightbulb,
  IconCheck,
  IconAlertTriangle,
  IconSparkles,
} from '../ui/Icons';

export type RuleKind = 'duration_between' | 'chronology' | 'field_value' | 'relation_exists' | 'count';

export interface RuleBuilderState {
  name: string;
  message: string;
  severity: 'error' | 'warning' | 'suggestion';
  target: 'entity' | 'relation' | 'event' | 'fact';
  ruleKind: RuleKind;
  // duration_between & chronology
  fromField: string;
  toField: string;
  durationOp: 'lte' | 'gte' | 'lt' | 'gt' | 'equals';
  durationValue: number;
  // field_value
  fieldName: string;
  fieldOp: 'exists' | 'not_exists' | 'lte' | 'gte' | 'equals';
  fieldValue: string;
  // relation_exists
  relationForwardLabel: string;
  relationDirection: 'outgoing' | 'incoming' | 'both';
  // count
  countTarget: 'relations' | 'facts' | 'events' | 'participants';
  countOp: 'lte' | 'gte' | 'equals';
  countValue: number;
}

interface RuleVisualBuilderProps {
  entityTypes?: EntityType[];
  relationTypes?: RelationType[];
  initialState?: Partial<RuleBuilderState>;
  onStateChange: (state: RuleBuilderState, assertJson: Record<string, unknown>, jsonString: string) => void;
  isExpertMode: boolean;
  onToggleExpertMode: () => void;
  rawJson: string;
  onRawJsonChange: (json: string) => void;
}

export function buildAssertFromState(state: RuleBuilderState): Record<string, unknown> {
  switch (state.ruleKind) {
    case 'duration_between':
      return {
        duration_between: {
          from: state.fromField.trim() || 'birth_date',
          to: state.toField.trim() || 'death_date',
          [state.durationOp]: Number(state.durationValue) || 0,
        },
      };
    case 'chronology':
      return {
        duration_between: {
          from: state.fromField.trim() || 'start_date',
          to: state.toField.trim() || 'end_date',
          gte: 0,
        },
      };
    case 'field_value': {
      const field = state.fieldName.trim() || 'power_level';
      if (state.fieldOp === 'exists') return { field, exists: true };
      if (state.fieldOp === 'not_exists') return { field, not_exists: true };
      const numVal = Number(state.fieldValue);
      const val = isNaN(numVal) || state.fieldValue.trim() === '' ? state.fieldValue : numVal;
      return { field, [state.fieldOp]: val };
    }
    case 'relation_exists':
      return {
        relation_exists: {
          ...(state.relationForwardLabel.trim() ? { forwardLabel: state.relationForwardLabel.trim() } : {}),
          direction: state.relationDirection,
        },
      };
    case 'count':
      return {
        count: {
          target: state.countTarget,
          [state.countOp]: Number(state.countValue) || 0,
        },
      };
    default:
      return {
        duration_between: {
          from: 'birth_date',
          to: 'death_date',
          lte: 180,
        },
      };
  }
}

export function parseAssertToState(assertObj: any): Partial<RuleBuilderState> | null {
  if (!assertObj || typeof assertObj !== 'object') return null;

  if (assertObj.duration_between) {
    const d = assertObj.duration_between;
    const isChronology = d.gte === 0 && Object.keys(d).length === 3;
    if (isChronology) {
      return {
        ruleKind: 'chronology',
        fromField: d.from || 'start_date',
        toField: d.to || 'end_date',
      };
    }
    const ops = ['lte', 'gte', 'lt', 'gt', 'equals'] as const;
    const foundOp = ops.find((op) => op in d);
    return {
      ruleKind: 'duration_between',
      fromField: d.from || 'birth_date',
      toField: d.to || 'death_date',
      durationOp: foundOp || 'lte',
      durationValue: foundOp ? Number(d[foundOp]) : 180,
    };
  }

  if (assertObj.relation_exists) {
    const r = assertObj.relation_exists;
    return {
      ruleKind: 'relation_exists',
      relationForwardLabel: r.forwardLabel || '',
      relationDirection: r.direction || 'outgoing',
    };
  }

  if (assertObj.count) {
    const c = assertObj.count;
    const ops = ['lte', 'gte', 'equals'] as const;
    const foundOp = ops.find((op) => op in c);
    return {
      ruleKind: 'count',
      countTarget: c.target || 'relations',
      countOp: foundOp || 'lte',
      countValue: foundOp ? Number(c[foundOp]) : 1,
    };
  }

  if (assertObj.field) {
    const f = assertObj.field;
    if (assertObj.exists) return { ruleKind: 'field_value', fieldName: f, fieldOp: 'exists' };
    if (assertObj.not_exists) return { ruleKind: 'field_value', fieldName: f, fieldOp: 'not_exists' };
    const ops = ['lte', 'gte', 'equals'] as const;
    const foundOp = ops.find((op) => op in assertObj);
    return {
      ruleKind: 'field_value',
      fieldName: f,
      fieldOp: foundOp || 'equals',
      fieldValue: foundOp ? String(assertObj[foundOp]) : '',
    };
  }

  return null;
}

export function RuleVisualBuilder({
  relationTypes = [],
  onStateChange,
  isExpertMode,
  onToggleExpertMode,
  rawJson,
  onRawJsonChange,
}: RuleVisualBuilderProps) {
  const [state, setState] = useState<RuleBuilderState>({
    name: '凡人寿命上限',
    message: '凡人的寿命间隔不得超过 180 年',
    severity: 'error',
    target: 'entity',
    ruleKind: 'duration_between',
    fromField: 'birth_date',
    toField: 'death_date',
    durationOp: 'lte',
    durationValue: 180,
    fieldName: 'power_level',
    fieldOp: 'lte',
    fieldValue: '100',
    relationForwardLabel: relationTypes[0]?.forwardLabel || '师承',
    relationDirection: 'outgoing',
    countTarget: 'relations',
    countOp: 'lte',
    countValue: 1,
  });

  // 更新时触发回调
  useEffect(() => {
    if (!isExpertMode) {
      const assertJson = buildAssertFromState(state);
      const jsonString = JSON.stringify(assertJson, null, 2);
      onStateChange(state, assertJson, jsonString);
    }
  }, [state, isExpertMode, onStateChange]);

  // 预设法则模板
  function applyPreset(presetKey: 'lifespan' | 'chronology' | 'power_level' | 'mentorship' | 'allegiance') {
    if (presetKey === 'lifespan') {
      setState((prev) => ({
        ...prev,
        name: '凡人寿命上限约束',
        message: '凡人实体的生命跨度不得超过 180 年',
        ruleKind: 'duration_between',
        fromField: 'birth_date',
        toField: 'death_date',
        durationOp: 'lte',
        durationValue: 180,
      }));
    } else if (presetKey === 'chronology') {
      setState((prev) => ({
        ...prev,
        name: '事件先后时序约束',
        message: '起始时间必须先于或等于结束时间，不可逆序',
        ruleKind: 'chronology',
        fromField: 'start_date',
        toField: 'end_date',
      }));
    } else if (presetKey === 'power_level') {
      setState((prev) => ({
        ...prev,
        name: '实体实力阶位范围限制',
        message: '实体的战力评级数值不得超出既定世界界限 (≤ 100)',
        ruleKind: 'field_value',
        fieldName: 'power_level',
        fieldOp: 'lte',
        fieldValue: '100',
      }));
    } else if (presetKey === 'mentorship') {
      const defaultRel = relationTypes.find((r) => r.forwardLabel.includes('师') || r.forwardLabel.includes('传承'))?.forwardLabel || relationTypes[0]?.forwardLabel || '师承';
      setState((prev) => ({
        ...prev,
        name: '门徒尊师关系存在性约束',
        message: '该类型角色必须确立指向导师的师承关系',
        ruleKind: 'relation_exists',
        relationForwardLabel: defaultRel,
        relationDirection: 'outgoing',
      }));
    } else if (presetKey === 'allegiance') {
      setState((prev) => ({
        ...prev,
        name: '效忠领主唯一性规则',
        message: '封臣同时效忠的领主不得超过 1 位',
        ruleKind: 'count',
        countTarget: 'relations',
        countOp: 'lte',
        countValue: 1,
      }));
    }
  }

  // 动态生成自然语言解读
  const naturalExplanation = useMemo(() => {
    const opMap: Record<string, string> = {
      lte: '不超过 (≤)',
      gte: '不少于 (≥)',
      lt: '严格小于 (<)',
      gt: '严格大于 (>)',
      equals: '严格等于 (=)',
      exists: '必须已填写/存在',
      not_exists: '不得存在/留空',
    };

    switch (state.ruleKind) {
      case 'duration_between':
        return `实体的「${state.fromField || '起始时刻'}」至「${state.toField || '结束时刻'}」的时间差值，${opMap[state.durationOp] || '≤'} ${state.durationValue}（刻度/年）。超过该跨度将提示超出设定限制。`;
      case 'chronology':
        return `「${state.fromField || '开始时间'}」必须早于或等于「${state.toField || '结束时间'}」（时差 ≥ 0），保持时间线先后顺序。`;
      case 'field_value':
        if (state.fieldOp === 'exists') return `实体的属性「${state.fieldName || '字段'}」必须存在且不可为空。`;
        if (state.fieldOp === 'not_exists') return `实体的属性「${state.fieldName || '字段'}」不得存在或须留空。`;
        return `实体的属性「${state.fieldName || '字段'}」数值必须 ${opMap[state.fieldOp]} ${state.fieldValue}。`;
      case 'relation_exists':
        return `实体必须${state.relationDirection === 'outgoing' ? '指向' : state.relationDirection === 'incoming' ? '被指向' : '关联'}名为「${state.relationForwardLabel || '关系'}」的实体。`;
      case 'count':
        return `实体所挂载的 ${state.countTarget === 'relations' ? '关联关系' : state.countTarget === 'events' ? '历史事件' : '设定事实'} 数量，必须 ${opMap[state.countOp]} ${state.countValue} 条。`;
      default:
        return '自定义规则约束。';
    }
  }, [state]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* 预设模板卡片区 */}
      <div>
        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <IconSparkles size={12} style={{ color: 'var(--accent)' }} />
          <span>点击快速载入规则预设模板:</span>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset('lifespan')}
            style={{ fontSize: '11px', padding: '3px 8px' }}
          >
            ⏳ 寿命上限 (≤180年)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset('chronology')}
            style={{ fontSize: '11px', padding: '3px 8px' }}
          >
            📅 时间先后 (起止时序)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset('power_level')}
            style={{ fontSize: '11px', padding: '3px 8px' }}
          >
            🏷️ 属性数值 (战力阶位)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset('mentorship')}
            style={{ fontSize: '11px', padding: '3px 8px' }}
          >
            🔗 必备关系 (师承约束)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset('allegiance')}
            style={{ fontSize: '11px', padding: '3px 8px' }}
          >
            🔢 数量上限 (效忠领主)
          </button>
        </div>
      </div>

      {/* 模式切换与基本信息 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px solid var(--border-subtle)' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
          {isExpertMode ? '⚙️ 代码模式 (JSON DSL)' : '🎨 可视化规则配置'}
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleExpertMode}
          style={{ fontSize: '11px', color: 'var(--accent)' }}
        >
          {isExpertMode ? '← 返回可视化模式' : '切换为代码模式 →'}
        </button>
      </div>

      {/* 规则基本元数据表单 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            规则名称 <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <input
            required
            className="input"
            value={state.name}
            onChange={(e) => setState((p) => ({ ...p, name: e.target.value }))}
            placeholder="例如：凡人寿命上限、领主唯一性..."
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            触发违规提示语 (Alert Message)
          </label>
          <input
            className="input"
            value={state.message}
            onChange={(e) => setState((p) => ({ ...p, message: e.target.value }))}
            placeholder="违背规则时向创作者弹出的提示"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            判定严格程度 (Severity)
          </label>
          <select
            className="input"
            value={state.severity}
            onChange={(e) => setState((p) => ({ ...p, severity: e.target.value as any }))}
          >
            <option value="error">❌ 阻断性冲突 (Error) - 必须修复方可通过</option>
            <option value="warning">⚠️ 警告提示 (Warning) - 标记潜在冲突</option>
            <option value="suggestion">💡 创作建议 (Suggestion) - 提示性备忘</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            约束对象 (Target Kind)
          </label>
          <select
            className="input"
            value={state.target}
            onChange={(e) => setState((p) => ({ ...p, target: e.target.value as any }))}
          >
            <option value="entity">实体对象 (Entity)</option>
            <option value="relation">关联关系 (Relation)</option>
            <option value="event">历史事件 (Event)</option>
            <option value="fact">设定事实 (Fact)</option>
          </select>
        </div>
      </div>

      {isExpertMode ? (
        /* 专家 JSON 模式 */
        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            规则定义代码 (JSON DSL):
          </label>
          <textarea
            rows={7}
            value={rawJson}
            onChange={(e) => onRawJsonChange(e.target.value)}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', width: '100%', boxSizing: 'border-box' }}
          />
        </div>
      ) : (
        /* 图形化交互配置区 */
        <div style={{ background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)', padding: '12px' }}>
          {/* 规则类型大 Tab */}
          <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-app)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', marginBottom: '12px', flexWrap: 'wrap' }}>
            {[
              { id: 'duration_between', label: '⏳ 历时跨度', desc: '两时间点间隔' },
              { id: 'chronology', label: '📅 时间先后', desc: '先后早晚顺序' },
              { id: 'field_value', label: '🏷️ 属性数值', desc: '数值或存在性' },
              { id: 'relation_exists', label: '🔗 必备关系', desc: '关联存在性判定' },
              { id: 'count', label: '🔢 数量上限', desc: '关联数量限制' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn btn-sm ${state.ruleKind === tab.id ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setState((p) => ({ ...p, ruleKind: tab.id as RuleKind }))}
                style={{ flex: 1, minWidth: '90px', fontSize: '11px', padding: '4px 6px' }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 依据 ruleKind 动态渲染表单 */}
          {state.ruleKind === 'duration_between' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    起始时刻字段名 (From)
                  </label>
                  <input
                    className="input"
                    value={state.fromField}
                    onChange={(e) => setState((p) => ({ ...p, fromField: e.target.value }))}
                    placeholder="birth_date"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    终止时刻字段名 (To)
                  </label>
                  <input
                    className="input"
                    value={state.toField}
                    onChange={(e) => setState((p) => ({ ...p, toField: e.target.value }))}
                    placeholder="death_date"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    历时约束条件
                  </label>
                  <select
                    className="input"
                    value={state.durationOp}
                    onChange={(e) => setState((p) => ({ ...p, durationOp: e.target.value as any }))}
                  >
                    <option value="lte">跨度不超过 (≤ lte)</option>
                    <option value="gte">跨度不少于 (≥ gte)</option>
                    <option value="lt">严格小于 (&lt; lt)</option>
                    <option value="gt">严格大于 (&gt; gt)</option>
                    <option value="equals">严格等于 (= equals)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    历时阈值 (刻度/年/Tick)
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={state.durationValue}
                    onChange={(e) => setState((p) => ({ ...p, durationValue: Number(e.target.value) || 0 }))}
                    placeholder="180"
                  />
                </div>
              </div>
            </div>
          )}

          {state.ruleKind === 'chronology' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  必须较早发生字段 (Before / Start)
                </label>
                <input
                  className="input"
                  value={state.fromField}
                  onChange={(e) => setState((p) => ({ ...p, fromField: e.target.value }))}
                  placeholder="start_date 或 birth_date"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  必须较晚发生字段 (After / End)
                </label>
                <input
                  className="input"
                  value={state.toField}
                  onChange={(e) => setState((p) => ({ ...p, toField: e.target.value }))}
                  placeholder="end_date 或 death_date"
                />
              </div>
            </div>
          )}

          {state.ruleKind === 'field_value' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  目标属性字段键名 (Field Key)
                </label>
                <input
                  className="input"
                  value={state.fieldName}
                  onChange={(e) => setState((p) => ({ ...p, fieldName: e.target.value }))}
                  placeholder="例如：power_level, danger_rank, race..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    比较方式
                  </label>
                  <select
                    className="input"
                    value={state.fieldOp}
                    onChange={(e) => setState((p) => ({ ...p, fieldOp: e.target.value as any }))}
                  >
                    <option value="lte">数值不超过 (≤)</option>
                    <option value="gte">数值不少于 (≥)</option>
                    <option value="equals">严格相等 (=)</option>
                    <option value="exists">必须已填写 (exists)</option>
                    <option value="not_exists">不得填写/留空 (not_exists)</option>
                  </select>
                </div>
                {state.fieldOp !== 'exists' && state.fieldOp !== 'not_exists' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      目标数值或内容
                    </label>
                    <input
                      className="input"
                      value={state.fieldValue}
                      onChange={(e) => setState((p) => ({ ...p, fieldValue: e.target.value }))}
                      placeholder="例如：100"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {state.ruleKind === 'relation_exists' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  必须存在的关系标签 (Forward Label)
                </label>
                <input
                  className="input"
                  value={state.relationForwardLabel}
                  onChange={(e) => setState((p) => ({ ...p, relationForwardLabel: e.target.value }))}
                  placeholder="例如：师承、统治、效忠、盟约..."
                  list="relation-options"
                />
                <datalist id="relation-options">
                  {relationTypes.map((r) => (
                    <option key={r.id} value={r.forwardLabel} />
                  ))}
                </datalist>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  关系方向 (Direction)
                </label>
                <select
                  className="input"
                  value={state.relationDirection}
                  onChange={(e) => setState((p) => ({ ...p, relationDirection: e.target.value as any }))}
                >
                  <option value="outgoing">从自身向外指向 (→ Outgoing)</option>
                  <option value="incoming">从外部指向自身 (← Incoming)</option>
                  <option value="both">任一方向连接 (⇄ Both)</option>
                </select>
              </div>
            </div>
          )}

          {state.ruleKind === 'count' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  统计对象
                </label>
                <select
                  className="input"
                  value={state.countTarget}
                  onChange={(e) => setState((p) => ({ ...p, countTarget: e.target.value as any }))}
                >
                  <option value="relations">关联关系数量 (Relations)</option>
                  <option value="events">参与事件数 (Events)</option>
                  <option value="facts">设定事实数 (Facts)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  限制条件
                </label>
                <select
                  className="input"
                  value={state.countOp}
                  onChange={(e) => setState((p) => ({ ...p, countOp: e.target.value as any }))}
                >
                  <option value="lte">数量上限 (≤)</option>
                  <option value="gte">数量下限 (≥)</option>
                  <option value="equals">精确相等 (=)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  数量阈值 (条数)
                </label>
                <input
                  type="number"
                  className="input"
                  value={state.countValue}
                  onChange={(e) => setState((p) => ({ ...p, countValue: Number(e.target.value) || 0 }))}
                  placeholder="1"
                />
              </div>
            </div>
          )}

          {/* 实时自然语言解读 */}
          <div
            style={{
              marginTop: '12px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
            }}
          >
            <IconLightbulb size={16} style={{ color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#10b981' }}>
                规则逻辑实时说明
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', lineHeight: '1.5' }}>
                {naturalExplanation}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
