import React from 'react';
import type { World, Entity, Relation, WorldEvent, WorldMap, ValidationIssue } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { getGenreInfo } from '../../lib/worldGenres';
import {
  IconBook,
  IconNetwork,
  IconClock,
  IconMap,
  IconScale,
  IconQuill,
  IconCheck,
  IconAlertTriangle,
  IconPlus,
} from '../ui/Icons';
import { WorkflowGuideCard } from './WorkflowGuideCard';
import type { NavTab } from '../layout/Sidebar';

interface WorldDashboardProps {
  world: World;
  entities: Entity[];
  relations: Relation[];
  events: WorldEvent[];
  maps: WorldMap[];
  issues: ValidationIssue[];
  workCount?: number;
  onNavigate: (tab: NavTab) => void;
  onOpenCreateEntity: () => void;
  onOpenCreateEvent: () => void;
  onOpenTutorial: () => void;
}

export function WorldDashboard({
  world,
  entities,
  relations,
  events,
  maps,
  issues,
  workCount = 0,
  onNavigate,
  onOpenCreateEntity,
  onOpenCreateEvent,
  onOpenTutorial,
}: WorldDashboardProps) {
  // 计算 Canon 状态分布
  const canonCount = entities.filter((e) => e.canonStatus === 'canon').length;
  const pendingCount = entities.filter((e) => e.canonStatus === 'pending').length;
  const draftCount = entities.filter((e) => e.canonStatus === 'draft').length;
  const retconnedCount = entities.filter((e) => e.canonStatus === 'retconned').length;
  const totalEntities = entities.length;

  const errorIssues = issues.filter((i) => i.severity === 'error');
  const warningIssues = issues.filter((i) => i.severity !== 'error');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 顶部世界档案信息 */}
      <div className="panel-card" style={{ padding: '22px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                世界概览
              </span>
              {(() => {
                const info = getGenreInfo(world.genre);
                return (
                  <Badge variant="neutral" size="sm" title={info.description}>
                    <span>{info.label}</span>
                  </Badge>
                );
              })()}
              {world.archivedAt ? (
                <Badge variant="archived" size="sm">只读模式</Badge>
              ) : (
                <Badge variant="canon" size="sm">设定一致</Badge>
              )}
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
              {world.name}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '760px', lineHeight: '1.6' }}>
              {world.description || '当前世界暂无文字描述。可在偏好设置中补充世界观故事梗概与核心背景设定。'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <Button
              variant="gold"
              onClick={onOpenCreateEntity}
              disabled={Boolean(world.archivedAt)}
              icon={<IconPlus size={15} />}
            >
              录入实体
            </Button>
            <Button
              variant="secondary"
              onClick={onOpenCreateEvent}
              disabled={Boolean(world.archivedAt)}
              icon={<IconPlus size={15} />}
            >
              记录事件
            </Button>
          </div>
        </div>

        {/* 核心指标统计横幅（大字号、清晰可读） */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
            marginTop: '20px',
            paddingTop: '18px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
            onClick={() => onNavigate('entities')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-tertiary)' }}>
              <IconBook size={16} />
              <span>实体总数</span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
              {entities.length}
            </div>
          </div>

          <div
            style={{
              padding: '12px 16px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
            onClick={() => onNavigate('graph')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-tertiary)' }}>
              <IconNetwork size={16} />
              <span>实体关系</span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--accent)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
              {relations.length}
            </div>
          </div>

          <div
            style={{
              padding: '12px 16px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
            onClick={() => onNavigate('timeline')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-tertiary)' }}>
              <IconClock size={16} />
              <span>历史事件</span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
              {events.length}
            </div>
          </div>

          <div
            style={{
              padding: '12px 16px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
            onClick={() => onNavigate('map')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-tertiary)' }}>
              <IconMap size={16} />
              <span>地图数量</span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
              {maps.length}
            </div>
          </div>

          <div
            style={{
              padding: '12px 16px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
            onClick={() => onNavigate('canon')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-tertiary)' }}>
              <IconScale size={16} />
              <span>规则检查</span>
            </div>
            <div
              style={{
                fontSize: '24px',
                fontWeight: 700,
                color: errorIssues.length > 0 ? 'var(--danger)' : 'var(--success)',
                marginTop: '4px',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {issues.length === 0 ? '无冲突' : `${issues.length} 项问题`}
            </div>
          </div>
        </div>
      </div>

      {/* 世界观构建工作流路线图向导 */}
      <WorkflowGuideCard
        entityCount={entities.length}
        relationCount={relations.length}
        eventCount={events.length}
        mapCount={maps.length}
        workCount={workCount}
        issueCount={issues.length}
        onNavigate={onNavigate}
        onOpenTutorial={onOpenTutorial}
      />

      {/* 两栏内容：正典状态治理 & 核心工作区 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* 正典状态分布 */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                <IconScale size={17} style={{ color: 'var(--accent)' }} />
                <span>设定成熟度</span>
              </h2>
              <p className="panel-subtitle">正式设定与草稿状态分布</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('canon')}>
              管理设定 →
            </Button>
          </div>

          {/* 状态占比分布条 */}
          {totalEntities > 0 && (
            <div
              style={{
                display: 'flex',
                height: '6px',
                borderRadius: '99px',
                overflow: 'hidden',
                backgroundColor: 'var(--border-subtle)',
                marginBottom: '16px',
              }}
            >
              <div style={{ width: `${(canonCount / totalEntities) * 100}%`, backgroundColor: 'var(--accent)' }} title={`Canon: ${canonCount}`} />
              <div style={{ width: `${(pendingCount / totalEntities) * 100}%`, backgroundColor: 'var(--warning)' }} title={`Pending: ${pendingCount}`} />
              <div style={{ width: `${(draftCount / totalEntities) * 100}%`, backgroundColor: 'var(--draft)' }} title={`Draft: ${draftCount}`} />
              <div style={{ width: `${(retconnedCount / totalEntities) * 100}%`, backgroundColor: 'var(--danger)' }} title={`Retconned: ${retconnedCount}`} />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Badge variant="canon">Canon</Badge>
                <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>定稿设定（正式确立，参与冲突校验）</span>
              </div>
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>{canonCount}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Badge variant="pending">Pending</Badge>
                <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>待审设定（已录入，等待校验）</span>
              </div>
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>{pendingCount}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Badge variant="draft">Draft</Badge>
                <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>随手草稿（临时记录，不参与正文约束）</span>
              </div>
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>{draftCount}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Badge variant="retconned">Retconned</Badge>
                <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>已废止条目（被新设定推翻的旧设定）</span>
              </div>
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '15px' }}>{retconnedCount}</strong>
            </div>

            {issues.length > 0 && (
              <div
                style={{
                  marginTop: '6px',
                  padding: '10px 12px',
                  background: 'var(--danger-subtle)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--danger-border)',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                }}
              >
                <IconAlertTriangle size={15} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <span style={{ color: 'var(--danger)', fontWeight: 600 }}>存在 {errorIssues.length} 个规则冲突项</span>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '2px' }}>
                    检测到时间线或引用关系异常，请进入正典治理面板逐项修正。
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 核心工作区入口 */}
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                <span>常用入口</span>
              </h2>
              <p className="panel-subtitle">进入指定子系统进行实体编纂与规则管理</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div
              className="item-card"
              onClick={() => onNavigate('entities')}
              style={{ padding: '12px' }}
            >
              <div style={{ color: 'var(--accent)', display: 'flex' }}>
                <IconBook size={18} />
              </div>
              <div>
                <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>实体档案库</strong>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                  按类型查看和编辑人物、地点、派系与物品档案
                </p>
              </div>
            </div>

            <div
              className="item-card"
              onClick={() => onNavigate('graph')}
              style={{ padding: '12px' }}
            >
              <div style={{ color: 'var(--accent)', display: 'flex' }}>
                <IconNetwork size={18} />
              </div>
              <div>
                <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>关系网络图谱</strong>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                  检视实体之间的双向交互网络与依赖链
                </p>
              </div>
            </div>

            <div
              className="item-card"
              onClick={() => onNavigate('timeline')}
              style={{ padding: '12px' }}
            >
              <div style={{ color: 'var(--canon-gold)', display: 'flex' }}>
                <IconClock size={18} />
              </div>
              <div>
                <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>编年史与快照</strong>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                  通过时间刻度定位历史，检视任意时点的世界投影
                </p>
              </div>
            </div>

            <div
              className="item-card"
              onClick={() => onNavigate('ai')}
              style={{ padding: '12px' }}
            >
              <div style={{ color: 'var(--canon-gold)', display: 'flex' }}>
                <IconQuill size={18} />
              </div>
              <div>
                <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>构思提案</strong>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                  把新构思拆成可核对的改动，再决定是否写入世界
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
