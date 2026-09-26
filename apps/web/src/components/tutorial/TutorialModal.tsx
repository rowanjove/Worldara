'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  IconBook,
  IconNetwork,
  IconClock,
  IconMap,
  IconScale,
  IconQuill,
  IconSchema,
  IconCompass,
  IconLightbulb,
  IconArrowRight,
  IconDashboard,
  IconSearch,
} from '../ui/Icons';
import type { NavTab } from '../layout/Sidebar';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
}

type TutorialTab = 'quickstart' | 'concepts' | 'modules' | 'tips';

export function TutorialModal({ isOpen, onClose, onNavigate }: TutorialModalProps) {
  const [activeTab, setActiveTab] = useState<TutorialTab>('quickstart');

  function handleGo(tab: NavTab) {
    onNavigate(tab);
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="使用指南与操作流程"
      maxWidth="920px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
            随时点击右上角「使用教程」可再次打开本指南
          </div>
          <Button variant="gold" onClick={onClose}>
            开始使用
          </Button>
        </div>
      }
    >
      <div className="tutorial-container">
        {/* 顶部标签 */}
        <div className="tutorial-tab-nav">
          <button
            className={`tutorial-tab-item ${activeTab === 'quickstart' ? 'active' : ''}`}
            onClick={() => setActiveTab('quickstart')}
          >
            <IconCompass size={16} style={{ color: activeTab === 'quickstart' ? 'var(--accent)' : 'inherit' }} />
            <span>新手 5 步流程</span>
          </button>
          <button
            className={`tutorial-tab-item ${activeTab === 'concepts' ? 'active' : ''}`}
            onClick={() => setActiveTab('concepts')}
          >
            <IconLightbulb size={16} style={{ color: activeTab === 'concepts' ? 'var(--warning)' : 'inherit' }} />
            <span>核心名词解释</span>
          </button>
          <button
            className={`tutorial-tab-item ${activeTab === 'modules' ? 'active' : ''}`}
            onClick={() => setActiveTab('modules')}
          >
            <IconBook size={16} style={{ color: activeTab === 'modules' ? 'var(--accent)' : 'inherit' }} />
            <span>各功能是干嘛的</span>
          </button>
          <button
            className={`tutorial-tab-item ${activeTab === 'tips' ? 'active' : ''}`}
            onClick={() => setActiveTab('tips')}
          >
            <IconSearch size={16} style={{ color: activeTab === 'tips' ? 'var(--canon-gold)' : 'inherit' }} />
            <span>快捷键与导出</span>
          </button>
        </div>

        {/* Tab 1: 5 步流程 */}
        {activeTab === 'quickstart' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                padding: '14px 16px',
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.3)',
                borderRadius: 'var(--radius-md)',
                fontSize: '13.5px',
                color: 'var(--text-secondary)',
                lineHeight: '1.6',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>推荐使用顺序：</strong>
              先录入人物和地点，再连线画出关系，接着在时间线上记大事，最后创建作品写场景。设定变多后，用校验功能核对是否有矛盾。
            </div>

            {/* 步骤 1 */}
            <div className="tutorial-step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px' }}>
                  <div className="workflow-step-num">1</div>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      第 1 步：确认设定分类（实体类型与字段）
                    </h4>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                      系统预设了人物、地点、势力、物品。如果你写修真、科幻需要加字段（比如修为境界、阵营归属），可以去「类型与规则」里加自定义字段。
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => handleGo('schema')} icon={<IconArrowRight size={13} />}>
                  查看分类
                </Button>
              </div>
            </div>

            {/* 步骤 2 */}
            <div className="tutorial-step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px' }}>
                  <div className="workflow-step-num">2</div>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      第 2 步：录入核心人物与地点
                    </h4>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                      在「实体档案」里录入主角、配角、主要城镇和反派势力。可以写别名、标签和正文设定。
                    </p>
                  </div>
                </div>
                <Button variant="gold" size="sm" onClick={() => handleGo('entities')} icon={<IconArrowRight size={13} />}>
                  去录入
                </Button>
              </div>
            </div>

            {/* 步骤 3 */}
            <div className="tutorial-step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px' }}>
                  <div className="workflow-step-num">3</div>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      第 3 步：连线建立人物与势力关系
                    </h4>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                      进入「关系图谱」，把人物和人物、人物和势力连线（比如同门、结仇、效忠）。节点可以随意拖拽排版，看清楚各方势力网。
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => handleGo('graph')} icon={<IconArrowRight size={13} />}>
                  画关系网
                </Button>
              </div>
            </div>

            {/* 步骤 4 */}
            <div className="tutorial-step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px' }}>
                  <div className="workflow-step-num">4</div>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      第 4 步：记录时间线与历史大事件
                    </h4>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                      在「编年史」里按时间点记事（某年爆发大战、某人继承掌门）。通过顶栏的时间输入框推进时间，查看当时有哪些人物在世。
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => handleGo('timeline')} icon={<IconArrowRight size={13} />}>
                  记时间线
                </Button>
              </div>
            </div>

            {/* 步骤 5 */}
            <div className="tutorial-step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '14px' }}>
                  <div className="workflow-step-num">5</div>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      第 5 步：写章节场景并核对矛盾
                    </h4>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                      在「作品与场景」里写正文。每个场景选定叙事视角和发生地点。写完点击「复查」，系统会自动提示有没有死人重新说话、地点是否存在等错误。
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => handleGo('manuscript')} icon={<IconArrowRight size={13} />}>
                  写正文
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 核心名词解释 */}
        {activeTab === 'concepts' && (
          <div className="concept-grid">
            <div className="concept-box">
              <div className="concept-box-title">
                <span style={{ color: 'var(--accent)' }}>Tick（时间刻）</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                世界时间的数字代号。例如设定 0 代表元年，100 代表百年大战。所有事件和人物寿命都可以锚定到具体的 Tick。在顶部可以随时填入数字切换当前时间。
              </p>
            </div>

            <div className="concept-box">
              <div className="concept-box-title">
                <Badge variant="canon">Canon</Badge>
                <span>正典状态</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                设定成熟度标记：<strong>Canon</strong> 是定稿（正式设定）；<strong>Draft</strong> 是草稿，只供作者随手记录，不会强制校验冲突；<strong>Retconned</strong> 是推翻重写的老旧废案。
              </p>
            </div>

            <div className="concept-box">
              <div className="concept-box-title">
                <span style={{ color: 'var(--canon-gold)' }}>主张与分支（Claim & Branch）</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                故事里常有传言、伪造的官方史书或只有个别人知道的秘密。分支则允许你开一条支线做沙盒推演，不污染主线设定。
              </p>
            </div>

            <div className="concept-box">
              <div className="concept-box-title">
                <span style={{ color: 'var(--success)' }}>连续性检查（Continuity）</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                在场景中执行连续性检查，系统会自动核对出场人物在对应时间刻是否尚未出生、是否已经离世、地点是否与设定保持一致。
              </p>
            </div>

            <div className="concept-box">
              <div className="concept-box-title">
                <span style={{ color: '#a78bfa' }}>构思提案</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                如果配置了模型辅助，生成的内容只会作为待审草案，不会直接改动你的数据。由你逐条决定采纳还是忽略。
              </p>
            </div>

            <div className="concept-box">
              <div className="concept-box-title">
                <span style={{ color: 'var(--text-primary)' }}>本地安全存储</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                软件默认把数据存放在本机 SQLite 数据库文件中，不需要注册登录，不上传任何云端，绝对保护设定隐私。
              </p>
            </div>
          </div>
        )}

        {/* Tab 3: 各功能模块 */}
        {activeTab === 'modules' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '12px' }}>
            <div className="concept-box" onClick={() => handleGo('overview')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconDashboard size={18} style={{ color: 'var(--canon-gold)' }} />
                <span>世界概览</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                首页大盘。看实体总数、关系总数、设定是否一致，上方常驻 5 步进度向导。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('entities')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconBook size={18} style={{ color: 'var(--accent)' }} />
                <span>实体档案</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                人物、地点、派系的名册仓库。可以分类筛选、搜索和编辑详细设定文档。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('graph')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconNetwork size={18} style={{ color: 'var(--accent)' }} />
                <span>关系图谱</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                连线看人物关系。节点可以随意拖拽移动位置，点击人物可单独高亮其亲友圈。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('timeline')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconClock size={18} style={{ color: 'var(--canon-gold)' }} />
                <span>编年史</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                按时间顺序记录历史事件。支持输入年份查看当时的世界切片快照。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('map')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconMap size={18} style={{ color: 'var(--success)' }} />
                <span>世界地图</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                可以在多图层地图上标点（城池要塞）或画区域，并将图层元素与实体档案绑定。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('manuscript')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconBook size={18} style={{ color: '#a78bfa' }} />
                <span>作品与场景</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                小说正文写作区。分卷分章，写具体场景时直接关联 POV 人物、地点与时间。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('canon')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconScale size={18} style={{ color: 'var(--danger)' }} />
                <span>正典校验</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                设定体检器。自动列出引用的死人、不存在的虚假地点或逻辑矛盾，点击可直达修复。
              </p>
            </div>

            <div className="concept-box" onClick={() => handleGo('schema')} style={{ cursor: 'pointer' }}>
              <div className="concept-box-title">
                <IconSchema size={18} style={{ color: 'var(--accent)' }} />
                <span>类型与规则</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                管理自定义字段。比如为人物添加修为境界、为地点添加气候属性。
              </p>
            </div>
          </div>
        )}

        {/* Tab 4: 快捷键与导出 */}
        {activeTab === 'tips' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="concept-box">
              <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '10px' }}>
                常用快捷键
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>全局搜索实体与事件</span>
                  <kbd style={{ background: 'var(--bg-app)', border: '1px solid var(--border-default)', padding: '3px 9px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                    ⌘K / Ctrl+K
                  </kbd>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>关闭当前弹窗</span>
                  <kbd style={{ background: 'var(--bg-app)', border: '1px solid var(--border-default)', padding: '3px 9px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                    Esc
                  </kbd>
                </div>
              </div>
            </div>

            <div className="concept-box">
              <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                导出与备份
              </h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                点击右上角「导出」按钮，支持导出为：
              </p>
              <ul style={{ paddingLeft: '20px', marginTop: '6px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                <li><strong>Obsidian 笔记库 (.zip)</strong>：带双向维基链（<code>[[实体名]]</code>），直接解压放入 Obsidian 就能在星空图谱中浏览。</li>
                <li><strong>Markdown 设定集 (.md)</strong>：单篇长文，便于打印或发给朋友校对。</li>
                <li><strong>完整归档 (.zip)</strong>：完整数据快照，随时能在新设备还原。</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
