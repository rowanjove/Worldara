import React, { useState } from 'react';
import type { Claim, Entity, TimelineBranch, World } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { IconPlus, IconScale } from '../ui/Icons';

interface KnowledgeWorkspaceProps {
  world: World;
  claims: Claim[];
  branches: TimelineBranch[];
  entities: Entity[];
  onCreateClaim: (data: { predicateKey: string; value: string; claimKind: Claim['claimKind']; truthStatus: Claim['truthStatus']; subjectEntityId?: string; assertedByEntityId?: string }) => Promise<void>;
  onCreateBranch: (data: { name: string; status: TimelineBranch['status'] }) => Promise<void>;
  disabled?: boolean | undefined;
}

const CLAIM_KIND_CONFIG: Record<
  Claim['claimKind'],
  { label: string; desc: string; variant?: 'draft' | 'pending' | 'canon' | 'retconned' | 'archived' | 'accent' | 'neutral' }
> = {
  belief: { label: '主观信仰 / Belief', desc: '个人信仰或崇拜观念', variant: 'draft' },
  rumor: { label: '传闻流言 / Rumor', desc: '民间传言或未证实消息', variant: 'pending' },
  official_record: { label: '官方档案 / Official Record', desc: '政权或组织公开发布的记录', variant: 'canon' },
  secret: { label: '秘辛内幕 / Secret', desc: '隐藏的情报或不可告人的真相', variant: 'accent' },
  hypothesis: { label: '假说推测 / Hypothesis', desc: '学术猜想或逻辑推论', variant: 'neutral' },
  testimony: { label: '亲历证言 / Testimony', desc: '目击者或当事人的一手陈述', variant: 'pending' },
  prophecy: { label: '预言昭示 / Prophecy', desc: '先知神启或命运占卜', variant: 'accent' },
  legend: { label: '神话传说 / Legend', desc: '远古神话或口耳相传的史诗', variant: 'neutral' },
};

const TRUTH_STATUS_CONFIG: Record<
  Claim['truthStatus'],
  { label: string; desc: string }
> = {
  unknown: { label: '存疑未知 / Unknown', desc: '暂无确凿依据证明其真伪' },
  true: { label: '已证实·真 / True', desc: '符合客观世界规律与正典事实' },
  false: { label: '已证伪·假 / False', desc: '已被证实为谎言或谬误' },
  disputed: { label: '历史争议 / Disputed', desc: '多方说法冲突，存在学术或正统之争' },
  author_undecided: { label: '作者待定 / Undecided', desc: '创作者暂未裁定正史走向' },
};

const BRANCH_STATUS_CONFIG: Record<
  TimelineBranch['status'],
  { label: string; desc: string }
> = {
  sandbox: { label: '沙盒推演 / Sandbox', desc: '自由测试与推演草稿' },
  alternate: { label: '平行分支 / Alternate', desc: '严格分叉的 What-If 假设历史' },
  main: { label: '正典主线 / Main', desc: '权威正史主线' },
  archived: { label: '已归档 / Archived', desc: '封存的分支' },
};

export function KnowledgeWorkspace({
  claims,
  branches,
  entities,
  onCreateClaim,
  onCreateBranch,
  disabled,
}: KnowledgeWorkspaceProps) {
  const [tab, setTab] = useState<'claims' | 'branches'>('claims');
  const [claimOpen, setClaimOpen] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);
  const [predicateKey, setPredicateKey] = useState('');
  const [value, setValue] = useState('');
  const [claimKind, setClaimKind] = useState<Claim['claimKind']>('belief');
  const [truthStatus, setTruthStatus] = useState<Claim['truthStatus']>('unknown');
  const [subjectEntityId, setSubjectEntityId] = useState('');
  const [assertedByEntityId, setAssertedByEntityId] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchStatus, setBranchStatus] = useState<TimelineBranch['status']>('sandbox');
  const [saving, setSaving] = useState(false);

  async function submitClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!predicateKey.trim()) return;
    setSaving(true);
    try {
      await onCreateClaim({
        predicateKey: predicateKey.trim(),
        value: value.trim(),
        claimKind,
        truthStatus,
        ...(subjectEntityId ? { subjectEntityId } : {}),
        ...(assertedByEntityId ? { assertedByEntityId } : {}),
      });
      setPredicateKey('');
      setValue('');
      setClaimOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function submitBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!branchName.trim()) return;
    setSaving(true);
    try {
      await onCreateBranch({ name: branchName.trim(), status: branchStatus });
      setBranchName('');
      setBranchOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const entityName = (id?: string) => entities.find((entity) => entity.id === id)?.name ?? id ?? '—';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="panel-card" style={{ padding: '14px 18px', marginBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <IconScale size={16} style={{ color: 'var(--canon-gold)' }} />
              <h2 style={{ fontSize: '15px', fontWeight: 600 }}>主张与历史分支</h2>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
              Claim 记录谁宣称了什么；Branch 与作者 Revision 分开，表示世界内部的另一条历史。
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ display: 'flex', background: 'var(--bg-app)', borderRadius: 'var(--radius-md)', padding: '2px', border: '1px solid var(--border-subtle)' }}>
              <button
                className={`btn btn-sm ${tab === 'claims' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setTab('claims')}
                style={{ minWidth: '88px', justifyContent: 'center' }}
              >
                主张 ({claims.length})
              </button>
              <button
                className={`btn btn-sm ${tab === 'branches' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setTab('branches')}
                style={{ minWidth: '88px', justifyContent: 'center' }}
              >
                分支 ({branches.length})
              </button>
            </div>
            <div style={{ minWidth: '116px', display: 'flex', justifyContent: 'flex-end' }}>
              {tab === 'claims' ? (
                <Button variant="gold" onClick={() => setClaimOpen(true)} disabled={disabled} icon={<IconPlus size={13} />} style={{ width: '100%', justifyContent: 'center' }}>
                  记录主张
                </Button>
              ) : (
                <Button variant="gold" onClick={() => setBranchOpen(true)} disabled={disabled} icon={<IconPlus size={13} />} style={{ width: '100%', justifyContent: 'center' }}>
                  分叉时间线
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {tab === 'claims' ? (
        claims.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">尚无主张</div>
            <p className="empty-state-desc">主张不是正史事实。它可以是官方记录、谣言、秘密或作者未决事项。</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {claims.map((claim) => (
              <div key={claim.id} className="panel-card" style={{ marginBottom: 0, padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <strong>{claim.predicateKey}</strong>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{String(claim.value ?? '')}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '6px' }}>
                      主体 {entityName(claim.subjectEntityId)} · 宣称者 {entityName(claim.assertedByEntityId)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <Badge variant={CLAIM_KIND_CONFIG[claim.claimKind]?.variant ?? 'neutral'}>
                      {CLAIM_KIND_CONFIG[claim.claimKind]?.label ?? claim.claimKind}
                    </Badge>
                    <Badge variant={claim.truthStatus === 'true' ? 'canon' : claim.truthStatus === 'false' ? 'retconned' : 'pending'}>
                      {TRUTH_STATUS_CONFIG[claim.truthStatus]?.label ?? claim.truthStatus}
                    </Badge>
                    {claim.canonStatus && (
                      <Badge variant={claim.canonStatus}>
                        {claim.canonStatus === 'canon' ? '正典 / Canon' : claim.canonStatus === 'draft' ? '草稿 / Draft' : claim.canonStatus}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {branches.map((branch) => (
            <div key={branch.id} className="panel-card" style={{ marginBottom: 0, padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{branch.name}</strong>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                  {BRANCH_STATUS_CONFIG[branch.status]?.desc}
                </div>
              </div>
              <Badge variant={branch.status === 'main' ? 'canon' : branch.status === 'alternate' ? 'accent' : 'draft'}>
                {BRANCH_STATUS_CONFIG[branch.status]?.label ?? branch.status}
              </Badge>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={claimOpen} onClose={() => setClaimOpen(false)} title="记录主张 (Claim & Assertion)">
        <form onSubmit={submitClaim} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              谓词属性 (Predicate Key) <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input className="input" placeholder="例如：death_cause, lineage, hidden_talent..." value={predicateKey} onChange={(e) => setPredicateKey(e.target.value)} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              宣称内容与详情 (Value / Content)
            </label>
            <input className="input" placeholder="例如：在凛冬之役中战死、实为皇室私生子..." value={value} onChange={(e) => setValue(e.target.value)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                认识论属性 (Claim Kind)
              </label>
              <select className="input" value={claimKind} onChange={(e) => setClaimKind(e.target.value as Claim['claimKind'])}>
                <option value="belief">主观信仰 (belief) - 个人信仰或崇拜观念</option>
                <option value="rumor">传闻流言 (rumor) - 民间传言或未证实消息</option>
                <option value="official_record">官方档案 (official_record) - 政权公开发布记录</option>
                <option value="testimony">亲历证言 (testimony) - 目击者或当事人一手陈述</option>
                <option value="secret">秘辛内幕 (secret) - 隐秘真相或禁忌情报</option>
                <option value="hypothesis">假说推测 (hypothesis) - 学术推论与猜想</option>
                <option value="prophecy">预言昭示 (prophecy) - 先知神启或命运占卜</option>
                <option value="legend">神话传说 (legend) - 远古神话或口耳相传史诗</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                客观真实性 (Truth Status)
              </label>
              <select className="input" value={truthStatus} onChange={(e) => setTruthStatus(e.target.value as Claim['truthStatus'])}>
                <option value="unknown">未知存疑 (unknown) - 尚无确凿定论</option>
                <option value="true">已证实·真 (true) - 世界客观事实</option>
                <option value="false">已证伪·假 (false) - 谎言伪作或传讹</option>
                <option value="disputed">学术争议 (disputed) - 存疑争鸣状态</option>
                <option value="author_undecided">作者待定 (author_undecided) - 创作者暂未定裁</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                主体实体 (Subject Entity)
              </label>
              <select className="input" value={subjectEntityId} onChange={(e) => setSubjectEntityId(e.target.value)}>
                <option value="">主体实体（可选）</option>
                {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                宣称者 / 见证者 (Asserted By)
              </label>
              <select className="input" value={assertedByEntityId} onChange={(e) => setAssertedByEntityId(e.target.value)}>
                <option value="">宣称者（可选）</option>
                {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
            </div>
          </div>

          <Button type="submit" variant="gold" loading={saving} disabled={disabled} style={{ marginTop: '8px' }}>
            保存主张设定
          </Button>
        </form>
      </Modal>

      <Modal isOpen={branchOpen} onClose={() => setBranchOpen(false)} title="分叉时间线 (Timeline Branch)">
        <form onSubmit={submitBranch} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              分支时间线名称 <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input className="input" placeholder="例如：新星政变失败线、若摄政王未登基..." value={branchName} onChange={(e) => setBranchName(e.target.value)} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              分支性质
            </label>
            <select className="input" value={branchStatus} onChange={(e) => setBranchStatus(e.target.value as TimelineBranch['status'])}>
              <option value="sandbox">推演沙盒 (sandbox) - 创作者自由测试与草稿空间</option>
              <option value="alternate">平行分支 (alternate) - 严肃推演的 What-If 假设历史</option>
            </select>
          </div>

          <Button type="submit" variant="gold" loading={saving} disabled={disabled} style={{ marginTop: '4px' }}>
            创建分支
          </Button>
        </form>
      </Modal>
    </div>
  );
}
