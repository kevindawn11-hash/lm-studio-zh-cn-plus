/**
 * LM Studio 汉化词典构建器
 * 用 Node 构建，避免 PowerShell 的 JSON 大小写问题
 */

const fs = require('fs');
const path = require('path');

const I18N_DIR = __dirname;
const DICT_FILE = path.join(I18N_DIR, 'zh-CN.json');
const INDEX_FILE = 'D:/Program Files(x86)/LM Studio/resources/app/.webpack/renderer/index.html';

function main() {
    // 1. 读取并验证词典
    console.log('[1/4] 读取词典...');
    let dict;
    try {
        const raw = fs.readFileSync(DICT_FILE, 'utf8');
        dict = JSON.parse(raw);
    } catch (e) {
        console.error('  ✗ 词典解析失败:', e.message);
        process.exit(1);
    }
    const uiCount = Object.keys(dict.ui || {}).length;
    const phraseCount = Object.keys(dict.phrases || {}).length;
    const regexCount = (dict._regex || []).length;
    console.log(`  ✓ UI ${uiCount} + 短语 ${phraseCount} + 正则 ${regexCount} = ${uiCount + phraseCount + regexCount}`);

    // 2. 生成脚本
    console.log('[2/4] 生成汉化脚本...');
    const dictMin = JSON.stringify(dict);

    const bundle = `/**
 * LM Studio 简体中文汉化包 v2
 * 自动生成，请勿手工编辑
 * 生成时间: ${new Date().toISOString()}
 * UI: ${uiCount} | 短语: ${phraseCount} | 正则: ${regexCount}
 */
(function(){
'use strict';
const DICT = ${dictMin};
const SKIP_TAGS = ['SCRIPT','STYLE','CODE','PRE','TEXTAREA'];
const RE_RULES = (DICT._regex || []).map(function(r){
  try { return { re: new RegExp(r.pattern), rep: r.replace }; } catch(e){ return null; }
}).filter(Boolean);
let rc = 0;

function tr(t){
  if(!t) return null;
  // 先按原文（含首尾空白）精确查：有些文案片段与动态内容相邻拼接，空格本身有意义
  if(DICT.ui && Object.prototype.hasOwnProperty.call(DICT.ui,t)) return DICT.ui[t];
  if(DICT.phrases && Object.prototype.hasOwnProperty.call(DICT.phrases,t)) return DICT.phrases[t];
  const s = t.trim();
  if(!s) return null;
  let hit = null;
  if(DICT.ui && Object.prototype.hasOwnProperty.call(DICT.ui,s)) hit = DICT.ui[s];
  else if(DICT.phrases && Object.prototype.hasOwnProperty.call(DICT.phrases,s)) hit = DICT.phrases[s];
  else {
    for(const rule of RE_RULES){
      if(rule.re.test(s)){ const r = s.replace(rule.re, rule.rep); if(r !== s){ hit = r; break; } }
    }
  }
  if(hit === null) return null;
  // 保留原始文本的首尾空白：这些文案常与动态内容相邻拼接
  const lead = /^\s*/.exec(t)[0];
  const trail = /\s*$/.exec(t)[0];
  return lead + hit + trail;
}

function ptn(n){
  if(!n || !n.nodeValue) return;
  const o = n.nodeValue;
  const t = tr(o);
  if(t !== null && t !== o){ n.nodeValue = t; rc++; }
}

const ATTRS = ['placeholder','title','aria-label'];
function pattr(el){
  if(!el || !el.getAttribute) return;
  for(const a of ATTRS){
    const v = el.getAttribute(a);
    if(v){ const t = tr(v); if(t !== null && t !== v){ el.setAttribute(a,t); rc++; } }
  }
}

function walk(n){
  if(!n) return;
  if(n.nodeType === Node.TEXT_NODE){ ptn(n); return; }
  if(n.nodeType === Node.ELEMENT_NODE){
    if(SKIP_TAGS.includes(n.tagName)) return;
    if(n.isContentEditable) return;
    pattr(n);
    // 穿透 Shadow DOM
    if(n.shadowRoot) walk(n.shadowRoot);
    for(const c of n.childNodes) walk(c);
    return;
  }
  if(n.nodeType === Node.DOCUMENT_FRAGMENT_NODE){
    for(const c of n.childNodes) walk(c);
  }
}

function init(){
  walk(document.body);
  if(document.documentElement) walk(document.documentElement);
  // 监听整个文档：Radix/Portal 渲染的菜单可能挂到 body 之外
  const mo = new MutationObserver(function(ms){
    for(const m of ms){
      if(m.type === 'childList'){
        for(const n of m.addedNodes){
          if(n.nodeType === Node.ELEMENT_NODE && SKIP_TAGS.includes(n.tagName)) continue;
          walk(n);
        }
      }
      else if(m.type === 'characterData'){ ptn(m.target); }
      else if(m.type === 'attributes' && m.target){ pattr(m.target); }
    }
  });
  mo.observe(document.documentElement, {
    childList:true, subtree:true, characterData:true, attributes:true,
    attributeFilter:['placeholder','title','aria-label']
  });
  // 兜底轮询：菜单/弹窗是用户随时打开的，必须长期有效
  let polling = false;
  const iv = setInterval(function(){
    if(polling) return;
    polling = true;
    try {
      const root = document.body || document.documentElement;
      if(!root) return;
      const before = rc;
      walk(root);
      if(rc !== before) console.log('[zh-CN] 轮询补充替换 ' + (rc - before) + ' 处');
    } finally {
      polling = false;
    }
  }, 800);
  console.log('[zh-CN] 汉化完成，替换 ' + rc + ' 处');
}

if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', init);
}else{
  init();
}

window.__zhCN = {
  getCount: function(){ return rc; },
  getDict: function(){ return DICT; },
  rescan: function(){ rc = 0; walk(document.body); return rc; }
};
})();`;

    // 语法检查
    try {
        new Function(bundle);
    } catch (e) {
        console.error('  ✗ 脚本语法错误:', e.message);
        process.exit(1);
    }
    console.log('  ✓ 语法正确');

    // 3. 注入 index.html
    console.log('[3/4] 注入 index.html...');
    let html = fs.readFileSync(INDEX_FILE, 'utf8');
    const originalLen = html.length;

    // 移除旧汉化脚本
    html = html.replace(/<script>\s*\/\*\*[\s\S]*?LM Studio 简体中文汉化包[\s\S]*?\n<\/script>/g, '');
    html = html.replace(/<script>\s*\(function\(\)\{\s*'use strict';\s*const DICT = [\s\S]*?\}\)\(\);\s*<\/script>/g, '');
    const removed = originalLen - html.length;
    console.log(`  清理旧脚本: ${removed} 字符`);

    // 注入
    if (!html.includes('</body>')) {
        console.error('  ✗ 找不到 </body>');
        process.exit(1);
    }
    html = html.replace('</body>', `<script>\n${bundle}\n</script></body>`);

    fs.writeFileSync(INDEX_FILE, html, 'utf8');

    const scriptCount = (html.match(/<script[^>]*>/g) || []).length;
    const dictCount = (html.match(/const DICT/g) || []).length;
    console.log(`  ✓ 注入完成: ${fs.statSync(INDEX_FILE).size} 字节, script=${scriptCount}, DICT=${dictCount}`);

    // 4. 清理缓存
    console.log('[4/4] 清理缓存...');
    const { execSync } = require('child_process');
    const cacheDir = process.env.APPDATA + '/LM Studio';
    try {
        execSync(`powershell -Command "Remove-Item '${cacheDir}/Code Cache/js/*' -Recurse -Force -ErrorAction SilentlyContinue; Remove-Item '${cacheDir}/GPUCache/*' -Recurse -Force -ErrorAction SilentlyContinue"`, { stdio: 'ignore' });
        console.log('  ✓ 缓存已清理');
    } catch (e) {
        console.log('  ! 缓存清理跳过');
    }

    console.log('\n========================================');
    console.log(' ✓ 部署完成');
    console.log('========================================');
    console.log(`词条: ${uiCount + phraseCount + regexCount} 条`);
    console.log('现在可以启动 LM Studio');
}

// 检查 LM Studio 是否运行
const { execSync } = require('child_process');
try {
    const procs = execSync('powershell -Command "Get-Process | Where-Object { $_.ProcessName -like \'*LM Studio*\' } | Measure-Object | Select-Object -ExpandProperty Count"', { encoding: 'utf8' }).trim();
    if (parseInt(procs) > 0) {
        console.error('⚠ LM Studio 正在运行，请先完全退出（含托盘）');
        process.exit(1);
    }
} catch (e) {
    // 忽略检查错误
}

main();
