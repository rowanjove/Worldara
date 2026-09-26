import type {
  World,
  Entity,
  EntityType,
  Relation,
  RelationType,
  WorldEvent,
  Work,
  WorldBibleExportOptions,
} from './types';

function getEntitySummary(e: Entity): string {
  if (e.subtitle && e.subtitle.trim()) return e.subtitle.trim();
  if (e.documentText && e.documentText.trim()) {
    const text = e.documentText.trim().replace(/[\r\n]+/g, ' ');
    return text.length > 100 ? `${text.slice(0, 100)}…` : text;
  }
  return '';
}

export function generateWorldBibleMarkdown(
  world: World,
  entities: Entity[],
  entityTypes: EntityType[],
  relations: Relation[],
  relationTypes: RelationType[],
  events: WorldEvent[],
  works: Work[] = [],
  options: WorldBibleExportOptions
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push('---');
  lines.push(`title: "${world.name}：正典设定集"`);
  lines.push(`slug: "${world.slug}"`);
  lines.push(`genre: "${world.genre}"`);
  lines.push(`version: "${options.versionLabel || 'v1.0.0 正典版'}"`);
  lines.push(`author: "${options.authorName || 'Worldara Codex'}"`);
  lines.push(`exportedAt: "${new Date().toISOString()}"`);
  lines.push('format: "worldara-world-bible-v1"');
  lines.push('---');
  lines.push('');


  // 封面与扉页
  lines.push(`# 《${world.name}》`);
  lines.push(`### 世界设定集（World Bible）`);
  lines.push('');
  lines.push(`> **题材**：${world.genre}  `);
  lines.push(`> **版本**：${options.versionLabel || 'v1.0.0'}  `);
  lines.push(`> **编纂**：${options.authorName || '正典团队'}  `);
  lines.push(`> **正典准则**：${(world.canonStrategy || 'strict') === 'strict' ? '严格准则 (Strict)' : '开放演变 (Dynamic)'}  `);
  lines.push(`> **导出日期**：${new Date().toLocaleDateString('zh-CN')}  `);
  lines.push('');
  lines.push('---');
  lines.push('');

  // 卷首语与世界观总览
  lines.push('## 世界观概述');
  lines.push('');
  lines.push(world.description ? world.description : '（暂无世界描述）');
  lines.push('');

  // 目录
  lines.push('## 目录');
  lines.push('');
  lines.push('- [世界观概述](#世界观概述)');
  lines.push('- [实体图鉴](#实体图鉴)');

  // 过滤实体
  const filteredEntities = entities.filter((e) => {
    if (!options.includeDrafts && (e.canonStatus === 'draft' || e.canonStatus === 'pending')) {
      return false;
    }
    return true;
  });

  // 按实体类型分组
  const typeMap = new Map<string, EntityType>();
  for (const t of entityTypes) {
    typeMap.set(t.id, t);
  }

  const entitiesByType = new Map<string, Entity[]>();
  for (const entity of filteredEntities) {
    const typeKey = typeMap.get(entity.typeId)?.label || typeMap.get(entity.typeId)?.typeKey || '未分类实体';
    if (!entitiesByType.has(typeKey)) {
      entitiesByType.set(typeKey, []);
    }
    entitiesByType.get(typeKey)!.push(entity);
  }

  for (const typeName of entitiesByType.keys()) {
    lines.push(`  - [${typeName}](#${encodeURIComponent(typeName.toLowerCase())})`);
  }

  if (options.includeTimeline && events.length > 0) {
    lines.push('- [大事编年](#大事编年)');
  }
  if (options.includeManuscripts && works.length > 0) {
    lines.push('- [作品与手稿](#作品与手稿)');
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  // 第一卷：正典实体图鉴
  lines.push('## 实体图鉴');
  lines.push('');

  for (const [typeName, typeEntities] of entitiesByType.entries()) {
    lines.push(`### <a id="${encodeURIComponent(typeName.toLowerCase())}"></a>${typeName}（${typeEntities.length} 项）`);
    lines.push('');

    for (const entity of typeEntities) {
      const canonBadge =
        entity.canonStatus === 'canon'
          ? '【正典】'
          : entity.canonStatus === 'pending'
          ? '【待审】'
          : entity.canonStatus === 'retconned'
          ? '【已修订】'
          : '【草稿】';

      lines.push(`#### ${entity.name} \`${canonBadge}\``);
      lines.push('');
      lines.push(`- **标识**：\`${entity.id}\``);
      if (entity.tags && entity.tags.length > 0) {
        lines.push(`- **标签**：${entity.tags.join('、')}`);
      }
      lines.push(`- **状态**：${entity.canonStatus}`);
      lines.push('');


      // 描述正文
      const summary = getEntitySummary(entity);
      if (summary) {
        lines.push(`> ${summary}`);
        lines.push('');
      }

      if (entity.documentText && entity.documentText.trim()) {
        lines.push('**设定详述**：');
        lines.push('');
        lines.push(entity.documentText.trim());
        lines.push('');
      }

      // 关系网络
      if (options.includeRelations) {
        const entityRelations = relations.filter(
          (r) => r.sourceEntityId === entity.id || r.targetEntityId === entity.id
        );
        if (entityRelations.length > 0) {
          lines.push('**关联关系**：');
          for (const rel of entityRelations) {
            const isSource = rel.sourceEntityId === entity.id;
            const targetId = isSource ? rel.targetEntityId : rel.sourceEntityId;
            const otherEntity = entities.find((e) => e.id === targetId);
            const otherName = otherEntity?.name || targetId;
            const rType = relationTypes.find((t) => t.id === rel.relationTypeId)?.forwardLabel || rel.relationTypeId;
            
            if (isSource) {
              lines.push(`- → **${otherName}**（${rType}）${rel.description ? `: ${rel.description}` : ''}`);
            } else {
              lines.push(`- ← **${otherName}**（${rType}）${rel.description ? `: ${rel.description}` : ''}`);
            }
          }
          lines.push('');
        }
      }

      lines.push('---');
      lines.push('');
    }
  }

  // 大事编年
  if (options.includeTimeline && events.length > 0) {
    lines.push('## 大事编年');
    lines.push('');
    lines.push('按时间顺序排列的历史事件：');
    lines.push('');

    // 按 startTick 排序
    const sortedEvents = [...events].sort((a, b) => {
      const ta = BigInt(a.startTick || '0');
      const tb = BigInt(b.startTick || '0');
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    });

    lines.push('| 时间刻 (Tick) | 事件名称 | 类型 | 状态 | 概述 |');
    lines.push('| :--- | :--- | :--- | :--- | :--- |');

    for (const ev of sortedEvents) {
      const typeLabel = ev.eventType || '事件';
      const desc = (ev.description || '—').replace(/\n+/g, ' ');
      lines.push(`| \`${ev.startTick}\` | **${ev.name}** | ${typeLabel} | ${ev.canonStatus || 'canon'} | ${desc} |`);
    }

    lines.push('');
    lines.push('---');
    lines.push('');
  }

  // 叙事作品与手稿
  if (options.includeManuscripts && works.length > 0) {
    lines.push('## 作品与手稿');
    lines.push('');
    for (const work of works) {
      lines.push(`### 《${work.title}》`);
      lines.push(`- **类型**：${work.type || '文学正文'}`);
      lines.push(`- **标识**：\`${work.id}\``);
      lines.push('');
    }
    lines.push('---');
    lines.push('');
  }

  // 版权说明
  lines.push('## 版权说明');
  lines.push('');
  lines.push(`本设定集由 Worldara 导出生成。`);
  lines.push(`版权所有 © ${new Date().getFullYear()} ${options.authorName || world.name}。保留所有权利。`);
  lines.push('');

  return lines.join('\n');
}


export function generateWorldBiblePrintHtml(
  world: World,
  entities: Entity[],
  entityTypes: EntityType[],
  relations: Relation[],
  relationTypes: RelationType[],
  events: WorldEvent[],
  works: Work[] = [],
  options: WorldBibleExportOptions
): string {
  // 生成过滤后的实体与分类
  const filteredEntities = entities.filter((e) => {
    if (!options.includeDrafts && (e.canonStatus === 'draft' || e.canonStatus === 'pending')) {
      return false;
    }
    return true;
  });

  const typeMap = new Map<string, EntityType>();
  for (const t of entityTypes) {
    typeMap.set(t.id, t);
  }

  const entitiesByType = new Map<string, Entity[]>();
  for (const entity of filteredEntities) {
    const typeName = typeMap.get(entity.typeId)?.label || typeMap.get(entity.typeId)?.typeKey || '未分类实体';
    if (!entitiesByType.has(typeName)) {
      entitiesByType.set(typeName, []);
    }
    entitiesByType.get(typeName)!.push(entity);
  }


  const sortedEvents = [...events].sort((a, b) => {
    const ta = BigInt(a.startTick || '0');
    const tb = BigInt(b.startTick || '0');
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  });

  const title = `${world.name} · 设定集`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  <style>
    @media print {
      @page {
        size: A4;
        margin: 20mm 18mm 22mm 18mm;
        @bottom-center {
          content: counter(page);
          font-family: 'Georgia', serif;
          font-size: 9pt;
          color: #888;
        }
      }
      body {
        background: #fff !important;
        color: #111 !important;
      }
      .no-print {
        display: none !important;
      }
      .page-break {
        page-break-before: always;
      }
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: "Noto Serif SC", "Songti SC", "SimSun", "Georgia", serif;
      background-color: #faf8f5;
      color: #2c2825;
      line-height: 1.75;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }

    .toolbar-header {
      position: sticky;
      top: 0;
      background: #231f1d;
      color: #f3e6d0;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 2px 10px rgba(0,0,0,0.15);
      z-index: 100;
    }

    .btn-print {
      background: #c99846;
      color: #fff;
      border: none;
      padding: 8px 18px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
    }
    .btn-print:hover {
      background: #dfa94e;
    }

    .book-container {
      max-width: 860px;
      margin: 40px auto;
      background: #fff;
      padding: 60px 80px;
      box-shadow: 0 4px 30px rgba(0,0,0,0.06);
      border: 1px solid #ebdccb;
      border-radius: 4px;
    }

    .book-cover {
      text-align: center;
      padding: 100px 20px 80px;
      border-bottom: 2px solid #d4af37;
      margin-bottom: 50px;
    }

    .book-title {
      font-size: 38px;
      font-weight: 800;
      color: #1a1614;
      letter-spacing: 0.08em;
      margin: 0 0 16px;
    }

    .book-subtitle {
      font-size: 18px;
      color: #8c6d3b;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      margin-bottom: 40px;
    }

    .book-meta {
      font-size: 14px;
      color: #665f57;
      line-height: 2;
    }

    .section-title {
      font-size: 26px;
      color: #1a1614;
      border-bottom: 1px solid #d9c8b4;
      padding-bottom: 8px;
      margin-top: 50px;
      margin-bottom: 24px;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .entity-type-group {
      margin-top: 36px;
    }

    .entity-type-header {
      font-size: 20px;
      font-weight: 700;
      color: #6a4e23;
      border-left: 4px solid #c99846;
      padding-left: 12px;
      margin-bottom: 20px;
    }

    .entity-card {
      border: 1px solid #efe6da;
      border-radius: 6px;
      padding: 20px 24px;
      margin-bottom: 20px;
      background: #fdfbf9;
      page-break-inside: avoid;
    }

    .entity-card-title {
      font-size: 18px;
      font-weight: 700;
      color: #211c19;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .badge-canon {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 12px;
      background: #faecd8;
      color: #946312;
      border: 1px solid #e8cd9c;
      font-family: sans-serif;
      font-weight: 600;
    }

    .entity-summary {
      font-size: 14px;
      color: #594f47;
      font-style: italic;
      border-left: 3px solid #d4af37;
      padding-left: 12px;
      margin: 12px 0;
    }

    .entity-content {
      font-size: 14px;
      color: #332d29;
      white-space: pre-wrap;
      line-height: 1.8;
      margin-top: 12px;
    }

    .relations-list {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px dashed #e6dbcb;
      font-size: 13px;
      color: #63574c;
    }

    table.chronicle-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-top: 20px;
    }
    table.chronicle-table th, table.chronicle-table td {
      border: 1px solid #e8decb;
      padding: 10px 12px;
      text-align: left;
    }
    table.chronicle-table th {
      background-color: #f7f2ea;
      color: #4a3d31;
      font-weight: 700;
    }
    table.chronicle-table tr:nth-child(even) {
      background-color: #fdfaf6;
    }

    .footer-colophon {
      margin-top: 80px;
      padding-top: 30px;
      border-top: 1px solid #e8decb;
      text-align: center;
      font-size: 12px;
      color: #9e9185;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>
  <div class="toolbar-header no-print">
    <div style="font-weight: 600; font-size: 15px;">
      ${escapeHtml(world.name)} · 设定集排版预览
    </div>
    <div style="display: flex; gap: 12px; align-items: center;">
      <span style="font-size: 12px; color: #bbb;">支持另存为 PDF 或直接打印</span>
      <button class="btn-print" onclick="window.print()">
        打印 / 另存为 PDF
      </button>
    </div>
  </div>

  <div class="book-container">
    <!-- 封面 -->
    <div class="book-cover">
      <div class="book-title">${escapeHtml(world.name)}</div>
      <div class="book-subtitle">WORLD BIBLE · 设定总览</div>
      <div class="book-meta">
        <div><strong>题材分类：</strong> ${escapeHtml(world.genre)}</div>
        <div><strong>正典策略：</strong> ${(world.canonStrategy || 'strict') === 'strict' ? '严谨正典体系 (Strict)' : '动态演化设定 (Dynamic)'}</div>
        <div><strong>设定集版本：</strong> ${escapeHtml(options.versionLabel || 'v1.0.0')}</div>
        <div><strong>作者 / 团队：</strong> ${escapeHtml(options.authorName || world.name)}</div>
        <div><strong>导出日期：</strong> ${new Date().toLocaleDateString('zh-CN')}</div>
      </div>
    </div>

    <!-- 序言 -->
    <div class="section-title">
      <span>世界概述</span>
    </div>
    <div style="font-size: 15px; line-height: 1.9; color: #3d352e;">
      ${escapeHtml(world.description || '（暂无世界概述）')}
    </div>

    <!-- 第一卷：实体图鉴 -->
    <div class="page-break"></div>
    <div class="section-title">
      <span>实体设定</span>
    </div>

    ${Array.from(entitiesByType.entries()).map(([typeName, list]) => `
      <div class="entity-type-group">
        <div class="entity-type-header">${escapeHtml(typeName)}（收录 ${list.length} 条）</div>
        ${list.map((ent) => {
          const entRels = options.includeRelations
            ? relations.filter((r) => r.sourceEntityId === ent.id || r.targetEntityId === ent.id)
            : [];
          const summary = getEntitySummary(ent);
          return `
            <div class="entity-card">
              <div class="entity-card-title">
                <span>${escapeHtml(ent.name)}</span>
                <span class="badge-canon">${escapeHtml(ent.canonStatus)}</span>
              </div>
              ${ent.tags && ent.tags.length > 0 ? `<div style="font-size: 12px; color: #887; margin-bottom: 6px;">标签 / 别名：${escapeHtml(ent.tags.join(' / '))}</div>` : ''}
              ${summary ? `<div class="entity-summary">${escapeHtml(summary)}</div>` : ''}
              ${ent.documentText ? `<div class="entity-content">${escapeHtml(ent.documentText)}</div>` : ''}
              ${entRels.length > 0 ? `
                <div class="relations-list">
                  <strong>关联关系：</strong>
                  <ul style="margin: 4px 0 0 16px; padding: 0;">
                    ${entRels.map((r) => {
                      const isSource = r.sourceEntityId === ent.id;
                      const otherId = isSource ? r.targetEntityId : r.sourceEntityId;
                      const other = entities.find((e) => e.id === otherId);
                      const rType = relationTypes.find((t) => t.id === r.relationTypeId)?.forwardLabel || r.relationTypeId;
                      return `<li>${isSource ? '→' : '←'} <strong>${escapeHtml(other?.name || otherId)}</strong>：<em>${escapeHtml(rType)}</em> ${r.description ? `(${escapeHtml(r.description)})` : ''}</li>`;
                    }).join('')}
                  </ul>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `).join('')}


    <!-- 第二卷：大事年表 -->
    ${options.includeTimeline && sortedEvents.length > 0 ? `
      <div class="page-break"></div>
      <div class="section-title">
        <span>历史大事编年</span>
      </div>
      <table class="chronicle-table">
        <thead>
          <tr>
            <th style="width: 100px;">时间刻 (Tick)</th>
            <th style="width: 160px;">事件名称</th>
            <th style="width: 100px;">类型</th>
            <th>概述</th>
          </tr>
        </thead>
        <tbody>
          ${sortedEvents.map((ev) => `
            <tr>
              <td><code>${escapeHtml(ev.startTick)}</code></td>
              <td><strong>${escapeHtml(ev.name)}</strong></td>
              <td>${escapeHtml(ev.eventType || '事件')}</td>
              <td>${escapeHtml(ev.description || '—')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}

    <!-- 第三卷：叙事手稿 -->
    ${options.includeManuscripts && works.length > 0 ? `
      <div class="page-break"></div>
      <div class="section-title">
        <span>作品与手稿</span>
      </div>
      <div style="font-size: 14px;">
        ${works.map((w) => `
          <div style="margin-bottom: 18px; padding: 14px; border: 1px solid #eed; border-radius: 4px; background: #fffefb;">
            <div style="font-size: 16px; font-weight: 700; color: #222;">《${escapeHtml(w.title)}》</div>
            <div style="font-size: 12px; color: #777; margin-top: 4px;">类别：${escapeHtml(w.type || '文学正文')} · 编号：${escapeHtml(w.id)}</div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <!-- 版权与结语 -->
    <div class="footer-colophon">
      <div>本设定集由 <strong>Worldara</strong> 导出生成</div>
      <div style="margin-top: 4px;">版权所有 © ${new Date().getFullYear()} ${escapeHtml(options.authorName || world.name)} · 保留所有权利</div>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
