/**
 * LM Studio 汉化词典构建器
 * 用 Node 构建，避免 PowerShell 的 JSON 大小写问题
 */

const fs = require('fs');
const path = require('path');

const I18N_DIR = __dirname;
const DICT_FILE = path.join(I18N_DIR, 'zh-CN.json');
const INDEX_FILE = 'D:/Program Files(x86)/LM Studio/resources/app/.webpack/renderer/index.html';
// 永远从归档的原始文件重建，避免"在已汉化的文件上再汉化"导致备份被污染
const PRISTINE_FILE = 'D:/AI/lm-studio/backup/index.html.ORIGINAL';
const DRY = process.argv.includes('--dry');
const OUT_FILE = DRY ? path.join(I18N_DIR, '_preview.html') : INDEX_FILE;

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
    const extraCss = (dict._css || '').trim();

    const bundle = `/**
 * LM Studio 简体中文汉化包 v3（事件驱动，无常驻轮询）
 * 自动生成，请勿手工编辑
 * 生成时间: ${new Date().toISOString()}
 * UI: ${uiCount} | 短语: ${phraseCount} | 正则: ${regexCount}
 */
(function(){
'use strict';
const DICT = ${dictMin};
const SKIP_TAGS = ['SCRIPT','STYLE','CODE','PRE','TEXTAREA','NOSCRIPT'];
const RE_RULES = (DICT._regex || []).map(function(r){
  try { return { re: new RegExp(r.pattern), rep: r.replace }; } catch(e){ return null; }
}).filter(Boolean);
let rc = 0;
let stopped = false;
// 已处理过的文本节点。React 会复用同一个文本节点改 nodeValue，
// 打上标记后就不会反复翻译，从根上掐断"你改我、我改你"的刷新风暴。
const DONE = new WeakSet();
// 属性没法用 WeakSet 记，靠"译文里不含 ASCII 就跳过"来保证幂等
const HAS_ASCII = /[A-Za-z]/;

function tr(t){
  if(!t) return null;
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
  const lead = /^\s*/.exec(t)[0];
  const trail = /\s*$/.exec(t)[0];
  return lead + hit + trail;
}

function ptn(n){
  if(!n || !n.nodeValue || DONE.has(n)) return;
  const o = n.nodeValue;
  // 不含任何英文字母的直接放过：中文、数字、纯符号不需要翻，省掉查表开销
  if(!HAS_ASCII.test(o)){ DONE.add(n); return; }
  const t = tr(o);
  if(t !== null && t !== o){ n.nodeValue = t; rc++; DONE.add(n); }
}

const ATTRS = ['placeholder','title','aria-label'];
// 记录"该属性值本来就是译文"，避免译文里残留的英文被二次翻译
const DONE_ATTR = new WeakMap();
function pattr(el){
  if(!el || !el.getAttribute) return;
  let done = DONE_ATTR.get(el);
  if(!done){ done = Object.create(null); DONE_ATTR.set(el, done); }
  for(const a of ATTRS){
    if(done[a] === true) continue;
    const v = el.getAttribute(a);
    if(!v || !HAS_ASCII.test(v)){ done[a] = true; continue; }
    const t = tr(v);
    if(t !== null && t !== v){ el.setAttribute(a, t); rc++; }
    done[a] = true;
  }
}

function walk(n, depth){
  if(!n || stopped) return;
  const d = depth || 0;
  if(d > 300) return;                       // 防御：异常深的树不碰
  if(n.nodeType === Node.TEXT_NODE){ ptn(n); return; }
  if(n.nodeType === Node.ELEMENT_NODE){
    if(SKIP_TAGS.includes(n.tagName)) return;
    if(n.isContentEditable) return;
    pattr(n);
    if(n.shadowRoot) walk(n.shadowRoot, d+1);
    for(const c of n.childNodes) walk(c, d+1);
    return;
  }
  if(n.nodeType === Node.DOCUMENT_FRAGMENT_NODE){
    for(const c of n.childNodes) walk(c, d+1);
  }
}

function fullScan(){
  try {
    const root = document.body || document.documentElement;
    if(root) walk(root, 0);
  } catch(e){ /* 翻译绝不能影响应用本身 */ }
}

// 只处理"新挂上来"的子树，不做全文档定时扫描
let pendingNodes = [];
let rafQueued = false;
function flushPending(){
  rafQueued = false;
  const list = pendingNodes;
  pendingNodes = [];
  for(let i = 0; i < list.length; i++){
    try { walk(list[i], 0); } catch(e){}
  }
}
function scheduleNode(n){
  if(stopped) return;
  pendingNodes.push(n);
  if(!rafQueued){
    rafQueued = true;
    // 不用 requestAnimationFrame：Electron 在窗口被遮挡时会节流甚至暂停它，
    // 导致菜单这类"后挂载的节点"永远排不上队
    setTimeout(flushPending, 0);
  }
}

// 交互补扫：菜单是点开才挂载的，点一下扫一次，最多 1.5 秒一次
let lastFull = 0;
let fullTimer = null;
function scheduleFullScan(){
  if(stopped || fullTimer !== null) return;
  const wait = Math.max(60, 1500 - (Date.now() - lastFull));
  fullTimer = setTimeout(function(){
    fullTimer = null;
    lastFull = Date.now();
    fullScan();
  }, wait);
}

function init(){
  // React 是异步挂载的：DOMContentLoaded 时 #root 还是空的，
  // 所以启动后要追着扫几轮（有限次数，不是常驻定时器），直到界面稳定
  let tries = 0;
  const bootTimer = setInterval(function(){
    tries++;
    fullScan();
    const done = (document.getElementById('root') && document.getElementById('root').children.length > 0) && rc > 0;
    if(done || tries >= 24){ clearInterval(bootTimer); }
  }, 250);

  try {
    const mo = new MutationObserver(function(ms){
      for(let i = 0; i < ms.length; i++){
        const m = ms[i];
        if(m.type !== 'childList' || !m.addedNodes) continue;
        const added = m.addedNodes;
        for(let j = 0; j < added.length; j++){
          const n = added[j];
          if(n.nodeType === Node.ELEMENT_NODE && SKIP_TAGS.includes(n.tagName)) continue;
          scheduleNode(n);
        }
      }
    });
    mo.observe(document.documentElement || document.body, { childList:true, subtree:true });
  } catch(e){}
  try {
    document.addEventListener('pointerdown', scheduleFullScan, true);
    document.addEventListener('keydown', scheduleFullScan, true);
    document.addEventListener('contextmenu', scheduleFullScan, true);
  } catch(e){}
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
  rescan: function(){ fullScan(); return rc; },
  off: function(){ stopped = true; if(fullTimer){ clearTimeout(fullTimer); fullTimer = null; } },
  // 给原生右键菜单用：LM Studio 0.4.x 的右键菜单是 Windows 原生菜单，
  // 不经过网页 DOM，DOM 翻译脚本碰不到，只能在菜单模板发出去之前翻
  menuLabel: function(s){
    if(typeof s !== 'string' || !s) return null;
    if(!HAS_ASCII.test(s)) return null;
    const t = tr(s);
    return (t !== null && t !== s) ? t : null;
  }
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
    const baseFile = fs.existsSync(PRISTINE_FILE) ? PRISTINE_FILE : INDEX_FILE;
    let html = fs.readFileSync(baseFile, 'utf8');
    console.log(`  基准文件: ${baseFile}`);
    const originalLen = html.length;

    // 移除旧汉化脚本
    html = html.replace(/<script>\s*\/\*\*[\s\S]*?LM Studio 简体中文汉化包[\s\S]*?\n<\/script>/g, '');
    html = html.replace(/<script>\s*\(function\(\)\{\s*'use strict';\s*const DICT = [\s\S]*?\}\)\(\);\s*<\/script>/g, '');
    const removed = originalLen - html.length;
    console.log(`  清理旧脚本: ${removed} 字符（应为 0，基准是原始文件）`);

    // 注入
    if (!html.includes('</body>')) {
        console.error('  ✗ 找不到 </body>');
        process.exit(1);
    }
    html = html.replace('</body>', `<script>\n${bundle}\n</script></body>`);

    // 注入样式修复（目前只有"说明文档标签页不能滚动"这一条）
    if (extraCss) {
        const styleBlock = `<style id="__zhcn_fix">\n${extraCss}\n</style>`;
        // 先清掉旧样式，保证可重复注入
        html = html.replace(/<style id="__zhcn_fix">[\s\S]*?<\/style>/g, '');
        html = html.replace('</head>', `${styleBlock}</head>`);
        console.log('  ✓ 样式修复已注入: ' + extraCss.length + ' 字符');
    }

    fs.writeFileSync(OUT_FILE, html, 'utf8');

    const scriptCount = (html.match(/<script[^>]*>/g) || []).length;
    const dictCount = (html.match(/const DICT/g) || []).length;
    console.log(`  ✓ 注入完成: ${fs.statSync(OUT_FILE).size} 字节, script=${scriptCount}, DICT=${dictCount}`);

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

// 检查 LM Studio 是否运行（--dry 预览模式不检查，也不写安装目录）
if (!DRY) {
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
}

main();
