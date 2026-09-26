'use client';

import React, { useMemo, useState } from 'react';
import type { TimelineBranch, TimelineBranchStatus, World } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { IconNetwork, IconPlus } from '../ui/Icons';

interface TimelineBranchManagerProps {
  world: World;
  branches: TimelineBranch[];
  activeBranchId?: string | undefined;
  onSelectBranch?: ((branchId: string) => void) | undefined;
  onCreateBranch: (data: {
    name: string;
    status?: TimelineBranchStatus;
    parentBranchId?: string;
    forkTick?: string;
  }) => Promise<void>;
  disabled?: boolean | undefined;
}

export function TimelineBranchManager({
  world,
  branches,
  activeBranchId,
  onSelectBranch,
  onCreateBranch,
  disabled,
}: TimelineBranchManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [status, setStatus] = useState<TimelineBranchStatus>('alternate');
  const [parentBranchId, setParentBranchId] = useState<string>('');
  const [forkTick, setForkTick] = useState<string>(String(world.currentTick));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 映射表
  const branchMap = useMemo(() => {
    const map = new Map<string, TimelineBranch>();
    branches.forEach((b) => map.set(b.id, b));
    return map;
  }, [branches]);

  // 统计各状态分支数
  const stats = useMemo(() => {
    const total = branches.length;
    const mainCount = branches.filter((b) => b.status === 'main').length;
    const alternateCount = branches.filter((b) => b.status === 'alternate').length;
    const sandboxCount = branches.filter((b) => b.status === 'sandbox').length;
    const archivedCount = branches.filter((b) => b.status === 'archived').length;
    return { total, mainCount, alternateCount, sandboxCount, archivedCount };
  }, [branches]);

  // 构建分支层级树
  const { rootBranches, childrenMap } = useMemo(() => {
    const roots: TimelineBranch[] = [];
    const children = new Map<string, TimelineBranch[]>();

    branches.forEach((b) => {
      if (!b.parentBranchId || !branchMap.has(b.parentBranchId)) {
        roots.push(b);
      } else {
        const list = children.get(b.parentBranchId) ?? [];
        list.push(b);
        children.set(b.parentBranchId, list);
      }
    });

    return { rootBranches: roots, childrenMap: children };
  }, [branches, branchMap]);

  const openCreateModal = (parent?: TimelineBranch) => {
    setName('');
    setStatus(parent ? 'alternate' : 'sandbox');
    setParentBranchId(parent?.id ?? branches[0]?.id ?? '');
    setForkTick(parent?.forkTick ?? String(world.currentTick));
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('请输入分支名称');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      await onCreateBranch({
        name: name.trim(),
        status,
        ...(parentBranchId ? { parentBranchId } : {}),
        ...(forkTick.trim() ? { forkTick: forkTick.trim() } : {}),
      });
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : '创建分支失败');
    } finally {
      setSaving(false);
    }
  };

  // 递归渲染分支节点
  const renderBranchNode = (branch: TimelineBranch, level = 0) => {
    const children = childrenMap.get(branch.id) ?? [];
    const isActive = activeBranchId ? activeBranchId === branch.id : branch.status === 'main';
    const parent = branch.parentBranchId ? branchMap.get(branch.parentBranchId) : undefined;

    return (
      <div key={branch.id} className="space-y-3">
        <div
          className={`p-4 rounded-xl border transition-all ${
            isActive
              ? 'bg-[var(--surface-secondary)] border-[var(--accent-primary)] shadow-sm ring-1 ring-[var(--accent-primary)]/40'
              : 'bg-[var(--surface-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
          }`}
          style={{ marginLeft: `${level * 28}px` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {level > 0 && (
                <span className="text-[var(--text-tertiary)] font-mono text-sm shrink-0" title="从父分支衍生">
                  ↳
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-sm text-[var(--text-primary)] truncate">{branch.name}</h4>
                  {branch.status === 'main' ? (
                    <Badge variant="canon" size="sm">
                      正典主线
                    </Badge>
                  ) : branch.status === 'alternate' ? (
                    <Badge variant="accent" size="sm">
                      平行世界
                    </Badge>
                  ) : branch.status === 'sandbox' ? (
                    <Badge variant="draft" size="sm">
                      推演沙盒
                    </Badge>
                  ) : (
                    <Badge variant="archived" size="sm">
                      已归档
                    </Badge>
                  )}
                  {isActive && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-medium border border-[var(--accent-primary)]/30">
                      当前活动
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-tertiary)] mt-1">
                  {parent ? (
                    <span>
                      分叉源自: <strong className="text-[var(--text-secondary)]">{parent.name}</strong>
                    </span>
                  ) : (
                    <span>原生创世主轴</span>
                  )}
                  {branch.forkTick !== undefined && branch.forkTick !== null && (
                    <span>
                      分水岭刻度: <span className="font-mono text-amber-400">Tick {branch.forkTick}</span>
                    </span>
                  )}
                  {branch.createdAt && (
                    <span>创建于 {new Date(branch.createdAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isActive && onSelectBranch && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onSelectBranch(branch.id)}
                  disabled={disabled}
                >
                  设为当前活动
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => openCreateModal(branch)}
                disabled={disabled}
                title="以此分支为基础派生 What-If 平行分支"
                className="text-xs"
              >
                + 从此处分叉
              </Button>
            </div>
          </div>
        </div>

        {/* 递归渲染子分支 */}
        {children.length > 0 && (
          <div className="space-y-3 relative before:absolute before:left-4 before:top-0 before:bottom-3 before:w-px before:bg-[var(--border-subtle)]">
            {children.map((child) => renderBranchNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 顶部统计与说明 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-4 rounded-xl">
          <span className="text-xs text-[var(--text-tertiary)] font-medium">分支时间线总数</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-[var(--text-primary)]">{stats.total}</span>
            <span className="text-xs text-[var(--text-tertiary)]">条因果流</span>
          </div>
        </div>

        <div className="bg-[var(--surface-primary)] border border-emerald-500/20 bg-emerald-500/5 p-4 rounded-xl">
          <span className="text-xs text-emerald-400 font-medium">正典主线 (Main)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">{stats.mainCount}</span>
            <span className="text-xs text-emerald-400/70">正史基线</span>
          </div>
        </div>

        <div className="bg-[var(--surface-primary)] border border-indigo-500/20 bg-indigo-500/5 p-4 rounded-xl">
          <span className="text-xs text-indigo-400 font-medium">平行世界 (What-If)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-indigo-400">{stats.alternateCount}</span>
            <span className="text-xs text-indigo-400/70">假想走向</span>
          </div>
        </div>

        <div className="bg-[var(--surface-primary)] border border-amber-500/20 bg-amber-500/5 p-4 rounded-xl">
          <span className="text-xs text-amber-400 font-medium">推演沙盒 (Sandbox)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-amber-400">{stats.sandboxCount}</span>
            <span className="text-xs text-amber-400/70">自由推演</span>
          </div>
        </div>
      </div>

      {/* 控制栏 */}
      <div className="flex items-center justify-between gap-3 bg-[var(--surface-primary)] p-3 rounded-xl border border-[var(--border-subtle)]">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">时间线分支与平行推演</h3>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            管理世界设定的不同历史分支，推演平行事件与可能性演进。
          </p>
        </div>

        <Button onClick={() => openCreateModal()} size="sm" disabled={disabled} className="flex items-center gap-1.5">
          <IconPlus size={14} />
          <span>新建平行分支</span>
        </Button>
      </div>

      {/* 分支树视图 */}
      {branches.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-[var(--border-subtle)] rounded-2xl p-8 bg-[var(--surface-primary)]/50">
          <div className="flex justify-center mb-3">
            <IconNetwork size={28} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">尚未初始化时间线分支</h3>
          <p className="text-xs text-[var(--text-tertiary)] max-w-sm mx-auto mt-1">
            当前世界处于默认时间线。您可以随时创建第一条平行或沙盒分支。
          </p>
          <div className="mt-4">
            <Button size="sm" onClick={() => openCreateModal()} disabled={disabled}>
              创建第一个分支
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {rootBranches.map((root) => renderBranchNode(root, 0))}
        </div>
      )}

      {/* 创建分支弹窗 */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="创建平行时间线分支 (What-If Fork)"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              分支名称 <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="例如：新星政变失败线、若摄政王未登基、第二次魔导革命..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                分叉源自 (父分支)
              </label>
              <select
                value={parentBranchId}
                onChange={(e) => setParentBranchId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="">（独立顶层分支）</option>
                {branches.map((b) => {
                  const statusLabel =
                    b.status === 'main'
                      ? '正典主线 / Main'
                      : b.status === 'alternate'
                      ? '平行分支 / Alternate'
                      : b.status === 'sandbox'
                      ? '推演沙盒 / Sandbox'
                      : b.status === 'archived'
                      ? '已归档 / Archived'
                      : b.status;
                  return (
                    <option key={b.id} value={b.id}>
                      {b.name} ({statusLabel})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                分水岭时刻 (Fork Tick)
              </label>
              <input
                type="text"
                placeholder="例如：450"
                value={forkTick}
                onChange={(e) => setForkTick(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              分支性质
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TimelineBranchStatus)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="alternate">平行世界 (Alternate) - 探索严肃的假想历史</option>
              <option value="sandbox">推演沙盒 (Sandbox) - 创作者自由测试与草稿空间</option>
              <option value="main">主线正史 (Main) - 升级为主正典时间轴</option>
              <option value="archived">已归档 (Archived) - 封存的历史实验</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" size="sm" type="button" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button size="sm" type="submit" disabled={saving}>
              {saving ? '创建中...' : '确认创建分支'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
