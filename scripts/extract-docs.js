/**
 * 更稳健的提取：先定位每篇文章的起始，再用括号配对截取 content
 */
const fs = require('fs');
const p = 'D:/Program Files(x86)/LM Studio/resources/app/.webpack/renderer/main_window.js';
const c = fs.readFileSync(p, 'utf8');

// 找所有 route:"..." 且 metadata:{title:"..."
const routeRe = /route:"([a-z0-9\-\/]+)",metadata:\{/g;
const starts = [];
let m;
while ((m = routeRe.exec(c)) !== null) {
  starts.push({ route: m[1], pos: m.index });
}
console.log('全部 route 候选: ' + starts.length);

// 对每个起点，向后找 content: 并解析字符串
function parseStringAt(src, startQuoteIdx) {
  const q = src[startQuoteIdx];
  if (q !== "'" && q !== '"' && q !== '`') return null;
  let i = startQuoteIdx + 1;
  let raw = '';
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') { raw += src[i] + src[i + 1]; i += 2; continue; }
    if (ch === q) { break; }
    raw += ch;
    i++;
  }
  // 还原转义
  try {
    if (q === '"') return JSON.parse('"' + raw + '"');
    return raw
      .replace(/\\'/g, "'")
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"');
  } catch (e) {
    return raw;
  }
}

const articles = [];
for (let k = 0; k < starts.length; k++) {
  const s = starts[k];
  if (!s.route.startsWith('developer')) continue;

  // 在该文章范围内找 metadata 标题、prettyName、content
  const end = k + 1 < starts.length ? starts[k + 1].pos : Math.min(c.length, s.pos + 200000);
  const seg = c.substring(s.pos, end);

  const tm = seg.match(/title:"((?:[^"\\]|\\.)*)"/);
  const dm = seg.match(/description:"((?:[^"\\]|\\.)*)"/);
  const pm = seg.match(/prettyName:"((?:[^"\\]|\\.)*)"/);
  const ci = seg.indexOf('content:');
  let content = '';
  if (ci !== -1) {
    const qIdx = ci + 'content:'.length;
    // 跳过空白
    let q = qIdx;
    while (q < seg.length && /\s/.test(seg[q])) q++;
    content = parseStringAt(seg, q) || '';
  }

  articles.push({
    route: s.route,
    title: tm ? tm[1] : '',
    description: dm ? dm[1] : '',
    prettyName: pm ? pm[1] : '',
    content,
    size: content.length
  });
}

// 去重（同一 route 只留最长的）
const byRoute = new Map();
for (const a of articles) {
  const old = byRoute.get(a.route);
  if (!old || a.size > old.size) byRoute.set(a.route, a);
}
const list = [...byRoute.values()].sort((a, b) => b.size - a.size);

fs.writeFileSync('D:/AI/lm-studio/i18n/zh-CN/_docs_developer.json', JSON.stringify(list, null, 2), 'utf8');
console.log('developer 分类: ' + list.length + ' 篇，合计 ' + (list.reduce((s, a) => s + a.size, 0) / 1024).toFixed(0) + ' KB');
console.log('');
for (const a of list) {
  console.log(String(a.size).padStart(6) + '  ' + a.route.padEnd(48) + a.title);
}
