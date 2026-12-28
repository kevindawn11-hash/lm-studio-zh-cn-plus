const fs = require('fs');
const D = 'D:/AI/lm-studio/i18n/zh-CN';

// 真正需要逐字节守恒的代码块语言
const REAL_CODE = new Set(['bash','sh','shell','python','py','json','javascript','js','typescript','ts','tsx','jsx','xml','html','css','yaml','yml','diff','sql','powershell','ps1','toml','ini','c','cpp','java','go','rust','ruby','php','markdown','md','text','txt','curl','http','']);

// 自定义展示块（内部可能有要翻的文字）
const CUSTOM = /^lms_/;

function parseBlocks(md) {
  // 返回顶层围栏块，对 lms_hstack 这类容器递归解析其内部
  const blocks = [];
  const re = /```([^\n]*)\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(md)) !== null) {
    const info = m[1].trim().replace(/^`/, '');
    const body = m[2];
    blocks.push({ info, body });
  }
  return blocks;
}

function allCodeBodies(md, depth = 0) {
  // 收集所有"真代码"块的内容（递归进入 lms_* 容器）
  const out = [];
  const blocks = parseBlocks(md);
  for (const b of blocks) {
    const lang = b.info.split(/\s+/)[0];
    if (CUSTOM.test(lang)) {
      // 容器块：把 body 当 markdown 继续解析
      out.push(...allCodeBodies(b.body, depth + 1));
    } else if (REAL_CODE.has(lang.toLowerCase())) {
      out.push({ lang, body: b.body });
    }
  }
  return out;
}

const batches = fs.readdirSync(D + '/_batches').filter(f => /^batch\d+\.zh\.json$/.test(f)).sort();

let total = 0, issues = 0;
for (const b of batches) {
  const src = JSON.parse(fs.readFileSync(D + '/_batches/' + b.replace('.zh', ''), 'utf8'));
  const zh = JSON.parse(fs.readFileSync(D + '/_batches/' + b, 'utf8'));
  console.log('=== ' + b + ' ===');
  for (const z of zh) {
    const s = src.find(x => x.route === z.route);
    const sc = allCodeBodies(s.content);
    const zc = allCodeBodies(z.content);
    total += sc.length;
    const bad = [];
    if (sc.length !== zc.length) {
      bad.push('真代码块数 ' + zc.length + ' ≠ ' + sc.length);
    } else {
      for (let i = 0; i < sc.length; i++) {
        if (sc[i].body !== zc[i].body) {
          bad.push('#' + i + '[' + sc[i].lang + '] 被改动');
        }
      }
    }
    if (bad.length) { issues += bad.length; console.log('  ✗ ' + z.route + ': ' + bad.join(' | ')); }
  }
  console.log('  ' + zh.length + ' 篇');
}
console.log('');
console.log('真代码块总数: ' + total);
console.log(issues === 0 ? '✅ 全部逐字节一致' : '❌ ' + issues + ' 处问题');
