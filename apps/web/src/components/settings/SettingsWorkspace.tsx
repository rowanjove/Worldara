'use client';

import React, { useState, useEffect, useCallback } from 'react';
import type { World, WorldCheckpoint } from '../../lib/types';
import {
  getAiConfig,
  saveAiConfig,
  testAiConnection,
  PROVIDER_PRESETS,
  type AiModelConfig,
} from '../../lib/aiSettings';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  IconSettings,
  IconCheck,
  IconAlertTriangle,
  IconSun,
  IconMoon,
  IconArchive,
  IconRotateCcw,
  IconTrash,
  IconPlus,
} from '../ui/Icons';
import type { ThemeMode } from '../../lib/theme';
import { api } from '../../lib/api';

interface SettingsWorkspaceProps {
  world?: World | undefined;
  onNotify?: ((msg: string, type: 'success' | 'error' | 'info') => void) | undefined;
  onDeleteWorld?: ((worldId: string) => Promise<void>) | undefined;
  theme?: ThemeMode | undefined;
  onThemeChange?: ((theme: ThemeMode) => void) | undefined;
  onRestoreCheckpoint?: ((newWorldId: string) => void) | undefined;
}


export function SettingsWorkspace({
  world,
  onNotify,
  onDeleteWorld,
  theme = 'light',
  onThemeChange,
  onRestoreCheckpoint,
}: SettingsWorkspaceProps) {
  const [config, setConfig] = useState<AiModelConfig>(getAiConfig());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [confirmWorldName, setConfirmWorldName] = useState('');
  const [deletingWorld, setDeletingWorld] = useState(false);

  // 时光检查点状态
  const [checkpoints, setCheckpoints] = useState<WorldCheckpoint[]>([]);
  const [loadingCheckpoints, setLoadingCheckpoints] = useState(false);
  const [newCheckpointLabel, setNewCheckpointLabel] = useState('');
  const [newCheckpointDesc, setNewCheckpointDesc] = useState('');
  const [creatingCheckpoint, setCreatingCheckpoint] = useState(false);
  const [restoringCheckpointId, setRestoringCheckpointId] = useState<string | null>(null);
  const [deletingCheckpointId, setDeletingCheckpointId] = useState<string | null>(null);

  const fetchCheckpoints = useCallback(async () => {
    if (!world) return;
    setLoadingCheckpoints(true);
    try {
      const list = await api.listCheckpoints(world.id);
      setCheckpoints(list);
    } catch {
      // ignore
    } finally {
      setLoadingCheckpoints(false);
    }
  }, [world]);

  useEffect(() => {
    fetchCheckpoints();
  }, [fetchCheckpoints]);

  async function handleCreateCheckpoint(e: React.FormEvent) {
    e.preventDefault();
    if (!world || !newCheckpointLabel.trim()) return;
    setCreatingCheckpoint(true);
    try {
      const created = await api.createCheckpoint(
        world.id,
        newCheckpointLabel.trim(),
        newCheckpointDesc.trim() || undefined
      );
      setCheckpoints((prev) => [created, ...prev]);
      setNewCheckpointLabel('');
      setNewCheckpointDesc('');
      if (onNotify) onNotify(`已创建快照「${created.label}」`, 'success');
    } catch (err) {
      if (onNotify) onNotify(err instanceof Error ? err.message : '创建快照失败', 'error');
    } finally {
      setCreatingCheckpoint(false);
    }
  }

  async function handleRestoreCheckpoint(cp: WorldCheckpoint) {
    if (!world) return;
    const confirmed = window.confirm(`确定要从快照「${cp.label}」恢复吗？\n系统将基于此快照的数据生成一个全新的世界副本。`);
    if (!confirmed) return;
    setRestoringCheckpointId(cp.id);
    try {
      const res = await api.restoreCheckpoint(world.id, cp.id);
      if (onNotify) onNotify(`已成功从快照恢复世界「${res.world.name}」`, 'success');
      if (onRestoreCheckpoint) {
        onRestoreCheckpoint(res.world.id);
      }
    } catch (err) {
      if (onNotify) onNotify(err instanceof Error ? err.message : '恢复快照失败', 'error');
    } finally {
      setRestoringCheckpointId(null);
    }
  }

  async function handleDeleteCheckpoint(cp: WorldCheckpoint) {
    if (!world) return;
    const confirmed = window.confirm(`确定要删除快照「${cp.label}」吗？此操作不可逆。`);
    if (!confirmed) return;
    setDeletingCheckpointId(cp.id);
    try {
      await api.deleteCheckpoint(world.id, cp.id);
      setCheckpoints((prev) => prev.filter((c) => c.id !== cp.id));
      if (onNotify) onNotify(`已删除快照「${cp.label}」`, 'info');
    } catch (err) {
      if (onNotify) onNotify(err instanceof Error ? err.message : '删除快照失败', 'error');
    } finally {
      setDeletingCheckpointId(null);
    }
  }

  useEffect(() => {
    setConfig(getAiConfig());
  }, []);

  function handleProviderChange(provider: AiModelConfig['provider']) {
    const preset = PROVIDER_PRESETS[provider];
    setConfig((prev) => ({
      ...prev,
      provider,
      baseUrl: preset.defaultBaseUrl,
      model: preset.defaultModel,
    }));
    setTestResult(null);
  }

  function handleSave() {
    saveAiConfig(config);
    if (onNotify) {
      onNotify('偏好设置已保存', 'success');
    }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testAiConnection(config);
      setTestResult({
        success: true,
        message: `连通性测试通过，API 响应正常: "${res.slice(0, 50)}"`,
      });
      if (onNotify) onNotify('API 连通性测试成功', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '连接失败';
      setTestResult({ success: false, message: msg });
      if (onNotify) onNotify(`连通性测试失败: ${msg}`, 'error');
    } finally {
      setTesting(false);
    }
  }

  async function handleDeleteWorld() {
    if (!world || confirmWorldName !== world.name) return;
    setDeletingWorld(true);
    try {
      if (onDeleteWorld) {
        await onDeleteWorld(world.id);
      } else {
        await api.deleteWorld(world.id, world.revision);
      }
      if (onNotify) onNotify(`世界「${world.name}」已被彻底删除`, 'info');
    } catch (err) {
      if (onNotify) onNotify(err instanceof Error ? err.message : '删除世界失败', 'error');
    } finally {
      setDeletingWorld(false);
      setConfirmWorldName('');
    }
  }

  const currentPreset = PROVIDER_PRESETS[config.provider];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {/* 顶部标题栏 */}
      <div className="panel-card" style={{ padding: '14px 18px', marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <IconSettings size={16} style={{ color: 'var(--text-secondary)' }} />
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
            偏好设置
          </h2>
        </div>
        <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
          选择构思提案的工作方式，定制创作者界面外观与主题。
        </p>
      </div>

      {/* 外观与界面主题 */}
      <div className="panel-card">
        <h3 className="panel-title">
          <span>界面主题</span>
        </h3>
        <p className="panel-subtitle">系统默认采用清晰护眼的浅色工作台，不随操作系统自动变暗</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
          <div
            className={`item-card ${theme === 'light' ? 'selected' : ''}`}
            onClick={() => {
              if (onThemeChange) {
                onThemeChange('light');
                if (onNotify) onNotify('已切换为浅色模式（默认）', 'info');
              }
            }}
            style={{ padding: '14px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconSun size={17} style={{ color: 'var(--canon-gold)' }} />
                <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>浅色模式（默认）</strong>
              </div>
              {theme === 'light' && <Badge variant="canon" size="sm">当前启用</Badge>}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.5' }}>
              浅色背景与清晰对比度，适合常规阅读与编辑。
            </p>
          </div>

          <div
            className={`item-card ${theme === 'dark' ? 'selected' : ''}`}
            onClick={() => {
              if (onThemeChange) {
                onThemeChange('dark');
                if (onNotify) onNotify('已切换为深色模式', 'info');
              }
            }}
            style={{ padding: '14px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconMoon size={17} style={{ color: 'var(--accent)' }} />
                <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>深色模式</strong>
              </div>
              {theme === 'dark' && <Badge variant="canon" size="sm">当前启用</Badge>}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.5' }}>
              深色暗调背景，适合弱光环境与夜间编辑。
            </p>
          </div>
        </div>
      </div>

      {/* 工作流偏好 */}
      <div className="panel-card">
        <h3 className="panel-title">
          <span>构思方式</span>
        </h3>
        <p className="panel-subtitle">设定创作环节中默认启用的交互方式</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
          <div
            className={`item-card ${config.mode === 'offline' ? 'selected' : ''}`}
            onClick={() => setConfig({ ...config, mode: 'offline' })}
            style={{ padding: '12px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                复制创作说明（无需密钥）
              </strong>
              {config.mode === 'offline' && <Badge variant="canon" size="sm">当前偏好</Badge>}
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.4' }}>
              复制包含当前世界资料和格式要求的说明，在其他工具中完成构思后再导入。
            </p>
          </div>

          <div
            className={`item-card ${config.mode === 'direct' ? 'selected' : ''}`}
            onClick={() => setConfig({ ...config, mode: 'direct' })}
            style={{ padding: '12px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                在世界格内生成
              </strong>
              {config.mode === 'direct' && <Badge variant="canon" size="sm">当前偏好</Badge>}
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.4', marginTop: '4px' }}>
              连接兼容服务，在当前工作区生成草案；写入前仍由你逐项确认。
            </p>
          </div>
        </div>
      </div>

      {/* 模型接口参数配置 */}
      <div className="panel-card">
        <h3 className="panel-title">
          <span>内容服务连接</span>
        </h3>
        <p className="panel-subtitle">仅在选择“在世界格内生成”时使用</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
          {/* 预设服务商切换 */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              服务商
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(Object.keys(PROVIDER_PRESETS) as Array<AiModelConfig['provider']>).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${config.provider === p ? 'btn-gold' : 'btn-secondary'}`}
                  onClick={() => handleProviderChange(p)}
                >
                  {PROVIDER_PRESETS[p].name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              服务地址（Base URL）
            </label>
            <input
              value={config.baseUrl}
              onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
              placeholder={currentPreset.defaultBaseUrl}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              模型名称
            </label>
            <input
              value={config.model}
              onChange={(e) => setConfig({ ...config, model: e.target.value })}
              placeholder={currentPreset.defaultModel}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                访问密钥（API Key）
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '0 4px', fontSize: '11px' }}
                onClick={() => setShowKey(!showKey)}
              >
                {showKey ? '隐藏密钥' : '显示明文'}
              </button>
            </div>
            <input
              type={showKey ? 'text' : 'password'}
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              placeholder="例如：sk-…（仅保存在浏览器本地 localStorage 中）"
              style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}
            />
          </div>

          {/* 测试连通性反馈 */}
          {testResult && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                background: testResult.success ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                border: `1px solid ${testResult.success ? 'var(--success-border)' : 'var(--danger-border)'}`,
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {testResult.success ? (
                <IconCheck size={14} style={{ color: 'var(--success)' }} />
              ) : (
                <IconAlertTriangle size={14} style={{ color: 'var(--danger)' }} />
              )}
              <span style={{ color: testResult.success ? 'var(--success)' : 'var(--danger)' }}>
                {testResult.message}
              </span>
            </div>
          )}

          {/* 操作按钮组 */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <Button variant="gold" onClick={handleSave}>
              保存配置
            </Button>
            <Button variant="secondary" onClick={handleTest} loading={testing}>
              测试连通性
            </Button>
          </div>
        </div>
      </div>

      {world && (
        <div className="panel-card">
          <h3 className="panel-title">本地工作区</h3>
          <p className="panel-subtitle">当前版本将世界数据保存在本机。账号登录、跨设备同步和协作者权限尚未提供；请通过导出备份与他人交换世界数据。</p>
        </div>
      )}
      {/* 世界数据快照 */}
      {world && (

        <div className="panel-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconArchive size={16} style={{ color: 'var(--canon-gold)' }} />
                <span>数据快照</span>
              </h3>
              <p className="panel-subtitle">保存世界全要素版本快照，以便在重大调整后随时比对或恢复。</p>
            </div>
            <Badge variant="canon" size="sm">{checkpoints.length} 个快照</Badge>
          </div>

          {/* 新建快照表单 */}
          <form
            onSubmit={handleCreateCheckpoint}
            style={{
              marginTop: '16px',
              background: 'var(--bg-surface-elevated, #f9fafb)',
              padding: '14px',
              borderRadius: 'var(--radius-md, 8px)',
              border: '1px solid var(--border-subtle, #e5e7eb)',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              创建新快照
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="快照名称（如：第一卷完结 / 历法重构前）"
                value={newCheckpointLabel}
                onChange={(e) => setNewCheckpointLabel(e.target.value)}
                style={{ flex: '1 1 240px', fontSize: '12px' }}
                required
              />
              <input
                type="text"
                placeholder="备注说明（可选）"
                value={newCheckpointDesc}
                onChange={(e) => setNewCheckpointDesc(e.target.value)}
                style={{ flex: '1 1 200px', fontSize: '12px' }}
              />
              <Button
                variant="gold"
                size="sm"
                type="submit"
                loading={creatingCheckpoint}
                disabled={!newCheckpointLabel.trim() || creatingCheckpoint}
              >
                <IconPlus size={14} />
                <span>记录快照</span>
              </Button>
            </div>
          </form>

          {/* 检查点列表 */}
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {loadingCheckpoints && checkpoints.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>
                正在加载快照列表...
              </div>
            ) : checkpoints.length === 0 ? (
              <div
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  color: 'var(--text-tertiary)',
                  fontSize: '13px',
                  border: '1px dashed var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                暂无快照。可在重大设定推演或修改前记录一次快照。
              </div>
            ) : (
              checkpoints.map((cp) => (
                <div
                  key={cp.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{cp.label}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                        {new Date(cp.createdAt).toLocaleString('zh-CN', { hour12: false })}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRestoreCheckpoint(cp)}
                        loading={restoringCheckpointId === cp.id}
                        disabled={restoringCheckpointId !== null}
                        title="从该检查点恢复世界新副本"
                      >
                        <IconRotateCcw size={13} />
                        <span>恢复副本</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCheckpoint(cp)}
                        loading={deletingCheckpointId === cp.id}
                        disabled={deletingCheckpointId !== null}
                        title="删除该检查点"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        <IconTrash size={13} />
                      </Button>
                    </div>
                  </div>

                  {cp.description && (
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {cp.description}
                    </div>
                  )}

                  {/* 统计指标 */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', fontSize: '11px' }}>
                    <span className="badge badge-neutral" style={{ padding: '2px 6px' }}>
                      实体: {cp.stats?.entities ?? 0}
                    </span>
                    <span className="badge badge-neutral" style={{ padding: '2px 6px' }}>
                      关系: {cp.stats?.relations ?? 0}
                    </span>
                    <span className="badge badge-neutral" style={{ padding: '2px 6px' }}>
                      事件: {cp.stats?.events ?? 0}
                    </span>
                    <span className="badge badge-neutral" style={{ padding: '2px 6px' }}>
                      地图: {cp.stats?.maps ?? 0}
                    </span>
                    <span className="badge badge-neutral" style={{ padding: '2px 6px' }}>
                      地标: {cp.stats?.features ?? 0}
                    </span>
                    <span className="badge badge-neutral" style={{ padding: '2px 6px' }}>
                      事实: {cp.stats?.facts ?? 0}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 危险操作区域 */}
      {world && (
        <div
          className="panel-card"
          style={{
            borderColor: 'rgba(239, 68, 68, 0.4)',
            background: 'rgba(239, 68, 68, 0.03)',
          }}
        >
          <h3 className="panel-title" style={{ color: 'var(--color-danger, #ef4444)' }}>
            <span>危险区域</span>
          </h3>
          <p className="panel-subtitle">删除世界将彻底清除该世界下的所有实体、关系、编年史、地图与文稿，此操作不可撤销。</p>

          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                请输入当前世界全名 <strong>「{world.name}」</strong> 以确认删除：
              </label>
              <input
                type="text"
                className="form-input"
                value={confirmWorldName}
                onChange={(e) => setConfirmWorldName(e.target.value)}
                placeholder={world.name}
                style={{ maxWidth: '360px' }}
              />
            </div>
            <div>
              <Button
                variant="ghost"
                style={{
                  color: '#fff',
                  background: confirmWorldName === world.name ? 'var(--color-danger, #ef4444)' : 'var(--bg-surface-elevated)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  cursor: confirmWorldName === world.name ? 'pointer' : 'not-allowed',
                  opacity: confirmWorldName === world.name ? 1 : 0.5,
                }}
                disabled={confirmWorldName !== world.name || deletingWorld}
                loading={deletingWorld}
                onClick={handleDeleteWorld}
              >
                彻底删除此世界
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
