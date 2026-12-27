#!/usr/bin/env node
/**
 * LM Studio 简体中文增强包 - 构建与安装
 *
 * 用法:
 *   node build.js              # 自动查找 LM Studio 并安装
 *   node build.js --dry-run    # 只检查，不写入
 *   node build.js --uninstall  # 卸载
 *   node build.js --app <path> # 指定 LM Studio 安装目录
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.dirname(SCRIPT_DIR);
const DICT_FILE = path.join(PROJECT_ROOT, 'dict', 'zh-CN.json');

// 常量
const MARKER_START = '/* === LM Studio zh-CN Plus === */';
const MARKER_END = '/* === End LM Studio zh-CN Plus === */';

// ============ 工具函数 ============

function log(msg, type = 'info') {
    const prefix = {
        info: '  ',
        ok: '  ✓ ',
        warn: '  ⚠ ',
        error: '  ✗ ',
        step: '\n▶ '
    }[type];
    console.log(prefix + msg);
}

function fail(msg) {
    log(msg, 'error');
    process.exit(1);
}

/**
 * 查找 LM Studio 安装目录
 */
function findLMStudio() {
    const candidates = [];
    const drives = ['C:', 'D:', 'E:', 'F:'];

    // 遍历所有盘符下的常见目录名（注意 "Program Files(x86)" 无空格，与系统属性不同）
    const dirNames = ['Program Files', 'Program Files(x86)', 'Program Files (x86)', 'Programs'];
    for (const drive of drives) {
        for (const dirName of dirNames) {
            candidates.push(path.join(drive + path.sep, dirName, 'LM Studio'));
        }
    }

    // 环境变量路径
    if (process.env.LOCALAPPDATA) {
        candidates.push(path.join(process.env.LOCALAPPDATA, 'Programs', 'LM Studio'));
    }
    if (process.env.PROGRAMFILES) {
        candidates.push(path.join(process.env.PROGRAMFILES, 'LM Studio'));
    }
    if (process.env['PROGRAMFILES(X86)']) {
        candidates.push(path.join(process.env['PROGRAMFILES(X86)'], 'LM Studio'));
    }

    // macOS / Linux
    candidates.push('/Applications/LM Studio.app/Contents');
    candidates.push('/opt/LM Studio');

    // 去重
    const unique = [...new Set(candidates.filter(Boolean))];

    for (const dir of unique) {
        const indexPath = path.join(dir, 'resources', 'app', '.webpack', 'renderer', 'index.html');
        if (fs.existsSync(indexPath)) {
            return { appDir: dir, indexPath };
        }
    }
    return null;
}

/**
 * 检查 LM Studio 是否在运行
 */
function isLMStudioRunning() {
    try {
        if (process.platform === 'win32') {
            const out = execSync(
                'powershell -NoProfile -Command "(Get-Process | Where-Object { $_.ProcessName -like \'*LM Studio*\' }).Count"',
                { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }
            ).trim();
            return parseInt(out, 10) > 0;
        } else {
            const out = execSync("ps aux | grep -i 'LM Studio' | grep -v grep | wc -l", {
                encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore']
            }).trim();
            return parseInt(out, 10) > 0;
        }
    } catch (e) {
        return false;
    }
}

/**
 * 生成运行时代码（词典内嵌）
 */
function generateRuntime(dict) {
    const dictJson = JSON.stringify(dict);

    return `(function(){
  'use strict';
  const DICT = ${dictJson};
  const SKIP_TAGS = ['SCRIPT','STYLE','CODE','PRE','TEXTAREA'];
  const RE_RULES = (DICT._regex || []).map(function(r){
    try { return { re: new RegExp(r.pattern), rep: r.replace }; } catch(e){ return null; }
  }).filter(Boolean);
  let replaced = 0;

  function translate(text){
    if(!text) return null;
    const s = text.trim();
    if(!s) return null;
    if(DICT.ui && Object.prototype.hasOwnProperty.call(DICT.ui,s)) return DICT.ui[s];
    if(DICT.phrases && Object.prototype.hasOwnProperty.call(DICT.phrases,s)) return DICT.phrases[s];
    for(const rule of RE_RULES){
      if(rule.re.test(s)){
        const r = s.replace(rule.re, rule.rep);
        if(r !== s) return r;
      }
    }
    return null;
  }

  function processTextNode(node){
    if(!node || !node.nodeValue) return;
    const original = node.nodeValue;
    const translated = translate(original);
    if(translated !== null && translated !== original){
      node.nodeValue = translated;
      replaced++;
    }
  }

  const ATTRS = ['placeholder','title','aria-label'];
  function processAttributes(el){
    if(!el || !el.getAttribute) return;
    for(const attr of ATTRS){
      const val = el.getAttribute(attr);
      if(val){
        const translated = translate(val);
        if(translated !== null && translated !== val){
          el.setAttribute(attr, translated);
          replaced++;
        }
      }
    }
  }

  function walk(node){
    if(!node) return;
    if(node.nodeType === Node.TEXT_NODE){ processTextNode(node); return; }
    if(node.nodeType !== Node.ELEMENT_NODE) return;
    if(SKIP_TAGS.includes(node.tagName)) return;
    if(node.isContentEditable) return;
    processAttributes(node);
    for(const child of node.childNodes) walk(child);
  }

  function init(){
    walk(document.body);
    new MutationObserver(function(mutations){
      for(const m of mutations){
        if(m.type === 'childList'){
          for(const n of m.addedNodes) walk(n);
        } else if(m.type === 'characterData'){
          processTextNode(m.target);
        }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    console.log('[zh-CN Plus] 汉化已加载，替换 ' + replaced + ' 处');
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.__zhCNPlus = {
    getDict: function(){ return DICT; },
    getCount: function(){ return replaced; },
    rescan: function(){ replaced = 0; walk(document.body); return replaced; }
  };
})();`;
}

/**
 * 生成注入标签
 */
function generateInjectTag(runtimeCode) {
    return `${MARKER_START}
<script>
${runtimeCode}
</script>
${MARKER_END}`;
}

/**
 * 从 HTML 中移除已有的注入
 */
function removeExistingInjection(html) {
    // 按标记移除
    const markerPattern = new RegExp(
        escapeRegExp(MARKER_START) + '[\\s\\S]*?' + escapeRegExp(MARKER_END),
        'g'
    );
    let result = html.replace(markerPattern, '');

    // 兼容旧版本：移除带注释头的注入
    result = result.replace(
        /<script>\s*\/\*\*[\s\S]*?LM Studio 简体中文汉化包[\s\S]*?\n<\/script>/g,
        ''
    );

    // 兼容：移除纯 IIFE 形式的注入（无标记）
    result = result.replace(
        /<script>\s*\(function\(\)\{\s*['"]use strict['"];[\s\S]*?const DICT = [\s\S]*?\}\)\(\);\s*<\/script>/g,
        ''
    );

    return result;
}

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============ 主流程 ============

function main() {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');
    const uninstall = args.includes('--uninstall');

    const appArgIndex = args.indexOf('--app');
    const customAppDir = appArgIndex >= 0 ? args[appArgIndex + 1] : null;

    console.log('========================================');
    console.log('  LM Studio 简体中文增强包');
    console.log('========================================');

    // 1. 定位 LM Studio
    log('定位 LM Studio...', 'step');
    let found;
    if (customAppDir) {
        const indexPath = path.join(customAppDir, 'resources', 'app', '.webpack', 'renderer', 'index.html');
        if (!fs.existsSync(indexPath)) {
            fail(`指定目录下找不到 index.html: ${indexPath}`);
        }
        found = { appDir: customAppDir, indexPath };
    } else {
        found = findLMStudio();
        if (!found) {
            fail('未找到 LM Studio 安装目录。请用 --app <路径> 手动指定。');
        }
    }
    log(`安装目录: ${found.appDir}`, 'ok');
    log(`目标文件: ${found.indexPath}`, 'ok');

    // 2. 检查运行状态
    log('检查 LM Studio 运行状态...', 'step');
    if (isLMStudioRunning()) {
        fail('LM Studio 正在运行。请先完全退出（包括托盘图标）后重试。');
    }
    log('LM Studio 未运行', 'ok');

    // 3. 读取 HTML
    log('读取 index.html...', 'step');
    const originalHtml = fs.readFileSync(found.indexPath, 'utf8');
    log(`原始大小: ${originalHtml.length} 字符`, 'ok');

    // 4. 卸载模式
    if (uninstall) {
        log('卸载模式', 'step');
        const cleaned = removeExistingInjection(originalHtml);
        if (cleaned.length === originalHtml.length) {
            log('未发现汉化注入，无需卸载', 'warn');
            return;
        }
        if (dryRun) {
            log(`[DRY RUN] 将移除 ${originalHtml.length - cleaned.length} 字符`, 'warn');
            return;
        }
        // 备份
        backup(found.indexPath);
        fs.writeFileSync(found.indexPath, cleaned, 'utf8');
        log(`卸载完成，移除 ${originalHtml.length - cleaned.length} 字符`, 'ok');
        log('请启动 LM Studio 验证', 'ok');
        return;
    }

    // 5. 读取词典
    log('读取词典...', 'step');
    if (!fs.existsSync(DICT_FILE)) {
        fail(`词典文件不存在: ${DICT_FILE}`);
    }
    let dict;
    try {
        dict = JSON.parse(fs.readFileSync(DICT_FILE, 'utf8'));
    } catch (e) {
        fail(`词典 JSON 解析失败: ${e.message}`);
    }
    const uiCount = Object.keys(dict.ui || {}).length;
    const phraseCount = Object.keys(dict.phrases || {}).length;
    const regexCount = (dict._regex || []).length;
    log(`UI ${uiCount} + 短语 ${phraseCount} + 正则 ${regexCount} = ${uiCount + phraseCount + regexCount} 条`, 'ok');

    // 6. 生成运行时
    log('生成汉化脚本...', 'step');
    const runtimeCode = generateRuntime(dict);
    // 语法检查
    try {
        new Function(runtimeCode);
    } catch (e) {
        fail(`生成的脚本语法错误: ${e.message}`);
    }
    log(`脚本长度: ${runtimeCode.length} 字符`, 'ok');

    // 7. 清理旧注入
    log('清理旧注入...', 'step');
    const cleaned = removeExistingInjection(originalHtml);
    const removedLen = originalHtml.length - cleaned.length;
    if (removedLen > 0) {
        log(`移除旧注入: ${removedLen} 字符`, 'ok');
    } else {
        log('无旧注入', 'info');
    }

    // 8. 注入
    log('注入新脚本...', 'step');
    const injectTag = generateInjectTag(runtimeCode);
    if (!cleaned.includes('</body>')) {
        fail('index.html 中找不到 </body> 标签');
    }
    const newHtml = cleaned.replace('</body>', injectTag + '\n</body>');

    // 验证
    const scriptCount = (newHtml.match(/<script[^>]*>/g) || []).length;
    const markerCount = (newHtml.match(new RegExp(escapeRegExp(MARKER_START), 'g')) || []).length;
    log(`script 标签: ${scriptCount}, 标记: ${markerCount}`, 'ok');

    if (markerCount !== 1) {
        fail(`标记数量异常（应为 1，实际 ${markerCount}）`);
    }

    // 9. 写入
    if (dryRun) {
        log('[DRY RUN] 检查通过，未写入文件', 'warn');
        return;
    }

    log('写入文件...', 'step');
    backup(found.indexPath);
    fs.writeFileSync(found.indexPath, newHtml, 'utf8');
    log(`写入完成: ${newHtml.length} 字符`, 'ok');

    // 10. 清理缓存
    log('清理 Electron 缓存...', 'step');
    try {
        clearCache();
        log('缓存已清理', 'ok');
    } catch (e) {
        log(`缓存清理跳过: ${e.message}`, 'warn');
    }

    console.log('\n========================================');
    console.log('  ✓ 安装完成');
    console.log('========================================');
    console.log(`  词条总数: ${uiCount + phraseCount + regexCount}`);
    console.log(`  备份位置: ${getBackupPath(found.indexPath)}`);
    console.log('');
    console.log('  现在可以启动 LM Studio 了');
    console.log('');
}

function getBackupPath(indexPath) {
    return indexPath + '.zh-cn-plus.bak';
}

function backup(indexPath) {
    const backupPath = getBackupPath(indexPath);
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(indexPath, backupPath);
        log(`已备份: ${backupPath}`, 'ok');
    }
}

function clearCache() {
    const appData = process.env.APPDATA;
    if (!appData) return;
    const baseDir = path.join(appData, 'LM Studio');
    const targets = [
        path.join(baseDir, 'Code Cache', 'js'),
        path.join(baseDir, 'GPUCache')
    ];
    for (const dir of targets) {
        if (fs.existsSync(dir)) {
            for (const file of fs.readdirSync(dir)) {
                const p = path.join(dir, file);
                try {
                    fs.rmSync(p, { recursive: true, force: true });
                } catch (e) { /* ignore */ }
            }
        }
    }
}

main();
