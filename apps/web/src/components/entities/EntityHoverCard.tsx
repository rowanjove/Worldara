import React from 'react';
import type { Entity, EntityType } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { IconBook, IconExternalLink } from '../ui/Icons';
import { formatEntityTypeLabel } from '../../lib/entityTypes';

interface EntityHoverCardProps {
  entity: Entity;
  entityType?: EntityType | undefined;
  onSelectEntity?: ((entityId: string) => void) | undefined;
  style?: React.CSSProperties | undefined;
  className?: string | undefined;
}

export function EntityHoverCard({
  entity,
  entityType,
  onSelectEntity,
  style,
  className = '',
}: EntityHoverCardProps) {
  const doc = (entity.document ?? {}) as Record<string, unknown>;
  const summary =
    (doc.summary as string) ||
    (doc.description as string) ||
    (doc.intro as string) ||
    (doc.bio as string) ||
    entity.subtitle ||
    '暂无详细简介设定';

  const tags = entity.tags ?? [];

  return (
    <div
      className={`panel-card shadow-lg ${className}`}
      style={{
        width: '300px',
        padding: '12px 14px',
        borderRadius: 'var(--radius-md, 8px)',
        background: 'var(--bg-surface-elevated, #ffffff)',
        border: '1px solid var(--border-subtle, #e5e7eb)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        ...style,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 头部：名称与徽章 */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <IconBook size={14} style={{ color: 'var(--canon-gold, #c69214)' }} />
            <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{entity.name}</strong>
          </div>
          {entity.subtitle && (
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {entity.subtitle}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {entityType && (
            <Badge variant="neutral" size="sm">
              {formatEntityTypeLabel(entityType)}
            </Badge>
          )}
          <Badge
            variant={
              entity.canonStatus === 'canon'
                ? 'canon'
                : entity.canonStatus === 'retconned'
                  ? 'danger'
                  : 'neutral'
            }
            size="sm"
          >
            {entity.canonStatus}
          </Badge>
        </div>
      </div>

      {/* 简介 */}
      <div
        style={{
          fontSize: '11px',
          color: 'var(--text-secondary)',
          lineHeight: '1.45',
          maxHeight: '70px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
        }}
      >
        {summary}
      </div>

      {/* 标签 */}
      {tags.length > 0 && (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
          {tags.slice(0, 4).map((t) => (
            <span
              key={t}
              style={{
                fontSize: '10px',
                padding: '1px 5px',
                background: 'var(--bg-surface)',
                borderRadius: '4px',
                color: 'var(--text-tertiary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              #{t}
            </span>
          ))}
          {tags.length > 4 && (
            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
              +{tags.length - 4}
            </span>
          )}
        </div>
      )}

      {/* 底部操作 */}
      {onSelectEntity && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '4px', borderTop: '1px solid var(--border-subtle)' }}>
          <Button
            variant="ghost"
            size="sm"
            style={{ fontSize: '11px', padding: '2px 8px', height: '24px' }}
            onClick={() => onSelectEntity(entity.id)}
          >
            <span>查看完整档案</span>
            <IconExternalLink size={11} />
          </Button>
        </div>
      )}
    </div>
  );
}
