// scripts/capture-screenshots.mjs
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const chromePaths = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

const executablePath = chromePaths.find(p => fs.existsSync(p));
if (!executablePath) {
  throw new Error('No Chrome or Edge browser found on this machine!');
}

console.log('Using browser executable:', executablePath);

const SCREENSHOT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const tabs = [
  { file: '01-overview.png', match: ['概览', '总览', 'Overview', '世界概览'] },
  { file: '02-entities.png', match: ['实体', 'Entities', '实体档案'] },
  { file: '03-graph.png', match: ['图谱', '关系', 'Graph', '关系图谱'] },
  { file: '04-timeline.png', match: ['编年史', '时间线', 'Timeline'] },
  { file: '05-map.png', match: ['地图', 'Map', '世界地图'] },
  { file: '06-canon.png', match: ['正典', '校验', 'Canon', '正典校验'] },
  { file: '07-knowledge.png', match: ['主张', '分支', '知识', 'Knowledge', '主张分支'] },
  { file: '08-manuscript.png', match: ['手稿', '作品', '场景', 'Manuscript'] },
  { file: '09-proposals.png', match: ['提案', '构思', 'AI', 'Proposals'] },
  { file: '10-schema.png', match: ['类型', '规则', 'Schema'] },
  { file: '11-settings.png', match: ['设置', '偏好', 'Settings'] },
];

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--hide-scrollbars'],
  });

  const page = await browser.newPage();
  console.log('Navigating to http://localhost:3000 ...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle2', timeout: 30000 });
  await sleep(3000);

  // 确保选中 The Amber Coast 世界
  console.log('Selecting Amber Coast world if available...');
  await page.evaluate(() => {
    const select = document.querySelector('.sidebar-world-selector select');
    if (select) {
      const options = Array.from(select.options);
      const amberOpt = options.find(o => o.text.includes('Amber Coast') || o.text.includes('琥珀之滨'));
      if (amberOpt && select.value !== amberOpt.value) {
        select.value = amberOpt.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  });
  await sleep(2000);

  for (let i = 0; i < tabs.length; i++) {
    const { file, match } = tabs[i];
    console.log(`[${i + 1}/${tabs.length}] Capturing ${file} for tab:`, match[0]);

    const clicked = await page.evaluate((matchTexts) => {
      const navButtons = Array.from(document.querySelectorAll('.nav-item, .sidebar-nav button'));
      for (const btn of navButtons) {
        const text = btn.innerText || btn.textContent || '';
        const title = btn.getAttribute('title') || '';
        if (matchTexts.some(m => text.includes(m) || title.includes(m))) {
          btn.click();
          return true;
        }
      }
      return false;
    }, match);

    console.log(`  Clicked tab button: ${clicked}`);
    await sleep(2500);

    const outPath = path.join(SCREENSHOT_DIR, file);
    await page.screenshot({ path: outPath, type: 'png' });
    console.log(`  Saved to ${outPath}`);
  }

  await browser.close();
  console.log('✨ All 11 screenshots successfully captured and updated!');
}

main().catch(err => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
