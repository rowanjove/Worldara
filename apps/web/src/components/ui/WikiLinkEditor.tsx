'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import type { Entity, EntityType } from '../../lib/types';
import { Badge } from './Badge';
import { Button } from './Button';
import { EntityHoverCard } from '../entities/EntityHoverCard';
import { IconBook, IconEye, IconQuill } from './Icons';
import { formatEntityTypeLabel } from '../../lib/entityTypes';

interface WikiLinkEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
  entities?: Entity[] | undefined;
  entityTypes?: EntityType[] | undefined;
  onSelectEntity?: ((entityId: string) => void) | undefined;
  minHeight?: string | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
}

interface TriggerInfo {
  type: '[[' | '@';
  startIndex: number;
  query: string;
}

export function WikiLinkEditor({
  value,
  onChange,
  placeholder = '在此输入正文内容（输入 [[ 或 @ 唤起世界设定智能联想）...',
  entities = [],
  entityTypes = [],
  onSelectEntity,
  minHeight = '240px',
  disabled = false,
  className = '',
  style,
}: WikiLinkEditorProps) {
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [trigger, setTrigger] = useState<TriggerInfo | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hoveredEntity, setHoveredEntity] = useState<{ entity: Entity; rect: DOMRect } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 实体快速查找映射
  const entityMap = useMemo(() => {
    const map = new Map<string, Entity>();
    for (const ent of entities) {
      map.set(ent.name, ent);
    }
    return map;
  }, [entities]);

  // 根据当前输入的 trigger.query 筛选候选实体
  const candidates = useMemo(() => {
    if (!trigger) return [];
    const q = trigger.query.toLowerCase().trim();
    if (!q) {
      // 默认按 canon 正典排序前 8 个
      return [...entities]
        .sort((a, b) => (a.canonStatus === 'canon' ? -1 : 1))
        .slice(0, 8);
    }
    return entities
      .filter((e) => e.name.toLowerCase().includes(q) || e.subtitle?.toLowerCase().includes(q))
      .slice(0, 8);
  }, [trigger, entities]);

  // 检查当前光标位置是否触发了 [[ 或 @
  const detectTrigger = useCallback((text: string, cursorPos: number) => {
    const textBefore = text.slice(0, cursorPos);
    // 检查 [[触发
    const wikiMatch = textBefore.match(/\[\[([^\]\n]*)$/);
    if (wikiMatch && wikiMatch.index !== undefined) {
      setTrigger({
        type: '[[',
        startIndex: wikiMatch.index,
        query: wikiMatch[1] ?? '',
      });
      setSelectedIndex(0);
      return;
    }
    // 检查 @触发
    const atMatch = textBefore.match(/@([^\s\n]*)$/);
    if (atMatch && atMatch.index !== undefined) {
      setTrigger({
        type: '@',
        startIndex: atMatch.index,
        query: atMatch[1] ?? '',
      });
      setSelectedIndex(0);
      return;
    }
    setTrigger(null);
  }, []);

  // 处理文本输入
  function handleTextChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const nextVal = e.target.value;
    onChange(nextVal);
    detectTrigger(nextVal, e.target.selectionStart ?? nextVal.length);
  }

  // 插入补全的实体
  const insertEntity = useCallback((entity: Entity) => {
    if (!trigger || !textareaRef.current) return;
    const textarea = textareaRef.current;
    const currentText = value;
    const cursorPos = textarea.selectionStart;

    const before = currentText.slice(0, trigger.startIndex);
    const after = currentText.slice(cursorPos);
    const replacement = `[[${entity.name}]]`;
    const newText = before + replacement + after;
    const newCursor = before.length + replacement.length;

    onChange(newText);
    setTrigger(null);

    // 延时恢复焦点与光标位置
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursor, newCursor);
    }, 10);
  }, [trigger, value, onChange]);

  // 处理键盘导航
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!trigger || candidates.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % candidates.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + candidates.length) % candidates.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const selected = candidates[selectedIndex];
      if (selected) {
        insertEntity(selected);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setTrigger(null);
    }
  }

  // 字数统计
  const wordCount = value.replace(/\s+/g, '').length;

  return (
    <div
      className={`wiki-link-editor ${className}`}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 'var(--radius-md, 8px)',
        border: '1px solid var(--border-subtle, #e5e7eb)',
        background: 'var(--bg-surface, #ffffff)',
        ...style,
      }}
    >
      {/* 顶部工具栏 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderBottom: '1px solid var(--border-subtle, #e5e7eb)',
          background: 'var(--bg-surface-elevated, #f9fafb)',
          borderTopLeftRadius: 'inherit',
          borderTopRightRadius: 'inherit',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            输入 <kbd style={{ padding: '1px 4px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: '3px', fontSize: '10px' }}>[[</kbd> 或 <kbd style={{ padding: '1px 4px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: '3px', fontSize: '10px' }}>@</kbd> 智能引用正典实体
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
            {wordCount.toLocaleString()} 字
          </span>
          <div style={{ display: 'flex', borderRadius: 'var(--radius-sm, 6px)', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'edit' ? 'btn-gold' : 'btn-ghost'}`}
              style={{ padding: '2px 8px', height: '26px', fontSize: '11px', borderRadius: 0 }}
              onClick={() => setMode('edit')}
            >
              <IconQuill size={12} />
              <span>编辑</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'preview' ? 'btn-gold' : 'btn-ghost'}`}
              style={{ padding: '2px 8px', height: '26px', fontSize: '11px', borderRadius: 0 }}
              onClick={() => setMode('preview')}
            >
              <IconEye size={12} />
              <span>预览</span>
            </button>
          </div>
        </div>
      </div>

      {/* 编辑区 */}
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {mode === 'edit' ? (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            onClick={(e) => detectTrigger(value, e.currentTarget.selectionStart ?? value.length)}
            onKeyUp={(e) => {
              if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                detectTrigger(value, e.currentTarget.selectionStart ?? value.length);
              }
            }}
            placeholder={placeholder}
            disabled={disabled}
            style={{
              width: '100%',
              minHeight,
              padding: '12px 14px',
              border: 'none',
              outline: 'none',
              resize: 'vertical',
              fontSize: '13px',
              lineHeight: '1.6',
              fontFamily: 'inherit',
              background: 'transparent',
              color: 'var(--text-primary)',
            }}
          />
        ) : (
          /* 预览模式：解析 [[实体名]] */
          <div
            style={{
              padding: '12px 14px',
              minHeight,
              fontSize: '13px',
              lineHeight: '1.6',
              color: 'var(--text-primary)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {value.trim() ? (
              renderWithWikiLinks(value, entityMap, (entity, rect) => {
                setHoveredEntity({ entity, rect });
              }, () => setHoveredEntity(null), onSelectEntity)
            ) : (
              <span style={{ color: 'var(--text-tertiary)' }}>（暂无正文内容）</span>
            )}
          </div>
        )}

        {/* 联想补全下拉浮层 */}
        {mode === 'edit' && trigger && candidates.length > 0 && (
          <div
            className="autocomplete-dropdown shadow-lg"
            style={{
              position: 'absolute',
              bottom: '12px',
              left: '12px',
              width: '320px',
              maxHeight: '240px',
              overflowY: 'auto',
              background: 'var(--bg-surface-elevated, #ffffff)',
              border: '1px solid var(--border-subtle, #e5e7eb)',
              borderRadius: 'var(--radius-md, 8px)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
              zIndex: 100,
              padding: '4px',
            }}
          >
            <div
              style={{
                fontSize: '10px',
                color: 'var(--text-tertiary)',
                padding: '4px 8px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>匹配世界实体 ({candidates.length})</span>
              <span>↑↓ 选择 · 回车插入</span>
            </div>
            {candidates.map((cand, idx) => {
              const type = entityTypes.find((t) => t.id === cand.typeId);
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cand.id}
                  onClick={() => insertEntity(cand)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: 'var(--radius-sm, 6px)',
                    cursor: 'pointer',
                    background: isSelected ? 'var(--accent-subtle, #fef3c7)' : 'transparent',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconBook size={13} style={{ color: 'var(--canon-gold)' }} />
                    <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{cand.name}</strong>
                    {cand.subtitle && (
                      <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                        {cand.subtitle}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {type && <Badge variant="neutral" size="sm">{formatEntityTypeLabel(type)}</Badge>}
                    <Badge variant={cand.canonStatus === 'canon' ? 'canon' : 'neutral'} size="sm">
                      {cand.canonStatus}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 预览悬停卡片 */}
        {mode === 'preview' && hoveredEntity && (
          <div
            style={{
              position: 'fixed',
              top: `${hoveredEntity.rect.bottom + 6}px`,
              left: `${Math.min(hoveredEntity.rect.left, window.innerWidth - 320)}px`,
              zIndex: 9999,
            }}
            onMouseEnter={() => {}}
            onMouseLeave={() => setHoveredEntity(null)}
          >
            <EntityHoverCard
              entity={hoveredEntity.entity}
              entityType={entityTypes.find((t) => t.id === hoveredEntity.entity.typeId)}
              onSelectEntity={onSelectEntity}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 辅助函数：将文本中的 [[实体名]] 转换为高亮交互标签
 */
function renderWithWikiLinks(
  text: string,
  entityMap: Map<string, Entity>,
  onHover: (entity: Entity, rect: DOMRect) => void,
  onLeave: () => void,
  onSelect?: ((id: string) => void) | undefined
) {
  const parts: React.ReactNode[] = [];
  const regex = /\[\[(.*?)\]\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // 匹配前的普通文本
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const entityName = match[1]?.trim() ?? '';
    const entity = entityMap.get(entityName);

    if (entity) {
      parts.push(
        <span
          key={`wiki-${match.index}`}
          className="wiki-link-chip"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '1px 6px',
            borderRadius: '4px',
            background: 'var(--accent-subtle, rgba(217, 119, 6, 0.12))',
            color: 'var(--canon-gold, #b45309)',
            fontWeight: 500,
            cursor: 'pointer',
            border: '1px solid rgba(217, 119, 6, 0.25)',
            margin: '0 2px',
          }}
          onMouseEnter={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onHover(entity, rect);
          }}
          onMouseLeave={onLeave}
          onClick={() => {
            if (onSelect) onSelect(entity.id);
          }}
          title={`查看正典实体「${entity.name}」`}
        >
          <IconBook size={12} />
          <span>{entityName}</span>
        </span>
      );
    } else {
      // 实体未找到，保持普通标记样式
      parts.push(
        <span
          key={`unknown-${match.index}`}
          style={{
            padding: '1px 4px',
            borderRadius: '4px',
            background: 'var(--bg-surface-elevated)',
            color: 'var(--text-tertiary)',
            border: '1px dashed var(--border-subtle)',
            margin: '0 2px',
          }}
          title="未在当前世界中找到此实体"
        >
          [[{entityName}]]
        </span>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function WikiLinkViewer({
  text,
  entities = [],
  entityTypes = [],
  onSelectEntity,
  style,
  className = '',
}: {
  text: string;
  entities?: Entity[] | undefined;
  entityTypes?: EntityType[] | undefined;
  onSelectEntity?: ((entityId: string) => void) | undefined;
  style?: React.CSSProperties | undefined;
  className?: string | undefined;
}) {
  const [hoveredEntity, setHoveredEntity] = useState<{ entity: Entity; rect: DOMRect } | null>(null);

  const entityMap = useMemo(() => {
    const map = new Map<string, Entity>();
    for (const ent of entities) map.set(ent.name, ent);
    return map;
  }, [entities]);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        fontSize: '12px',
        lineHeight: '1.6',
        color: 'var(--text-secondary)',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        ...style,
      }}
    >
      {renderWithWikiLinks(
        text,
        entityMap,
        (entity, rect) => setHoveredEntity({ entity, rect }),
        () => setHoveredEntity(null),
        onSelectEntity
      )}

      {hoveredEntity && (
        <div
          style={{
            position: 'fixed',
            top: `${hoveredEntity.rect.bottom + 6}px`,
            left: `${Math.min(hoveredEntity.rect.left, window.innerWidth - 320)}px`,
            zIndex: 9999,
          }}
          onMouseEnter={() => {}}
          onMouseLeave={() => setHoveredEntity(null)}
        >
          <EntityHoverCard
            entity={hoveredEntity.entity}
            entityType={entityTypes.find((t) => t.id === hoveredEntity.entity.typeId)}
            onSelectEntity={onSelectEntity}
          />
        </div>
      )}
    </div>
  );
}
