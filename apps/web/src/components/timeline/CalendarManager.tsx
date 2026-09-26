'use client';

import React, { useEffect, useState, useMemo } from 'react';
import type { CalendarDefinition, CalendarRecord, CalendarVersion, ConvertedWorldDate, World } from '../../lib/types';
import { api } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { IconClock, IconPlus, IconCalendar } from '../ui/Icons';

interface CalendarManagerProps {
  world: World;
  onRefreshWorld?: (() => Promise<void>) | undefined;
  disabled?: boolean | undefined;
}

export function CalendarManager({ world, onRefreshWorld, disabled }: CalendarManagerProps) {
  const [calendars, setCalendars] = useState<CalendarRecord[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('');
  const [versions, setVersions] = useState<CalendarVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  // 换算器状态
  const [calcTick, setCalcTick] = useState<string>(String(world.currentTick));
  const [convertedDate, setConvertedDate] = useState<ConvertedWorldDate | null>(null);
  const [converting, setConverting] = useState(false);

  const [inputYear, setInputYear] = useState<number>(1);
  const [inputMonth, setInputMonth] = useState<number>(1);
  const [inputDay, setInputDay] = useState<number>(1);
  const [convertedTick, setConvertedTick] = useState<string | null>(null);
  const [convertingDate, setConvertingDate] = useState(false);

  // 新建历法弹窗
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [calendarName, setCalendarName] = useState('');
  const [templateType, setTemplateType] = useState<'standard' | 'four_seasons' | 'lunar'>('standard');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 加载历法列表
  const loadCalendars = async () => {
    setLoading(true);
    try {
      const list = await api.listCalendars(world.id);
      setCalendars(list);
      if (list.length > 0) {
        setSelectedCalendarId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0]!.id));
      }
    } catch (err) {
      console.error('加载历法列表失败', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCalendars();
  }, [world.id]);

  // 加载选中历法的版本列表
  useEffect(() => {
    if (!selectedCalendarId) {
      setVersions([]);
      setSelectedVersionId('');
      return;
    }
    void api.listCalendarVersions(world.id, selectedCalendarId).then((vList) => {
      setVersions(vList);
      if (vList.length > 0) {
        setSelectedVersionId((prev) => (prev && vList.some((v) => v.id === prev) ? prev : vList[vList.length - 1]!.id));
      }
    }).catch(() => setVersions([]));
  }, [world.id, selectedCalendarId]);

  const activeVersion = useMemo(() => {
    return versions.find((v) => v.id === selectedVersionId) ?? versions[0];
  }, [versions, selectedVersionId]);

  // 执行 Tick -> 历法日期转换
  const handleConvertTick = async () => {
    if (!activeVersion || !calcTick.trim() || !/^-?\d+$/.test(calcTick.trim())) return;
    setConverting(true);
    try {
      const result = await api.convertCalendar(world.id, {
        calendarVersionId: activeVersion.id,
        tick: calcTick.trim(),
      });
      setConvertedDate(result);
    } catch (err) {
      alert(err instanceof Error ? err.message : '换算失败');
    } finally {
      setConverting(false);
    }
  };

  // 执行 历法日期 -> Tick 转换
  const handleConvertDate = async () => {
    if (!activeVersion) return;
    setConvertingDate(true);
    try {
      const result = await api.convertCalendar(world.id, {
        calendarVersionId: activeVersion.id,
        date: { year: Number(inputYear), month: Number(inputMonth), day: Number(inputDay) },
      });
      if (result.tick !== undefined) {
        setConvertedTick(result.tick);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '换算失败');
    } finally {
      setConvertingDate(false);
    }
  };

  // 设为默认历法版本
  const handleSetDefault = async (version: CalendarVersion) => {
    try {
      await api.setDefaultCalendarVersion(world.id, selectedCalendarId, version.id, String(world.revision));
      if (onRefreshWorld) await onRefreshWorld();
      alert(`已将历法「${activeVersion?.definition.name ?? '未知'}」版本 v${version.version} 设为世界正典默认历法`);
    } catch (err) {
      alert(err instanceof Error ? err.message : '设置默认历法失败');
    }
  };

  // 创建历法模板
  const handleCreateCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calendarName.trim()) {
      setErrorMsg('请输入历法名称');
      return;
    }

    let definition: CalendarDefinition;
    const safeId = calendarName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_') || 'cal';

    if (templateType === 'standard') {
      definition = {
        id: `${safeId}_standard`,
        name: calendarName.trim(),
        yearZero: 1,
        daysPerWeek: 7,
        weekdays: ['日', '一', '二', '三', '四', '五', '六'],
        months: [
          { id: 'm1', name: '一月 (初阳月)', days: 31 },
          { id: 'm2', name: '二月 (融雪月)', days: 28 },
          { id: 'm3', name: '三月 (青芽月)', days: 31 },
          { id: 'm4', name: '四月 (繁花月)', days: 30 },
          { id: 'm5', name: '五月 (暖风月)', days: 31 },
          { id: 'm6', name: '六月 (盛夏月)', days: 30 },
          { id: 'm7', name: '七月 (炎阳月)', days: 31 },
          { id: 'm8', name: '八月 (丰穗月)', days: 31 },
          { id: 'm9', name: '九月 (金秋月)', days: 30 },
          { id: 'm10', name: '十月 (落枫月)', days: 31 },
          { id: 'm11', name: '十一月 (初霜月)', days: 30 },
          { id: 'm12', name: '十二月 (凛冬月)', days: 31 },
        ],
        eras: [
          { id: 'era_origin', name: '创世纪元', abbreviation: 'OE', startTick: '0' },
          { id: 'era_empire', name: '帝国新纪元', abbreviation: 'IE', startTick: '36500' },
        ],
        leapRule: { everyYears: 4, extraDays: 1, monthId: 'm2' },
      };
    } else if (templateType === 'four_seasons') {
      definition = {
        id: `${safeId}_seasons`,
        name: calendarName.trim(),
        yearZero: 1,
        daysPerWeek: 6,
        weekdays: ['光曜', '水曜', '火曜', '木曜', '金曜', '土曜'],
        months: [
          { id: 's1', name: '春启月', days: 30 },
          { id: 's2', name: '春盛月', days: 30 },
          { id: 's3', name: '春收月', days: 30 },
          { id: 's4', name: '夏始月', days: 30 },
          { id: 's5', name: '夏极月', days: 30 },
          { id: 's6', name: '夏末月', days: 30 },
          { id: 's7', name: '秋初月', days: 30 },
          { id: 's8', name: '秋分月', days: 30 },
          { id: 's9', name: '秋藏月', days: 30 },
          { id: 's10', name: '冬临月', days: 30 },
          { id: 's11', name: '冬至月', days: 30 },
          { id: 's12', name: '岁暮月', days: 30 },
        ],
        eras: [{ id: 'era_cycle', name: '轮回纪元', abbreviation: 'CE', startTick: '0' }],
      };
    } else {
      definition = {
        id: `${safeId}_lunar`,
        name: calendarName.trim(),
        yearZero: 1,
        daysPerWeek: 7,
        weekdays: ['朔日', '上弦', '盈凸', '望日', '下弦', '残月', '晦日'],
        months: [
          { id: 'lm1', name: '正月', days: 29 },
          { id: 'lm2', name: '二月', days: 30 },
          { id: 'lm3', name: '三月', days: 29 },
          { id: 'lm4', name: '四月', days: 30 },
          { id: 'lm5', name: '五月', days: 29 },
          { id: 'lm6', name: '六月', days: 30 },
          { id: 'lm7', name: '七月', days: 29 },
          { id: 'lm8', name: '八月', days: 30 },
          { id: 'lm9', name: '九月', days: 29 },
          { id: 'lm10', name: '十月', days: 30 },
          { id: 'lm11', name: '十一月', days: 29 },
          { id: 'lm12', name: '腊月', days: 30 },
        ],
        eras: [{ id: 'era_moon', name: '月相太阴纪', abbreviation: 'ME', startTick: '0' }],
      };
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await api.createCalendar(world.id, String(world.revision), {
        name: calendarName.trim(),
        definition,
      });
      setCreateModalOpen(false);
      await loadCalendars();
      setSelectedCalendarId(res.calendar.id);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : '创建历法失败');
    } finally {
      setSaving(false);
    }
  };

  const totalDaysInYear = useMemo(() => {
    if (!activeVersion?.definition.months) return 0;
    return activeVersion.definition.months.reduce((sum, m) => sum + m.days, 0);
  }, [activeVersion]);

  return (
    <div className="space-y-6">
      {/* 顶部指标与状态 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col justify-between">
          <span className="text-xs text-[var(--text-tertiary)] font-medium">世界注册历法</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-[var(--text-primary)]">{calendars.length}</span>
            <span className="text-xs text-[var(--text-tertiary)]">套历法体系</span>
          </div>
        </div>

        <div className="bg-[var(--surface-primary)] border border-amber-500/20 bg-amber-500/5 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-xs text-amber-400 font-medium">当前正典默认历法</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-base font-bold text-[var(--text-primary)] truncate">
              {calendars.find((c) => c.defaultVersionId === world.defaultCalendarVersionId)?.name ?? '未设正典历法'}
            </span>
          </div>
        </div>

        <div className="bg-[var(--surface-primary)] border border-emerald-500/20 bg-emerald-500/5 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-xs text-emerald-400 font-medium">基准时间刻度 (Current Tick)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">Tick {world.currentTick}</span>
          </div>
        </div>
      </div>

      {/* 控制栏与历法切换 */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-primary)] p-3 rounded-xl border border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-tertiary)]">选择历法:</span>
          {calendars.length > 0 ? (
            <select
              value={selectedCalendarId}
              onChange={(e) => setSelectedCalendarId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium"
            >
              {calendars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.defaultVersionId === world.defaultCalendarVersionId ? '（默认）' : ''}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-[var(--text-tertiary)]">暂无历法</span>
          )}

          {versions.length > 1 && (
            <select
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-mono"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version} ({new Date(v.createdAt).toLocaleDateString()})
                </option>
              ))}
            </select>
          )}
        </div>

        <Button onClick={() => setCreateModalOpen(true)} size="sm" disabled={disabled} className="flex items-center gap-1.5">
          <IconPlus size={14} />
          <span>定义新世界历法</span>
        </Button>
      </div>

      {/* 历法主体内容 */}
      {loading ? (
        <div className="py-12 text-center text-xs text-[var(--text-tertiary)] animate-pulse">正在加载历法数据...</div>
      ) : !activeVersion ? (
        <div className="py-16 text-center border border-dashed border-[var(--border-subtle)] rounded-2xl p-8 bg-[var(--surface-primary)]/50">
          <div className="flex justify-center mb-3">
            <IconCalendar size={28} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">尚未配置专属世界历法</h3>
          <p className="text-xs text-[var(--text-tertiary)] max-w-sm mx-auto mt-1">
            配置历法后，事件、章节与场景的时间刻度可换算为纪元、年份、月份与日期显示。
          </p>
          <div className="mt-4">
            <Button size="sm" onClick={() => setCreateModalOpen(true)} disabled={disabled}>
              创建第一套历法体系
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧两列：历法参数与结构 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 历法基础卡片 */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-5 rounded-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {activeVersion.definition.name}
                    </h3>
                    <Badge variant="neutral" size="sm">
                      版本 v{activeVersion.version}
                    </Badge>
                    {activeVersion.id === world.defaultCalendarVersionId && (
                      <Badge variant="canon" size="sm">
                        默认历法
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)] mt-1">
                    代码标识: <code className="font-mono text-[var(--text-secondary)]">{activeVersion.definition.id}</code> · 全年平年共{' '}
                    <strong className="text-[var(--text-primary)]">{totalDaysInYear}</strong> 天 · 每周{' '}
                    <strong className="text-[var(--text-primary)]">{activeVersion.definition.daysPerWeek}</strong> 天
                  </p>
                </div>

                {activeVersion.id !== world.defaultCalendarVersionId && (
                  <Button
                    size="sm"
                    variant="gold"
                    onClick={() => handleSetDefault(activeVersion)}
                    disabled={disabled}
                    className="text-xs"
                  >
                    设为正典默认历法
                  </Button>
                )}
              </div>

              {/* 星期排布 */}
              {activeVersion.definition.weekdays && activeVersion.definition.weekdays.length > 0 && (
                <div className="p-3 bg-[var(--surface-secondary)] rounded-lg border border-[var(--border-subtle)] text-xs">
                  <span className="text-[var(--text-tertiary)] font-medium">曜周期 (星期循环): </span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {activeVersion.definition.weekdays.map((w, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-[var(--surface-primary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-mono text-[11px]"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 月份分布网格 */}
              <div>
                <span className="text-xs font-semibold text-[var(--text-secondary)] block mb-2">
                  年度月份序数表 ({activeVersion.definition.months.length} 个月份)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {activeVersion.definition.months.map((m, idx) => (
                    <div
                      key={m.id}
                      className="p-2.5 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
                        <span>#{idx + 1}</span>
                        <span className="font-mono">{m.days} 天</span>
                      </div>
                      <div className="font-medium text-xs text-[var(--text-primary)] mt-1 truncate">{m.name}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 纪元年号体系 */}
              {activeVersion.definition.eras && activeVersion.definition.eras.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-[var(--text-secondary)] block mb-2">
                    纪元与年号序列 (Eras)
                  </span>
                  <div className="space-y-1.5">
                    {activeVersion.definition.eras.map((era) => (
                      <div
                        key={era.id}
                        className="p-2.5 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-mono">
                            {era.abbreviation}
                          </span>
                          <span className="font-semibold text-[var(--text-primary)]">{era.name}</span>
                        </div>
                        <div className="text-[var(--text-tertiary)] font-mono text-[11px]">
                          起: Tick {String(era.startTick)} {era.endTick !== undefined ? `~ 讫: Tick ${String(era.endTick)}` : '(持续中)'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 右侧列：时空与历法双向即时换算器 */}
          <div className="space-y-6">
            <div className="bg-[var(--surface-primary)] border border-[var(--border-subtle)] p-5 rounded-xl space-y-5">
              <div className="flex items-center gap-2">
                <IconClock size={16} className="text-amber-400" />
                <h4 className="font-bold text-sm text-[var(--text-primary)]">时空双向换算器</h4>
              </div>

              {/* Tick -> 日期 */}
              <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  时间刻 (Tick) 转换为世界日期
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="输入任意 Tick 数字"
                    value={calcTick}
                    onChange={(e) => setCalcTick(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                  <Button size="sm" onClick={handleConvertTick} disabled={converting} className="text-xs">
                    {converting ? '换算中...' : '转换'}
                  </Button>
                </div>

                {convertedDate && (
                  <div className="mt-2.5 p-3 rounded-lg bg-emerald-950/20 border border-emerald-800/40 text-xs">
                    <span className="text-emerald-400 font-semibold block text-sm">
                      {convertedDate.display || '换算成功'}
                    </span>
                    <div className="mt-1 text-[11px] text-[var(--text-tertiary)] font-mono">
                      第 {convertedDate.year} 年 · 第 {convertedDate.month} 月 · 第 {convertedDate.day} 日
                    </div>
                  </div>
                )}
              </div>

              {/* 日期 -> Tick */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  指定历法日期求时间刻 (Tick)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <span className="text-[10px] text-[var(--text-tertiary)] block mb-0.5">年份</span>
                    <input
                      type="number"
                      value={inputYear}
                      onChange={(e) => setInputYear(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-tertiary)] block mb-0.5">月份</span>
                    <input
                      type="number"
                      min={1}
                      max={activeVersion.definition.months.length || 12}
                      value={inputMonth}
                      onChange={(e) => setInputMonth(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-tertiary)] block mb-0.5">日</span>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={inputDay}
                      onChange={(e) => setInputDay(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <Button size="sm" onClick={handleConvertDate} disabled={convertingDate} className="w-full text-xs">
                    {convertingDate ? '计算中...' : '逆向求算全局 Tick'}
                  </Button>
                </div>

                {convertedTick !== null && (
                  <div className="mt-2 p-3 rounded-lg bg-indigo-950/20 border border-indigo-800/40 text-xs">
                    <span className="text-[var(--text-tertiary)] block text-[11px]">计算得到的全局时间刻:</span>
                    <span className="text-base font-bold font-mono text-indigo-300 mt-0.5 block">
                      Tick {convertedTick}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 创建历法弹窗 */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="定制世界专属历法体系"
      >
        <form onSubmit={handleCreateCalendar} className="space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              历法全称 <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="例如：新星帝国太阳历、太初神授历、灰烬纪元天体历..."
              value={calendarName}
              onChange={(e) => setCalendarName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              历法预设模板
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTemplateType('standard')}
                className={`p-3 rounded-lg border text-left transition-all text-xs ${
                  templateType === 'standard'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)] font-medium'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="font-semibold">标准太阳历</div>
                <div className="text-[11px] text-[var(--text-tertiary)] mt-1">12个月，365天，每4年闰一天</div>
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('four_seasons')}
                className={`p-3 rounded-lg border text-left transition-all text-xs ${
                  templateType === 'four_seasons'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)] font-medium'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="font-semibold">四季轮转历</div>
                <div className="text-[11px] text-[var(--text-tertiary)] mt-1">4大季共12月，每月整30天，六曜周</div>
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('lunar')}
                className={`p-3 rounded-lg border text-left transition-all text-xs ${
                  templateType === 'lunar'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)] font-medium'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="font-semibold">月相太阴历</div>
                <div className="text-[11px] text-[var(--text-tertiary)] mt-1">大小月交替（29/30天），七相周</div>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" size="sm" type="button" onClick={() => setCreateModalOpen(false)}>
              取消
            </Button>
            <Button size="sm" type="submit" disabled={saving}>
              {saving ? '创建中...' : '立即启用该历法'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
