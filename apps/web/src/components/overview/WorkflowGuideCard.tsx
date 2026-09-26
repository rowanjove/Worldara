import React from 'react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  IconCompass,
  IconBook,
  IconNetwork,
  IconClock,
  IconMap,
  IconCheck,
  IconArrowRight,
  IconScale,
  IconLightbulb,
} from '../ui/Icons';
import type { NavTab } from '../layout/Sidebar';

interface WorkflowGuideCardProps {
  entityCount: number;
  relationCount: number;
  eventCount: number;
  mapCount: number;
  workCount: number;
  issueCount: number;
  onNavigate: (tab: NavTab) => void;
  onOpenTutorial: () => void;
}

export function WorkflowGuideCard({
  entityCount,
  relationCount,
  eventCount,
  mapCount,
  workCount,
  issueCount: _issueCount,
  onNavigate,
  onOpenTutorial,
}: WorkflowGuideCardProps) {
  const steps = [
    {
      num: 1,
      id: 'entities' as NavTab,
      title: '录入人物与地点',
      desc: '创建主角、配角、主要城池地点与门派势力',
      count: entityCount,
      countLabel: '个实体',
      done: entityCount > 0,
      actionText: entityCount > 0 ? '管理实体' : '立即录入',
      icon: <IconBook size={17} />,
    },
    {
      num: 2,
      id: 'graph' as NavTab,
      title: '建立关系网络',
      desc: '理顺人物与组织之间的同盟、敌对与从属关系',
      count: relationCount,
      countLabel: '条关系',
      done: relationCount > 0,
      actionText: relationCount > 0 ? '查看图谱' : '建立关系',
      icon: <IconNetwork size={17} />,
    },
    {
      num: 3,
      id: 'timeline' as NavTab,
      title: '排布历史大事记',
      desc: '按时间点 (Tick) 记录大战与历史转折点',
      count: eventCount,
      countLabel: '个事件',
      done: eventCount > 0,
      actionText: eventCount > 0 ? '编年史' : '记新事件',
      icon: <IconClock size={17} />,
    },
    {
      num: 4,
      id: 'map' as NavTab,
      title: '绘制地理地图',
      desc: '在多图层地图上标出城池坐标与势力疆域',
      count: mapCount,
      countLabel: '张地图',
      done: mapCount > 0,
      actionText: mapCount > 0 ? '查阅地图' : '新建地图',
      icon: <IconMap size={17} />,
    },
    {
      num: 5,
      id: 'manuscript' as NavTab,
      title: '写分卷与场景',
      desc: '开始写正文，并核对出场人物与地点是否矛盾',
      count: workCount,
      countLabel: '部作品',
      done: workCount > 0,
      actionText: workCount > 0 ? '继续写作' : '开启作品',
      icon: <IconScale size={17} />,
    },
  ];

  const completedStepsCount = steps.filter((s) => s.done).length;

  return (
    <div className="workflow-guide-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--accent)', display: 'flex' }}>
              <IconCompass size={18} />
            </span>
            <strong style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
              创作流程路线图
            </strong>
            <Badge variant="neutral" size="sm">
              设定进度 {completedStepsCount}/5
            </Badge>
          </div>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', maxWidth: '720px', lineHeight: '1.6' }}>
            不知道从哪开始？按步骤先立人物、后连关系、再记大事，最后开写正文。点击下方卡片可直接前往。
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenTutorial}
            style={{ color: '#d8b4fe', border: '1px solid rgba(139, 92, 246, 0.4)', fontSize: '13px', padding: '6px 14px' }}
            icon={<IconLightbulb size={15} />}
          >
            不会用？打开使用教程
          </Button>
        </div>
      </div>

      {/* 5 步流程网格 */}
      <div className="workflow-step-grid">
        {steps.map((step) => (
          <div
            key={step.num}
            className={`workflow-step-item ${step.done ? 'completed' : ''}`}
            onClick={() => onNavigate(step.id)}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div className={`workflow-step-num ${step.done ? 'done' : ''}`}>
                  {step.done ? <IconCheck size={14} /> : step.num}
                </div>
                <span style={{ fontSize: '12.5px', fontFamily: 'var(--font-mono)', color: step.done ? 'var(--success)' : 'var(--text-tertiary)', fontWeight: 600 }}>
                  {step.count} {step.countLabel}
                </span>
              </div>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '5px' }}>
                {step.title}
              </h4>
              <p style={{ fontSize: '12.5px', color: 'var(--text-tertiary)', lineHeight: '1.5', marginBottom: '14px' }}>
                {step.desc}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', marginTop: '4px' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                {step.actionText}
                <IconArrowRight size={12} />
              </span>
              <span style={{ color: 'var(--text-disabled)' }}>
                {step.icon}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
