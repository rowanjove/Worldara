import React, { useEffect, useState, useMemo } from 'react';
import type { Entity, Foreshadowing, ForeshadowingAuditResult, ForeshadowingReviewIssue, ForeshadowingStatus, Plotline, Scene, World } from '../../lib/types';
import { api } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { IconSearch, IconPlus, IconAlertTriangle, IconBook } from '../ui/Icons';

interface ForeshadowingTrackerProps {
  world: World;
  scenes: Scene[];
  entities: Entity[];
  plotlines?: Plotline[];
  onSelectEntity?: ((entityId: string) => void) | undefined;
  onNavigateToScene?: ((sceneId: string) => void) | undefined;
}

export function ForeshadowingTracker({
  world,
  scenes,
  entities,
  plotlines = [],
  onSelectEntity,
  onNavigateToScene,
}: ForeshadowingTrackerProps) {
  const [foreshadowings, setForeshadowings] = useState<Foreshadowing[]>([]);
  const [loading, setLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<ForeshadowingAuditResult | null>(null);
  const [auditing, setAuditing] = useState(false);

  // 筛选器
  const [statusFilter, setStatusFilter] = useState<'all' | ForeshadowingStatus>('all');
  const [plotlineFilter, setPlotlineFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // 弹窗状态
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Foreshadowing | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [setupSceneId, setSetupSceneId] = useState('');
  const [setupTick, setSetupTick] = useState('');
  const [payoffSceneId, setPayoffSceneId] = useState('');
  const [payoffTick, setPayoffTick] = useState('');
  const [relatedEntityIds, setRelatedEntityIds] = useState<string[]>([]);
  const [plotlineId, setPlotlineId] = useState('');
  const [status, setStatus] = useState<ForeshadowingStatus>('open');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 场景映射表
  const sceneMap = useMemo(() => {
    const map = new Map<string, Scene>();
    scenes.forEach((s) => map.set(s.id, s));
    return map;
  }, [scenes]);

  // 实体映射表
  const entityMap = useMemo(() => {
    const map = new Map<string, Entity>();
    entities.forEach((e) => map.set(e.id, e));
    return map;
  }, [entities]);

  // 剧情线映射表
  const plotlineMap = useMemo(() => {
    const map = new Map<string, Plotline>();
    plotlines.forEach((p) => map.set(p.id, p));
    return map;
  }, [plotlines]);

  // 加载伏笔列表
  const loadForeshadowings = async () => {
    setLoading(true);
    try {
      const list = await api.listForeshadowings(world.id);
      setForeshadowings(list);
    } catch (err: unknown) {
      console.error('加载伏笔列表失败', err);
    } finally {
      setLoading(false);
    }
  };

  // 伏笔体检审计
  const runAudit = async () => {
    setAuditing(true);
    try {
      const res = await api.auditForeshadowings(world.id);
      setAuditResult(res);
    } catch (err: unknown) {
      console.error('审计伏笔失败', err);
    } finally {
      setAuditing(false);
    }
  };

  useEffect(() => {
    loadForeshadowings();
    runAudit();
  }, [world.id]);

  // 打开创建弹窗
  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setSetupSceneId(scenes[0]?.id ?? '');
    setSetupTick(scenes[0]?.sceneTick ?? String(world.currentTick));
    setPayoffSceneId('');
    setPayoffTick('');
    setRelatedEntityIds([]);
    setPlotlineId('');
    setStatus('open');
    setErrorMsg('');
    setModalOpen(true);
  };

  // 打开编辑弹窗
  const openEditModal = (item: Foreshadowing) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setSetupSceneId(item.setupSceneId);
    setSetupTick(item.setupTick ?? '');
    setPayoffSceneId(item.payoffSceneId ?? '');
    setPayoffTick(item.payoffTick ?? '');
    setRelatedEntityIds([...item.relatedEntityIds]);
    setPlotlineId(item.plotlineId ?? '');
    setStatus(item.status);
    setErrorMsg('');
    setModalOpen(true);
  };

  // 保存伏笔
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('请输入伏笔名称');
      return;
    }
    if (!setupSceneId) {
      setErrorMsg('请选择铺垫场景');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      if (editingItem) {
        await api.updateForeshadowing(world.id, editingItem.id, String(world.revision), {
          title: title.trim(),
          description: description.trim(),
          setupSceneId,
          ...(setupTick.trim() ? { setupTick: setupTick.trim() } : {}),
          payoffSceneId: payoffSceneId || null,
          payoffTick: payoffTick.trim() || null,
          relatedEntityIds,
          plotlineId: plotlineId || null,
          status,
        });
      } else {
        await api.createForeshadowing(world.id, String(world.revision), {
          title: title.trim(),
          description: description.trim(),
          setupSceneId,
          ...(setupTick.trim() ? { setupTick: setupTick.trim() } : {}),
          ...(payoffSceneId ? { payoffSceneId } : {}),
          ...(payoffTick.trim() ? { payoffTick: payoffTick.trim() } : {}),
          relatedEntityIds,
          ...(plotlineId ? { plotlineId } : {}),
          status,
        });
      }
      setModalOpen(false);
      await loadForeshadowings();
      await runAudit();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : '保存伏笔失败');
    } finally {
      setSaving(false);
    }
  };

  // 快捷变更状态
  const handleQuickStatusChange = async (item: Foreshadowing, newStatus: ForeshadowingStatus, quickPayoffSceneId?: string) => {
    try {
      await api.updateForeshadowing(world.id, item.id, String(world.revision), {
        status: newStatus,
        ...(quickPayoffSceneId !== undefined ? { payoffSceneId: quickPayoffSceneId || null } : {}),
      });
      await loadForeshadowings();
      await runAudit();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '更新状态失败');
    }
  };

  // 删除伏笔
  const handleDelete = async (item: Foreshadowing) => {
    if (!confirm(`确定要删除伏笔「${item.title}」吗？`)) return;
    try {
      await api.deleteForeshadowing(world.id, item.id, String(world.revision));
      await loadForeshadowings();
      await runAudit();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '删除伏笔失败');
    }
  };

  // 过滤伏笔
  const filteredForeshadowings = useMemo(() => {
    return foreshadowings.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (plotlineFilter !== 'all' && (f.plotlineId ?? '') !== plotlineFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = f.title.toLowerCase().includes(q);
        const matchesDesc = (f.description ?? '').toLowerCase().includes(q);
        const matchesEntity = f.relatedEntityIds.some((id) =>
          entityMap.get(id)?.name.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesDesc && !matchesEntity) return false;
      }
      return true;
    });
  }, [foreshadowings, statusFilter, plotlineFilter, searchQuery, entityMap]);

  // 统计数据
  const stats = useMemo(() => {
    const total = foreshadowings.length;
    const open = foreshadowings.filter((f) => f.status === 'open').length;
    const resolved = foreshadowings.filter((f) => f.status === 'resolved').length;
    const abandoned = foreshadowings.filter((f) => f.status === 'abandoned').length;
    return { total, open, resolved, abandoned };
  }, [foreshadowings]);

  // 异常映射
  const issueMapByForeshadowingId = useMemo(() => {
    const map = new Map<string, ForeshadowingReviewIssue[]>();
    if (auditResult?.issues) {
      for (const issue of auditResult.issues) {
        let list = map.get(issue.foreshadowingId);
        if (!list) {
          list = [];
          map.set(issue.foreshadowingId, list);
        }
        list.push(issue);
      }
    }
    return map;
  }, [auditResult]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 顶部指标与控制面板 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>总伏笔条目</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '8px' }}>
            <span style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{stats.total}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>条线索</span>
          </div>
        </div>

        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--warning-border)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--warning)', display: 'inline-block' }} />
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--warning)' }}>待回收 (Open)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '8px' }}>
            <span style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--warning)' }}>{stats.open}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>悬念进行中</span>
          </div>
        </div>

        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--success-border)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--success)' }}>已闭环 (Resolved)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '8px' }}>
            <span style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>{stats.resolved}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>逻辑已回收</span>
          </div>
        </div>

        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>已弃用 (Abandoned)</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '8px' }}>
            <span style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)' }}>{stats.abandoned}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>死线标记</span>
          </div>
        </div>

        <div style={{
          background: 'var(--bg-surface)',
          border: (auditResult?.issues.length ?? 0) > 0 ? '1px solid var(--danger-border)' : '1px solid var(--success-border)',
          borderRadius: 'var(--radius-lg)',
          padding: '14px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: (auditResult?.issues.length ?? 0) > 0 ? 'var(--danger)' : 'var(--success)' }}>
              连续性健康度
            </span>
            <button
              onClick={runAudit}
              disabled={auditing}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: '11px',
                color: 'var(--accent)',
                cursor: auditing ? 'not-allowed' : 'pointer',
                padding: '0',
                fontWeight: 600,
              }}
            >
              {auditing ? '体检中...' : '重新体检'}
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '8px' }}>
            <span style={{
              fontSize: '24px',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              color: (auditResult?.issues.length ?? 0) > 0 ? 'var(--danger)' : 'var(--success)',
            }}>
              {auditResult?.issues.length ?? 0}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
              {(auditResult?.issues.length ?? 0) > 0 ? '项伏笔缺陷' : '全部闭环通过'}
            </span>
          </div>
        </div>
      </div>

      {/* 审计警报条 */}
      {auditResult && auditResult.issues.length > 0 && (
        <div style={{
          padding: '14px 18px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--danger-subtle)',
          border: '1px solid var(--danger-border)',
          color: 'var(--text-primary)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--danger)', fontSize: '13px' }}>
            <IconAlertTriangle size={15} style={{ flexShrink: 0 }} />
            <span>连续性检查提示（发现 {auditResult.issues.length} 处潜在冲突）：</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '8px', marginTop: '10px' }}>
            {auditResult.issues.map((issue, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--danger-border)',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                }}
              >
                <Badge variant="danger" size="sm">
                  {issue.code}
                </Badge>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {foreshadowings.find((f) => f.id === issue.foreshadowingId)?.title ?? issue.foreshadowingId}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--danger)', marginTop: '2px' }}>{issue.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 筛选与操作工具条 */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        background: 'var(--bg-surface)',
        padding: '10px 14px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', flex: '1 1 auto', minWidth: '260px' }}>
          {/* 状态筛选 Tabs */}
          <div style={{ display: 'inline-flex', background: 'var(--bg-app)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '2px', gap: '2px' }}>
            {(['all', 'open', 'resolved', 'abandoned'] as const).map((st) => {
              const count = st === 'all' ? stats.total : stats[st];
              const label = st === 'all' ? '全部' : st === 'open' ? '待回收' : st === 'resolved' ? '已回收' : '已弃用';
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  style={{
                    padding: '3px 10px',
                    fontSize: '11.5px',
                    fontWeight: active ? 600 : 500,
                    borderRadius: 'var(--radius-sm)',
                    border: active ? '1px solid var(--border-default)' : '1px solid transparent',
                    background: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-tertiary)',
                    cursor: 'pointer',
                    boxShadow: active ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {label} ({count})
                </button>
              );
            })}
          </div>

          {/* 剧情线筛选 */}
          {plotlines.length > 0 && (
            <select
              value={plotlineFilter}
              onChange={(e) => setPlotlineFilter(e.target.value)}
              style={{
                height: '32px',
                fontSize: '12px',
                padding: '0 8px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-app)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                width: 'auto',
              }}
            >
              <option value="all">所有剧情线</option>
              {plotlines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}

          {/* 搜索框 (彻底杜绝浮空 Q 图标) */}
          <div style={{ position: 'relative', width: '260px', flexShrink: 0 }}>
            <span style={{
              position: 'absolute',
              left: '9px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-tertiary)',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
            }}>
              <IconSearch size={14} />
            </span>
            <input
              type="text"
              placeholder="搜索伏笔名称、描述或关联角色..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                paddingLeft: '28px',
                paddingRight: '10px',
                height: '30px',
                fontSize: '12px',
                background: 'var(--bg-app)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        <Button onClick={openCreateModal} variant="gold" size="sm" icon={<IconPlus size={13} />}>
          新增伏笔
        </Button>
      </div>

      {/* 伏笔卡片展示区 */}
      {loading ? (
        <div style={{ padding: '48px 0', textAlign: 'center', fontSize: '12px', color: 'var(--text-tertiary)' }}>
          正在加载伏笔列表...
        </div>
      ) : filteredForeshadowings.length === 0 ? (
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px dashed var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: '48px 24px',
          textAlign: 'center',
        }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            background: 'var(--bg-app)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px',
            color: 'var(--accent)',
          }}>
            <IconBook size={20} />
          </div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>暂无伏笔记录</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', maxWidth: '400px', margin: '6px auto 16px' }}>
            可在此记录场景中埋设的线索与铺垫，并在后续章节标记回收，保障剧情闭环。
          </p>
          <Button variant="secondary" size="sm" onClick={openCreateModal}>
            添加伏笔
          </Button>
        </div>
      ) : (

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredForeshadowings.map((item) => {
            const setupScene = sceneMap.get(item.setupSceneId);
            const payoffScene = item.payoffSceneId ? sceneMap.get(item.payoffSceneId) : undefined;
            const itemIssues = issueMapByForeshadowingId.get(item.id) ?? [];
            const plotline = item.plotlineId ? plotlineMap.get(item.plotlineId) : undefined;

            return (
              <div
                key={item.id}
                style={{
                  background: 'var(--bg-surface)',
                  border: itemIssues.length > 0
                    ? '1px solid var(--danger-border)'
                    : item.status === 'resolved'
                    ? '1px solid var(--success-border)'
                    : '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                  opacity: item.status === 'abandoned' ? 0.75 : 1,
                  transition: 'all 0.12s ease',
                }}
              >
                <div>
                  {/* 顶部标签行 */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.status === 'open' && (
                        <Badge variant="pending" size="sm">
                          待回收
                        </Badge>
                      )}
                      {item.status === 'resolved' && (
                        <Badge variant="success" size="sm">
                          已闭环
                        </Badge>
                      )}
                      {item.status === 'abandoned' && (
                        <Badge variant="neutral" size="sm">
                          已弃用
                        </Badge>
                      )}
                      {plotline && (
                        <Badge variant="neutral" size="sm">
                          {plotline.title}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-xs">
                      <button
                        onClick={() => openEditModal(item)}
                        className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] p-1 rounded"
                        title="编辑伏笔"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="text-rose-400 hover:text-rose-300 p-1 rounded"
                        title="删除伏笔"
                      >
                        删除
                      </button>
                    </div>
                  </div>

                  {/* 标题与描述 */}
                  <h4 className="font-semibold text-sm text-[var(--text-primary)] mt-2 line-clamp-1">{item.title}</h4>
                  {item.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  )}

                  {/* 缺陷提示 */}
                  {itemIssues.length > 0 && (
                    <div className="mt-2.5 p-2 rounded bg-rose-900/20 border border-rose-800/40 text-[11px] text-rose-300 space-y-1">
                      {itemIssues.map((iss, i) => (
                        <div key={i} className="flex items-start gap-1">
                          <span className="font-mono font-bold text-rose-400">[{iss.code}]</span>
                          <span>{iss.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 铺垫与回收节点对比 */}
                  <div className="mt-3.5 space-y-2 text-xs border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[var(--text-tertiary)] shrink-0">铺垫场景:</span>
                      <div className="text-right truncate">
                        {setupScene ? (
                          <button
                            onClick={() => onNavigateToScene?.(setupScene.id)}
                            className="text-[var(--accent-primary)] hover:underline font-medium truncate inline-block max-w-[160px]"
                            title={setupScene.title}
                          >
                            {setupScene.title || '未命名场景'}
                          </button>
                        ) : (
                          <span className="text-[var(--text-tertiary)]">未知场景</span>
                        )}
                        {item.setupTick !== undefined && (
                          <span className="text-[var(--text-tertiary)] ml-1 font-mono text-[11px]">
                            (Tick {item.setupTick})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[var(--text-tertiary)] shrink-0">回收场景:</span>
                      <div className="text-right truncate">
                        {payoffScene ? (
                          <button
                            onClick={() => onNavigateToScene?.(payoffScene.id)}
                            className="text-emerald-400 hover:underline font-medium truncate inline-block max-w-[160px]"
                            title={payoffScene.title}
                          >
                            {payoffScene.title || '未命名场景'}
                          </button>
                        ) : item.status === 'resolved' ? (
                          <span className="text-emerald-400/80">已在正文中收束</span>
                        ) : (
                          <span className="text-amber-400/80 italic">尚未回收...</span>
                        )}
                        {item.payoffTick !== undefined && (
                          <span className="text-[var(--text-tertiary)] ml-1 font-mono text-[11px]">
                            (Tick {item.payoffTick})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 关联人物与关键实体 */}
                  {item.relatedEntityIds.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                      <span className="text-[11px] text-[var(--text-tertiary)]">涉事方:</span>
                      {item.relatedEntityIds.map((eid) => {
                        const ent = entityMap.get(eid);
                        return (
                          <button
                            key={eid}
                            onClick={() => onSelectEntity?.(eid)}
                            className="px-1.5 py-0.5 rounded text-[11px] bg-[var(--surface-secondary)] hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors"
                          >
                            {ent?.name ?? eid.slice(0, 6)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 底部快捷流转按钮 */}
                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                  {item.status === 'open' ? (
                    <>
                      <button
                        onClick={() => handleQuickStatusChange(item, 'resolved')}
                        className="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-colors font-medium flex-1 text-center"
                      >
                        标记已闭环
                      </button>
                      <button
                        onClick={() => handleQuickStatusChange(item, 'abandoned')}
                        className="px-2 py-1 rounded hover:bg-[var(--surface-secondary)] text-[var(--text-tertiary)] hover:text-neutral-300 transition-colors"
                      >
                        弃用
                      </button>
                    </>
                  ) : item.status === 'resolved' ? (
                    <button
                      onClick={() => handleQuickStatusChange(item, 'open')}
                      className="px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-colors font-medium w-full text-center"
                    >
                      ↺ 重新开启伏笔
                    </button>
                  ) : (
                    <button
                      onClick={() => handleQuickStatusChange(item, 'open')}
                      className="px-2.5 py-1 rounded bg-[var(--surface-secondary)] hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] w-full text-center"
                    >
                      恢复为进行中
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 创建 / 编辑伏笔弹窗 */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? '编辑伏笔线索' : '埋下新伏笔'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              伏笔标题 <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="例如：书房密柜中的染血家徽、神秘占卜师的三个预言..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              伏笔说明与暗示意图
            </label>
            <textarea
              rows={3}
              placeholder="详细描述此处的伏笔如何暗示后文的高潮、关键反转或命运走向..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] resize-y"
            />
          </div>

          {/* 铺垫场景与铺垫时间 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                铺垫场景 <span className="text-rose-400">*</span>
              </label>
              <select
                value={setupSceneId}
                onChange={(e) => {
                  setSetupSceneId(e.target.value);
                  const s = sceneMap.get(e.target.value);
                  if (s?.sceneTick !== undefined) setSetupTick(s.sceneTick);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="" disabled>
                  请选择铺垫场景
                </option>
                {scenes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title || '未命名场景'} (Tick: {s.sceneTick ?? '未设'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                铺垫时间刻 (Tick)
              </label>
              <input
                type="text"
                placeholder="例如：100"
                value={setupTick}
                onChange={(e) => setSetupTick(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono"
              />
            </div>
          </div>

          {/* 回收场景与回收时间 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                回收场景 (可选)
              </label>
              <select
                value={payoffSceneId}
                onChange={(e) => {
                  setPayoffSceneId(e.target.value);
                  const s = sceneMap.get(e.target.value);
                  if (s?.sceneTick !== undefined) setPayoffTick(s.sceneTick);
                  if (e.target.value && status === 'open') {
                    setStatus('resolved');
                  }
                }}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="">暂不指定（等待后文回收）</option>
                {scenes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title || '未命名场景'} (Tick: {s.sceneTick ?? '未设'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                回收时间刻 (Tick)
              </label>
              <input
                type="text"
                placeholder="例如：500"
                value={payoffTick}
                onChange={(e) => setPayoffTick(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono"
              />
            </div>
          </div>

          {/* 关联剧情线与初始状态 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                所属剧情线 (可选)
              </label>
              <select
                value={plotlineId}
                onChange={(e) => setPlotlineId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="">不归入特定剧情线</option>
                {plotlines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                当前状态
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ForeshadowingStatus)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="open">待回收 (Open)</option>
                <option value="resolved">已闭环 (Resolved)</option>
                <option value="abandoned">已弃用 (Abandoned)</option>
              </select>
            </div>
          </div>

          {/* 涉事角色与实体选择 */}
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              关联角色与关键实体
            </label>
            <div className="max-h-36 overflow-y-auto border border-[var(--border-subtle)] rounded-lg p-2 bg-[var(--surface-secondary)] flex flex-wrap gap-1.5">
              {entities.map((e) => {
                const isChecked = relatedEntityIds.includes(e.id);
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      if (isChecked) {
                        setRelatedEntityIds(relatedEntityIds.filter((id) => id !== e.id));
                      } else {
                        setRelatedEntityIds([...relatedEntityIds, e.id]);
                      }
                    }}
                    className={`px-2 py-1 rounded text-xs transition-colors border ${
                      isChecked
                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                        : 'bg-[var(--surface-primary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--text-secondary)]'
                    }`}
                  >
                    {e.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" size="sm" type="button" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button size="sm" type="submit" disabled={saving}>
              {saving ? '保存中...' : editingItem ? '更新伏笔' : '保存伏笔'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
