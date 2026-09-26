'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import type { ImportInspection, World } from '../../lib/types';
import { IconArchive, IconFileText, IconCheck } from '../ui/Icons';

interface ImportWorldModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (world: World) => Promise<void>;
}

export function ImportWorldModal({ isOpen, onClose, onSuccess }: ImportWorldModalProps) {
  const [importType, setImportType] = useState<'zip' | 'json'>('zip');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [customWorldName, setCustomWorldName] = useState('');
  const [inspection, setInspection] = useState<ImportInspection | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setSelectedFile(null);
    setJsonText('');
    setCustomWorldName('');
    setInspection(null);
    setError(null);
    setInspecting(false);
    setCommitting(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setError(null);
    setInspection(null);

    const isZip = file.name.endsWith('.zip');
    setImportType(isZip ? 'zip' : 'json');

    // 自动触发检查
    setInspecting(true);
    try {
      let insp: ImportInspection;
      if (isZip) {
        insp = await api.inspectImportZip(file);
      } else {
        const text = await file.text();
        insp = await api.inspectImportJson(text);
      }
      setInspection(insp);
      setCustomWorldName(`${insp.worldName} (导入)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '解析数据包失败');
    } finally {
      setInspecting(false);
    }
  }

  async function handleInspectJsonText() {
    if (!jsonText.trim()) return;
    setInspecting(true);
    setError(null);
    try {
      const insp = await api.inspectImportJson(jsonText.trim());
      setInspection(insp);
      setCustomWorldName(`${insp.worldName} (导入)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'JSON 格式解析失败');
    } finally {
      setInspecting(false);
    }
  }

  async function handleCommit() {
    if (!inspection) return;
    setCommitting(true);
    setError(null);
    try {
      let result;
      if (importType === 'zip') {
        if (!selectedFile) throw new Error('请选择 ZIP 文件');
        result = await api.commitImportZip(selectedFile);
      } else {
        const text = selectedFile ? await selectedFile.text() : jsonText;
        if (!text.trim()) throw new Error('请输入或上传 JSON 数据包');
        result = await api.commitImportJson(text, customWorldName.trim() || undefined);
      }

      await onSuccess(result.world);
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '执行导入失败');
    } finally {
      setCommitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="导入世界数据包" maxWidth="600px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* 类型切换标签 */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`btn btn-sm ${importType === 'zip' ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => {
              setImportType('zip');
              setInspection(null);
              setError(null);
            }}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <IconArchive size={14} />
            <span>ZIP 完整归档包 (.zip)</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${importType === 'json' ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => {
              setImportType('json');
              setInspection(null);
              setError(null);
            }}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <IconFileText size={14} />
            <span>JSON 数据包 (.json)</span>
          </button>
        </div>

        {/* 文件选择区 */}
        <div
          style={{
            border: '2px dashed var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            textAlign: 'center',
            background: 'var(--bg-app)',
          }}
        >
          <input
            type="file"
            id="world-import-input"
            accept={importType === 'zip' ? '.zip' : '.json'}
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <label
            htmlFor="world-import-input"
            className="btn btn-secondary btn-sm"
            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {selectedFile ? `已选择: ${selectedFile.name}` : `点击选择 ${importType === 'zip' ? '.zip 压缩包' : '.json 文件'}`}
          </label>
          <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '8px', marginBottom: 0 }}>
            {importType === 'zip'
              ? '支持从 Worldara 导出的完整世界归档 zip（包含实体、正典、时间线、关系、地图及叙事数据）'
              : '支持从 Worldara 导出的完整世界 bundle json 文件'}
          </p>
        </div>

        {/* JSON 文本手动粘贴模式 */}
        {importType === 'json' && !selectedFile && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                或直接粘贴 JSON 数据：
              </label>
              <Button
                size="sm"
                variant="ghost"
                disabled={!jsonText.trim() || inspecting}
                loading={inspecting}
                onClick={handleInspectJsonText}
              >
                检查 JSON
              </Button>
            </div>
            <textarea
              className="form-textarea"
              style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', minHeight: '100px' }}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setInspection(null);
              }}
              placeholder="在此粘贴包含 world、entities、relations 等的 WorldBundle JSON..."
            />
          </div>
        )}

        {/* 检查中状态 */}
        {inspecting && (
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center', padding: '12px' }}>
            正在校验与检查数据包结构...
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: 'var(--color-danger, #ef4444)',
              fontSize: '12px',
            }}
          >
            {error}
          </div>
        )}

        {/* 校验通过摘要展示 */}
        {inspection && (
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-success, #10b981)', fontSize: '13px', fontWeight: 600 }}>
              <IconCheck size={16} />
              <span>数据包验证通过</span>
            </div>

            <div style={{ fontSize: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>原世界名称: <strong>{inspection.worldName}</strong></div>
              <div>格式规范: <strong>{inspection.format} v{inspection.version}</strong></div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: '8px',
                marginTop: '4px',
                paddingTop: '8px',
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '11px',
                color: 'var(--text-secondary)',
              }}
            >
              <div>实体: <strong style={{ color: 'var(--text-primary)' }}>{inspection.counts?.entities ?? 0}</strong></div>
              <div>实体类型: <strong style={{ color: 'var(--text-primary)' }}>{inspection.counts?.entityTypes ?? 0}</strong></div>
              <div>关系连接: <strong style={{ color: 'var(--text-primary)' }}>{inspection.counts?.relations ?? 0}</strong></div>
              <div>编年事件: <strong style={{ color: 'var(--text-primary)' }}>{inspection.counts?.events ?? 0}</strong></div>
              <div>地图要素: <strong style={{ color: 'var(--text-primary)' }}>{inspection.counts?.maps ?? 0}</strong></div>
              <div>作品/场景: <strong style={{ color: 'var(--text-primary)' }}>{inspection.counts?.works ?? 0} / {inspection.counts?.scenes ?? 0}</strong></div>
            </div>

            {/* 自定义导入后的世界名称 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                导入后的新世界名称：
              </label>
              <input
                type="text"
                className="form-input"
                value={customWorldName}
                onChange={(e) => setCustomWorldName(e.target.value)}
                placeholder="输入新世界名称"
              />
            </div>
          </div>
        )}

        {/* 底部按钮 */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
          <Button variant="secondary" size="sm" onClick={handleClose} disabled={committing}>
            取消
          </Button>
          <Button
            variant="gold"
            size="sm"
            onClick={handleCommit}
            loading={committing}
            disabled={!inspection || committing}
          >
            确认并导入为新世界
          </Button>
        </div>
      </div>
    </Modal>
  );
}
