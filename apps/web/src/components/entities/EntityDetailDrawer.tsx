import React, { useEffect, useState } from 'react';
import type { Entity, EntityType, Relation, RelationType, WorldEvent, CanonStatus, World } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { AiAssistantModal } from '../common/AiAssistantModal';
import {
  IconX,
  IconCheck,
  IconFileText,
  IconNetwork,
  IconClock,
  IconQuill,
  IconBook,
} from '../ui/Icons';
import { buildEntityPrompt } from '../../lib/promptCompiler';
import { extractEntityFieldsFromJson } from '../../lib/jsonExtractor';
import { formatEntityTypeLabel } from '../../lib/entityTypes';

interface EntityDetailDrawerProps {
  world?: World | undefined;
  entity: Entity | null;
  onClose: () => void;
  entityType?: EntityType | undefined;
  allEntities: Entity[];
  relations: Relation[];
  relationTypes: RelationType[];
  events: WorldEvent[];
  onChangeCanonStatus: (entityId: string, status: CanonStatus) => Promise<void>;
  onSaveDocument?: ((entityId: string, doc: Record<string, unknown>) => Promise<void>) | undefined;
  onSaveEntity?: ((entityId: string, patch: { name?: string; subtitle?: string; tags?: string[]; document?: Record<string, unknown> }) => Promise<void>) | undefined;
  onDeleteEntity?: ((entityId: string) => Promise<void>) | undefined;
  onRefresh?: (() => Promise<void>) | undefined;
  disabled?: boolean | undefined;
}

const allowedTransitions: Record<CanonStatus, CanonStatus[]> = {
  draft: ['pending', 'archived'],
  pending: ['canon', 'draft', 'archived'],
  canon: ['retconned', 'archived'],
  retconned: ['archived'],
  archived: ['draft'],
};

export function EntityDetailDrawer({
  world,
  entity,
  onClose,
  entityType,
  allEntities,
  relations,
  relationTypes,
  events,
  onChangeCanonStatus,
  onSaveDocument,
  onSaveEntity,
  onDeleteEntity,
  onRefresh,
  disabled,
}: EntityDetailDrawerProps) {
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [backlinks, setBacklinks] = useState<Array<{ entityId: string; name: string }>>([]);
  const [unlinked, setUnlinked] = useState<Array<{ name: string; entityId: string }>>([]);
  const [linking, setLinking] = useState<string | null>(null);

  // 编辑模式状态
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editDocumentJson, setEditDocumentJson] = useState('{}');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (entity) {
      setEditName(entity.name);
      setEditSubtitle(entity.subtitle || '');
      setEditTags((entity.tags || []).join(', '));
      setEditDocumentJson(JSON.stringify(entity.document || {}, null, 2));
      setIsEditing(false);
      setErrorMsg(null);
    }
  }, [entity]);

  useEffect(() => {
    if (!world || !entity) {
      setBacklinks([]);
      setUnlinked([]);
      return;
    }
    void Promise.all([
      api.listBacklinks(world.id, entity.id).catch(() => []),
      api.listUnlinkedMentions(world.id, entity.id).catch(() => []),
    ]).then(([nextBacklinks, nextUnlinked]) => {
      setBacklinks(nextBacklinks);
      setUnlinked(nextUnlinked);
    });
  }, [world, entity]);

  if (!entity) return null;

  // 筛选与该实体相关的关系
  const relatedAsSource = relations.filter((r) => r.sourceEntityId === entity.id);
  const relatedAsTarget = relations.filter((r) => r.targetEntityId === entity.id);

  // 筛选该实体参与的事件
  const relatedEvents = events.filter(
    (ev) => ev.participantIds?.includes(entity.id)
  );

  async function handleStatusChange(status: CanonStatus) {
    if (!entity || status === entity.canonStatus) return;
    setUpdatingStatus(true);
    try {
      await onChangeCanonStatus(entity.id, status);
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleLinkMention(targetEntityId: string) {
    if (!world || !entity) return;
    setLinking(targetEntityId);
    try {
      await api.linkMention(world.id, targetEntityId, String(world.revision), entity.name);
      const [nextBacklinks, nextUnlinked] = await Promise.all([
        api.listBacklinks(world.id, entity.id).catch(() => []),
        api.listUnlinkedMentions(world.id, entity.id).catch(() => []),
      ]);
      setBacklinks(nextBacklinks);
      setUnlinked(nextUnlinked);
      if (onRefresh) await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : '建立链接失败');
    } finally {
      setLinking(null);
    }
  }

  async function handleSaveEntity() {
    if (!entity || !world) return;
    setErrorMsg(null);
    let parsedDoc: Record<string, unknown> = {};
    if (editDocumentJson.trim()) {
      try {
        parsedDoc = JSON.parse(editDocumentJson);
        if (typeof parsedDoc !== 'object' || parsedDoc === null || Array.isArray(parsedDoc)) {
          setErrorMsg('自定义属性必须是有效的 JSON 键值对象');
          return;
        }
      } catch (err) {
        setErrorMsg(`属性 JSON 格式错误: ${err instanceof Error ? err.message : String(err)}`);
        return;
      }
    }
    const tagsArray = editTags.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
    setSaving(true);
    try {
      const patch = {
        name: editName.trim(),
        subtitle: editSubtitle.trim(),
        tags: tagsArray,
        document: parsedDoc,
      };
      if (onSaveEntity) {
        await onSaveEntity(entity.id, patch);
      } else {
        await api.updateEntity(world.id, entity.id, world.revision, patch);
      }
      setIsEditing(false);
      await onRefresh?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '保存实体失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* 抽屉头部 */}
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <Badge variant={entity.canonStatus}>{entity.canonStatus}</Badge>
              <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                {entityType ? formatEntityTypeLabel(entityType) : '未知类型'} · Rev {entity.revision}
              </span>
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {entity.name}
            </h2>
            {entity.subtitle && (
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{entity.subtitle}</p>
            )}
            {entity.tags && entity.tags.length > 0 && (
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '6px' }}>
                {entity.tags.map((t) => (
                  <span
                    key={t}
                    style={{
                      fontSize: '11px',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            style={{ padding: '6px', color: 'var(--text-secondary)' }}
            aria-label="关闭"
          >
            <IconX size={16} />
          </button>
        </div>

        {/* 抽屉内容区 */}
        <div className="drawer-body">
          {errorMsg && (
            <div
              style={{
                color: 'var(--color-danger, #ef4444)',
                fontSize: '12px',
                padding: '10px 14px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span>{errorMsg}</span>
              {entity.canonStatus === 'canon' && (
                <Button
                  size="sm"
                  variant="secondary"
                  style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                  onClick={async () => {
                    await handleStatusChange('retconned');
                    setErrorMsg(null);
                    setIsEditing(true);
                  }}
                >
                  转为 retconned 并编辑
                </Button>
              )}
            </div>
          )}

          {isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  实体名称 <span style={{ color: 'var(--canon-gold)' }}>*</span>
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="输入实体名称"
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  称号 / 副标题
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  placeholder="例如：北境守护者、至高法师"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  标签（英文或中文逗号分隔）
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="例如：主要角色, 魔法师, 帝国贵族"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    结构化属性定义 (JSON)
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: '11px', padding: '1px 6px' }}
                    onClick={() => {
                      try {
                        setEditDocumentJson(JSON.stringify(JSON.parse(editDocumentJson), null, 2));
                        setErrorMsg(null);
                      } catch (e) {
                        setErrorMsg(`JSON 格式化失败: ${e instanceof Error ? e.message : String(e)}`);
                      }
                    }}
                  >
                    格式化
                  </button>
                </div>
                <textarea
                  className="form-textarea"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', minHeight: '160px' }}
                  value={editDocumentJson}
                  onChange={(e) => setEditDocumentJson(e.target.value)}
                  placeholder="{}"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Canon 状态治理栏 */}
              <div style={{ background: 'var(--bg-surface-elevated)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-tertiary)', letterSpacing: '0.05em', marginBottom: '8px' }}>
                  正典状态生命周期
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(['draft', 'pending', 'canon', 'retconned', 'archived'] as CanonStatus[]).map((st) => {
                    const isCurrent = entity.canonStatus === st;
                    const isTransitionAllowed = allowedTransitions[entity.canonStatus]?.includes(st);
                    const isBtnDisabled = disabled || updatingStatus || (!isCurrent && !isTransitionAllowed);
                    return (
                      <button
                        key={st}
                        disabled={isBtnDisabled}
                        className={`btn btn-sm ${isCurrent ? 'btn-gold' : 'btn-secondary'}`}
                        style={{
                          textTransform: 'uppercase',
                          fontSize: '11px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          opacity: !isCurrent && !isTransitionAllowed ? 0.4 : 1,
                          cursor: !isCurrent && !isTransitionAllowed ? 'not-allowed' : undefined,
                        }}
                        title={!isCurrent && !isTransitionAllowed ? `无法从 ${entity.canonStatus} 直接转换为 ${st}` : undefined}
                        onClick={() => handleStatusChange(st)}
                      >
                        {isCurrent && <IconCheck size={12} style={{ marginRight: '4px' }} />}
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 属性列表 Document */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                <IconFileText size={14} />
                <span>结构化属性定义 (Structured Document)</span>
              </div>
              {world && onSaveDocument && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={<IconQuill size={12} style={{ color: 'var(--canon-gold)' }} />}
                  onClick={() => setAiModalOpen(true)}
                  style={{ fontSize: '11px', padding: '2px 8px' }}
                >
                  补全设定
                </Button>
              )}
            </div>
            {Object.keys(entity.document || {}).length > 0 ? (
              <div style={{ background: 'var(--bg-app)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '10px 14px' }}>
                {Object.entries(entity.document).map(([k, val]) => (
                  <div key={k} className="meta-row">
                    <span className="meta-key">{k}</span>
                    <span className="meta-value">
                      {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', padding: '8px 0' }}>
                暂未设置附加自定义字段值
              </div>
            )}
          </div>

          {(entity.documentText || unlinked.length > 0 || backlinks.length > 0) && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>文稿链接</div>
              {entity.documentText ? (
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', marginBottom: '8px' }}>{entity.documentText}</p>
              ) : null}
              {unlinked.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>检测到 {unlinked.length} 个未建立引用的实体</span>
                  {unlinked.map((item) => (
                    <div key={item.entityId} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px' }}>{item.name}</span>
                      <Button
                        size="sm"
                        variant="gold"
                        disabled={disabled || linking !== null}
                        loading={linking === item.name}
                        onClick={async () => {
                          if (!world) return;
                          setLinking(item.name);
                          try {
                            await api.linkMention(world.id, entity.id, world.revision, item.name);
                            await onRefresh?.();
                          } finally {
                            setLinking(null);
                          }
                        }}
                      >
                        转为 [[链接]]
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              {backlinks.length > 0 && (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  反向链接：{backlinks.map((item) => item.name).join('、')}
                </div>
              )}
            </div>
          )}

          {/* 关联关系网络 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <IconNetwork size={14} />
              <span>拓扑关系网络 ({relatedAsSource.length + relatedAsTarget.length})</span>
            </div>
            {relatedAsSource.length === 0 && relatedAsTarget.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                暂无连接关系，可在「关系图谱」中添加连接。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {relatedAsSource.map((r) => {
                  const targetEnt = allEntities.find((e) => e.id === r.targetEntityId);
                  const rType = relationTypes.find((t) => t.id === r.relationTypeId);
                  return (
                    <div
                      key={r.id}
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-app)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '12px',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <span style={{ color: 'var(--canon-gold)', fontWeight: 600 }}>
                          [{rType?.forwardLabel || '关联'}]
                        </span>{' '}
                        <span>→ {targetEnt?.name || r.targetEntityId}</span>
                        {r.description && (
                          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                            {r.description}
                          </div>
                        )}
                      </div>
                      <Badge variant={r.canonStatus} size="sm">{r.canonStatus}</Badge>
                    </div>
                  );
                })}

                {relatedAsTarget.map((r) => {
                  const srcEnt = allEntities.find((e) => e.id === r.sourceEntityId);
                  const rType = relationTypes.find((t) => t.id === r.relationTypeId);
                  return (
                    <div
                      key={r.id}
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-app)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '12px',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <span>{srcEnt?.name || r.sourceEntityId}</span>{' '}
                        <span style={{ color: 'var(--text-tertiary)' }}>
                          [{rType?.inverseLabel || rType?.forwardLabel || '被关联'}]
                        </span>{' '}
                        <span>→ 本实体</span>
                      </div>
                      <Badge variant={r.canonStatus} size="sm">{r.canonStatus}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 参与的历史事件 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <IconClock size={14} />
              <span>时序编年记录 ({relatedEvents.length})</span>
            </div>
            {relatedEvents.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                该实体尚未参与已记录的编年史事件。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {relatedEvents.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      padding: '8px 12px',
                      background: 'var(--bg-app)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '12px',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>{ev.name}</strong>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--canon-gold)' }}>
                        Tick {ev.startTick}
                      </span>
                    </div>
                    {ev.description && (
                      <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {ev.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 维基双向反向链接与正文提及 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                <IconNetwork size={14} style={{ color: 'var(--canon-gold)' }} />
                <span>双向反向链接与提及 ({backlinks.length + unlinked.length})</span>
              </div>
            </div>

            {backlinks.length === 0 && unlinked.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                暂无其他设定文档反向引用该实体。在其他设定或手稿中输入 [[{entity.name}]] 即可自动建立双向链接。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* 已建立维基链接的实体 */}
                {backlinks.length > 0 && (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                      已引用正典链接 ({backlinks.length})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {backlinks.map((b) => (
                        <div
                          key={b.entityId}
                          style={{
                            padding: '4px 8px',
                            background: 'var(--bg-app)',
                            borderRadius: 'var(--radius-sm, 6px)',
                            fontSize: '12px',
                            border: '1px solid var(--border-subtle)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <IconBook size={12} style={{ color: 'var(--canon-gold)' }} />
                          <span style={{ fontWeight: 500 }}>{b.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 未显式加链接的提及 */}
                {unlinked.length > 0 && (
                  <div style={{ marginTop: '4px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                      发现文本提及（可一键转换为正典链接）
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {unlinked.map((u) => (
                        <div
                          key={u.entityId}
                          style={{
                            padding: '6px 10px',
                            background: 'var(--bg-app)',
                            borderRadius: 'var(--radius-sm, 6px)',
                            fontSize: '12px',
                            border: '1px dashed var(--border-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>在文档中提及：</span>
                            <strong>{u.name}</strong>
                          </div>
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={linking === u.entityId}
                            disabled={linking !== null || disabled}
                            onClick={() => handleLinkMention(u.entityId)}
                            style={{ fontSize: '11px', height: '22px', padding: '0 8px' }}
                          >
                            转为 [[{entity.name}]]
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 元信息 */}
          <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-subtle)', fontSize: '11px', color: 'var(--text-tertiary)' }}>
            <div>ID: <span style={{ fontFamily: 'var(--font-mono)' }}>{entity.id}</span></div>
            {entity.createdAt && <div>创建时间: {new Date(entity.createdAt).toLocaleString()}</div>}
          </div>
          </>
          )}
        </div>

        {/* 抽屉底部 */}
        <div className="drawer-footer">
          {isEditing ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  setErrorMsg(null);
                  if (entity) {
                    setEditName(entity.name);
                    setEditSubtitle(entity.subtitle || '');
                    setEditTags((entity.tags || []).join(', '));
                    setEditDocumentJson(JSON.stringify(entity.document || {}, null, 2));
                  }
                }}
                disabled={saving}
              >
                取消
              </Button>
              <Button
                variant="gold"
                size="sm"
                onClick={handleSaveEntity}
                loading={saving}
                disabled={saving || !editName.trim()}
              >
                保存修改
              </Button>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<IconQuill size={12} />}
                  onClick={() => {
                    if (entity.canonStatus === 'canon') {
                      setErrorMsg('当前实体为 Canon 正典状态。根据正典治理规则，正典设定不可直接篡改，请先将正典状态切换为 retconned（修订）或 draft（草案）后再编辑。');
                      return;
                    }
                    setErrorMsg(null);
                    setIsEditing(true);
                  }}
                  disabled={disabled}
                >
                  编辑实体
                </Button>
                {onDeleteEntity && (
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ color: 'var(--color-danger, #ef4444)' }}
                    onClick={async () => {
                      if (entity.canonStatus === 'canon') {
                        setErrorMsg('正典状态下的实体不可直接删除，请先转为草稿（draft）或归档（archived）');
                        return;
                      }
                      if (!confirm(`确定要彻底删除实体「${entity.name}」吗？此操作无法撤销。`)) return;
                      try {
                        await onDeleteEntity(entity.id);
                        onClose();
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : '删除实体失败');
                      }
                    }}
                    disabled={disabled}
                  >
                    删除实体
                  </Button>
                )}
              </div>
              <Button variant="secondary" size="sm" onClick={onClose}>
                完成
              </Button>
            </div>
          )}
        </div>
      </div>

      {world && entity && onSaveDocument && (
        <AiAssistantModal
          isOpen={aiModalOpen}
          onClose={() => setAiModalOpen(false)}
          title={`补全实体设定 · ${entity.name}`}
          description="会参考现有称号、属性与类型规范，生成一份可编辑的背景与属性草案。"
          promptCompiler={(instr) =>
            buildEntityPrompt({
              world,
              entityType,
              existingEntity: entity,
              userPrompt: instr,
            })
          }
          onApplyResult={async (rawText) => {
            const extracted = extractEntityFieldsFromJson(rawText);
            const merged = { ...entity.document, ...extracted.document };
            await onSaveDocument(entity.id, merged);
          }}
        />
      )}
    </div>
  );
}
