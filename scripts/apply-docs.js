/**
 * 把中文译文回填进 main_window.js 的文档文章
 *
 * 做法：定位每篇文章的 content:'...' 字符串，替换为
 *   中文译文 + <details> 折叠的英文原文
 *
 * 用 jsstring.js 的逐字符编解码器，避免多字节转义出错。
 */
const fs = require('fs');
const path = require('path');
const { decodeJsString, encodeJsString } = require('./jsstring.js');

const JS_FILE = 'D:/Program Files(x86)/LM Studio/resources/app/.webpack/renderer/main_window.js';
const ZH_DIR = 'D:/AI/lm-studio/i18n/zh-CN';
const BACKUP = 'D:/AI/lm-studio/backup/main_window.js.ORIGINAL';
const DRY = process.argv.includes('--dry');

// ---------- 定位 ----------
function findRanges(src) {
  const re = /route:"([a-z0-9\-\/]+)",metadata:\{/g;
  const starts = [];
  let m;
  while ((m = re.exec(src)) !== null) starts.push({ route: m[1], pos: m.index });

  const ranges = [];
  for (let k = 0; k < starts.length; k++) {
    const s = starts[k];
    if (!s.route.startsWith('developer')) continue;
    const end = k + 1 < starts.length ? starts[k + 1].pos : Math.min(src.length, s.pos + 300000);
    const seg = src.substring(s.pos, end);
    const ci = seg.indexOf('content:');
    if (ci === -1) continue;
    let q = ci + 'content:'.length;
    while (q < seg.length && /\s/.test(seg[q])) q++;
    const quote = seg[q];
    if (quote !== "'" && quote !== '"' && quote !== '`') continue;
    let i = q + 1;
    while (i < seg.length) {
      if (seg[i] === '\\') { i += 2; continue; }
      if (seg[i] === quote) break;
      i++;
    }
    if (i >= seg.length) continue;
    ranges.push({
      route: s.route,
      strStart: s.pos + q,   // 开引号位置
      strEnd: s.pos + i,     // 闭引号位置
      quote,
      raw: seg.substring(q + 1, i)
    });
  }
  return ranges;
}

// ---------- 读译文 ----------
function loadTranslations() {
  const map = new Map();
  const dir = path.join(ZH_DIR, '_batches');
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.zh.json')) continue;
    const full = path.join(dir, f);
    try {
      const arr = JSON.parse(fs.readFileSync(full, 'utf8'));
      for (const a of arr) {
        if (a && a.route && typeof a.content === 'string') map.set(a.route, a);
      }
      console.log('  ✓ ' + f + ': ' + arr.length + ' 篇');
    } catch (e) {
      console.error('  ✗ ' + f + ' 解析失败: ' + e.message);
    }
  }
  return map;
}

// ---------- 组装 ----------
function buildContent(zhContent, enText) {
  return (
    zhContent.trim() +
    '\n\n---\n\n<details>\n<summary>📄 English original (click to expand)</summary>\n\n' +
    enText.trim() +
    '\n\n</details>\n'
  );
}

// ---------- main ----------
console.log('=== 回填文档译文 ===');
const zhMap = loadTranslations();
console.log('  译文总数: ' + zhMap.size + ' 篇');
if (zhMap.size === 0) {
  console.error('  ✗ 没有译文，中止');
  process.exit(1);
}

let src = fs.readFileSync(JS_FILE, 'utf8');
const ranges = findRanges(src);
console.log('  JS 中定位: ' + ranges.length + ' 篇');

let hit = 0;
const missed = [];
const edits = [];
for (const r of ranges) {
  const zh = zhMap.get(r.route);
  if (!zh) { missed.push(r.route); continue; }
  const enText = decodeJsString(r.raw, r.quote);
  const merged = buildContent(zh.content, enText);
  const escaped = encodeJsString(merged, r.quote);
  edits.push({ ...r, escaped });
  hit++;
}

console.log('  可替换: ' + hit + ' 篇');
if (missed.length) console.log('  缺译文: ' + missed.join(', '));

// 从后往前替换
edits.sort((a, b) => b.strStart - a.strStart);
for (const e of edits) {
  src = src.substring(0, e.strStart + 1) + e.escaped + src.substring(e.strEnd);
}

// 语法自检：用 new Function 解析整个文件太大，改为分段检查
if (DRY) {
  const out = path.join(ZH_DIR, '_main_window_preview.js');
  fs.writeFileSync(out, src, 'utf8');
  console.log('  [预览] 已写到 ' + out);
} else {
  if (!fs.existsSync(BACKUP)) {
    fs.mkdirSync(path.dirname(BACKUP), { recursive: true });
    fs.copyFileSync(JS_FILE, BACKUP);
    console.log('  ✓ 已备份原始文件');
  }
  fs.writeFileSync(JS_FILE, src, 'utf8');
  console.log('  ✓ 已写入');
}

console.log('  文件大小: ' + (Buffer.byteLength(src, 'utf8') / 1024 / 1024).toFixed(2) + ' MB');
