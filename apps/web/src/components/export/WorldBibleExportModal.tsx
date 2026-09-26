'use client';

import React, { useState, useMemo } from 'react';
import type {
  World,
  Entity,
  EntityType,
  Relation,
  RelationType,
  WorldEvent,
  Work,
  WorldBibleExportOptions,
} from '../../lib/types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  IconBook,
  IconDownload,
  IconCopy,
  IconPrinter,
  IconArchive,
  IconCheck,
  IconSettings,
} from '../ui/Icons';
import {
  generateWorldBibleMarkdown,
  generateWorldBiblePrintHtml,
} from '../../lib/worldBibleGenerator';
import { api } from '../../lib/api';

interface WorldBibleExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  world: World;
  entities: Entity[];
  entityTypes: EntityType[];
  relations: Relation[];
  relationTypes: RelationType[];
  events: WorldEvent[];
  works?: Work[] | undefined;
  onNotify?: ((msg: string, type: 'success' | 'error' | 'info') => void) | undefined;
}

export function WorldBibleExportModal({
  isOpen,
  onClose,
  world,
  entities,
  entityTypes,
  relations,
  relationTypes,
  events,
  works = [],
  onNotify,
}: WorldBibleExportModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'options' | 'raw'>('preview');

  const [options, setOptions] = useState<WorldBibleExportOptions>({
    includeDrafts: true,
    includeManuscripts: true,
    includeFacts: true,
    includeRelations: true,
    includeTimeline: true,
    authorName: '正典主创',
    versionLabel: 'v1.0.0 正典版',
  });

  // 实时生成精装设定集 Markdown
  const markdownContent = useMemo(() => {
    return generateWorldBibleMarkdown(
      world,
      entities,
      entityTypes,
      relations,
      relationTypes,
      events,
      works,
      options
    );
  }, [world, entities, entityTypes, relations, relationTypes, events, works, options]);

  // 复制完整 Markdown
  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdownContent);
      setCopied(true);
      if (onNotify) onNotify('已将《世界正典设定集》Markdown 复制到剪贴板！', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      if (onNotify) onNotify('复制失败，请在原文视图手动复制', 'error');
    }
  }

  // 下载 .md 文件
  function handleDownloadMarkdown() {
    try {
      const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${world.slug || 'world'}-bible-${options.versionLabel || 'v1.0.0'}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      if (onNotify) onNotify('精装设定集已开始下载 (.md)', 'success');
    } catch {
      if (onNotify) onNotify('生成下载文件失败', 'error');
    }
  }

  // 在新窗口打开排版打印视窗 (Print / Save as PDF)
  function handleOpenPrintView() {
    const html = generateWorldBiblePrintHtml(
      world,
      entities,
      entityTypes,
      relations,
      relationTypes,
      events,
      works,
      options
    );
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      if (onNotify) onNotify('已在新标签页打开排版打印视图', 'info');
    } else {
      if (onNotify) onNotify('弹出窗口被浏览器拦截，请允许弹出窗口后重试', 'error');
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="《世界正典设定集》(World Bible) 出版导出中心"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: '760px', maxWidth: '900px' }}>

        {/* 顶部横幅 */}
        <div
          style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '6px',
                background: 'var(--accent)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconBook size={18} />
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                《{world.name}》设定集导出 (World Bible)
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                汇总实体档案、大事编年与作品手稿，支持打印排版、Markdown 及 PDF 导出。
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Button
              variant="gold"
              size="sm"
              icon={<IconPrinter size={14} />}
              onClick={handleOpenPrintView}
              title="打开排版打印视图，可直接保存为 PDF"
            >
              排版打印 / 导出 PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={copied ? <IconCheck size={14} style={{ color: 'var(--success)' }} /> : <IconCopy size={14} />}
              onClick={handleCopyMarkdown}
            >
              {copied ? '已复制' : '复制 Markdown'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<IconDownload size={14} />}
              onClick={handleDownloadMarkdown}
            >
              下载 .md
            </Button>
          </div>
        </div>

        {/* 标签栏导航与统计 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '8px',
          }}
        >
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'preview' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab('preview')}
            >
              目录与排版预览
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'options' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab('options')}
            >
              <IconSettings size={14} style={{ marginRight: '4px' }} />
              导出设置
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'raw' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab('raw')}
            >
              Markdown 源码
            </button>
          </div>


          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '12px', color: 'var(--text-tertiary)' }}>
            <span>收录实体: <strong>{entities.length}</strong></span>
            <span>·</span>
            <span>关联关系: <strong>{relations.length}</strong></span>
            <span>·</span>
            <span>大事编年: <strong>{events.length}</strong></span>
          </div>
        </div>

        {/* 视窗内容 */}
        {activeTab === 'preview' && (
          <div
            style={{
              maxHeight: '480px',
              overflowY: 'auto',
              background: 'var(--bg-surface-elevated, #fdfbf9)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '24px 30px',
              fontSize: '13px',
              lineHeight: 1.8,
            }}
          >
            <div style={{ textAlign: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '20px' }}>
              <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
                《{world.name}》
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', letterSpacing: '1px', margin: '4px 0 10px', textTransform: 'uppercase' }}>
                World Bible · 设定集
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                <span>题材: <strong>{world.genre}</strong></span>
                <span>编纂: <strong>{options.authorName || '正典团队'}</strong></span>
                <span>版本: <strong>{options.versionLabel}</strong></span>
              </div>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                世界观概述
              </h4>
              <p style={{ color: 'var(--text-secondary)', background: 'var(--bg-app)', padding: '10px 14px', borderRadius: '4px' }}>
                {world.description || '（暂无世界描述）'}
              </p>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                实体图鉴分类
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
                {entityTypes.map((et) => {
                  const count = entities.filter((e) => e.typeId === et.id).length;
                  return (
                    <div
                      key={et.id}
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-app)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{et.label || et.typeKey}</span>
                      <Badge variant="neutral" size="sm">{count} 个</Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            {options.includeTimeline && events.length > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  编年史大事件
                </h4>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  已收录 <strong>{events.length}</strong> 项历史事件，导出时将按时间顺序展示为表格。
                </div>
              </div>
            )}

            {options.includeManuscripts && works.length > 0 && (
              <div>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  作品与手稿
                </h4>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  包含 <strong>{works.length}</strong> 部作品手稿清单。
                </div>
              </div>
            )}
          </div>
        )}


        {/* 出版选项配置 */}
        {activeTab === 'options' && (
          <div
            style={{
              padding: '16px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  编纂者署名
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={options.authorName || ''}
                  onChange={(e) => setOptions((prev) => ({ ...prev, authorName: e.target.value }))}
                  placeholder="例如：主创作者团队 / 某某"
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  设定集版本标签
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={options.versionLabel || ''}
                  onChange={(e) => setOptions((prev) => ({ ...prev, versionLabel: e.target.value }))}
                  placeholder="例如：v1.0.0 正典版"
                />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '10px' }}>
                收录范围与卷宗开关
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeDrafts}
                    onChange={(e) => setOptions((prev) => ({ ...prev, includeDrafts: e.target.checked }))}
                  />
                  <span>包含草稿/衍生实体（若关闭仅收录核心正典）</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeRelations}
                    onChange={(e) => setOptions((prev) => ({ ...prev, includeRelations: e.target.checked }))}
                  />
                  <span>包含实体关联关系</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeTimeline}
                    onChange={(e) => setOptions((prev) => ({ ...prev, includeTimeline: e.target.checked }))}
                  />
                  <span>包含纪元与历史大事编年史</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeManuscripts}
                    onChange={(e) => setOptions((prev) => ({ ...prev, includeManuscripts: e.target.checked }))}
                  />
                  <span>包含叙事手稿作品清单</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* 原文视图 */}
        {activeTab === 'raw' && (
          <textarea
            readOnly
            value={markdownContent}
            style={{
              width: '100%',
              height: '420px',
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '12px',
              lineHeight: 1.5,
              background: 'var(--bg-app)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '14px',
              resize: 'vertical',
            }}
          />
        )}

        {/* 底部原生包集成 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '12px',
            fontSize: '12px',
            color: 'var(--text-tertiary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <IconArchive size={15} />
            <span>原生技术格式打包：</span>
            <a
              href={api.getExportUrl(world.id, 'zip')}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}
            >
              离线归档 (.zip)
            </a>
            <span>·</span>
            <a
              href={api.getExportUrl(world.id, 'obsidian.zip')}
              target="_blank"
              rel="noreferrer"
              style={{ color: '#c084fc', textDecoration: 'none', fontWeight: 500 }}
            >
              Obsidian 知识库 (.zip)
            </a>
            <span>·</span>
            <a
              href={api.getExportUrl(world.id, 'geojson')}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--canon-gold)', textDecoration: 'none', fontWeight: 500 }}
            >
              GeoJSON 地理 (.json)
            </a>
          </div>

          <Button variant="ghost" size="sm" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </Modal>
  );
}
