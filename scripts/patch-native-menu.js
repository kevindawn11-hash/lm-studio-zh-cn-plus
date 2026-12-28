/**
 * 原生右键菜单汉化补丁 v2
 *
 * v1 失败原因：补丁代码用模板字符串拼接后再 replace，
 * 里面的反引号和原始压缩代码里的模板字符串冲突，导致语法错误。
 *
 * v2 改为：补丁代码是纯静态字符串，不含任何反引号/模板字符串，
 * 直接 replace 原锚点，可重复运行。
 */
const fs = require('fs');
const path = require('path');

const JS_FILE = 'D:/Program Files(x86)/LM Studio/resources/app/.webpack/renderer/main_window.js';
const BACKUP = 'D:/AI/lm-studio/backup/main_window.js.ORIGINAL';
const MARK = '/*__ZHCN_MENU_PATCH__*/';

const ANCHOR = 'const l=await o("openContextMenu",{specifier:a,position:t});';

// 纯静态补丁：遍历菜单项，把 label 翻成中文。不写模板字符串，不用反引号。
const PATCH =
  MARK +
  'try{if(window.__zhCN&&typeof window.__zhCN.menuLabel==="function"){' +
  'var _zList=[[a,0]];' +
  'while(_zList.length>0){' +
  'var _zItem=_zList.pop();' +
  'var _zArr=_zItem[0],_zDepth=_zItem[1];' +
  'if(!_zArr||_zDepth>8)continue;' +
  'for(var _zi=0;_zi<_zArr.length;_zi++){' +
  'var _zo=_zArr[_zi];' +
  'if(!_zo||typeof _zo!=="object")continue;' +
  'if(typeof _zo.label==="string"){var _zt=window.__zhCN.menuLabel(_zo.label);if(_zt!==null){_zo.label=_zt;}}' +
  'if(_zo.subMenu&&_zo.subMenu.length>0){_zList.push([_zo.subMenu,_zDepth+1]);}' +
  'if(_zo.items&&_zo.items.length>0){_zList.push([_zo.items,_zDepth+1]);}' +
  '}' +
  '}' +
  '}}catch(_ze){}' +
  'const l=await o("openContextMenu",{specifier:a,position:t});';

function main() {
  if (!fs.existsSync(JS_FILE)) {
    console.error('✗ 找不到 main_window.js');
    process.exit(1);
  }

  let src = fs.readFileSync(JS_FILE, 'utf8');

  // 已打补丁：先摘掉旧补丁
  if (src.includes(MARK)) {
    console.log('检测到旧补丁，先移除...');
    const startMark = src.indexOf(MARK);
    const endMark = src.indexOf(ANCHOR, startMark);
    if (startMark >= 0 && endMark > startMark) {
      src = src.substring(0, startMark) + src.substring(endMark);
      console.log('  ✓ 旧补丁已移除');
    } else {
      console.error('✗ 旧补丁边界异常，请用备份还原');
      process.exit(1);
    }
  }

  // 幂等检查
  const n = src.split(ANCHOR).length - 1;
  console.log('锚点出现次数: ' + n);
  if (n !== 1) {
    console.error('✗ 锚点数量异常（应为 1），中止');
    process.exit(1);
  }

  // 备份未打补丁的原始文件
  if (!fs.existsSync(BACKUP)) {
    fs.mkdirSync(path.dirname(BACKUP), { recursive: true });
    fs.writeFileSync(BACKUP, src, 'utf8');
    console.log('✓ 原始文件已备份: ' + BACKUP);
  } else {
    console.log('- 原始备份已存在');
  }

  src = src.replace(ANCHOR, PATCH);
  fs.writeFileSync(JS_FILE, src, 'utf8');

  console.log('✓ 补丁已写入');
  console.log('  大小: ' + (fs.statSync(JS_FILE).size / 1024 / 1024).toFixed(2) + ' MB');
}

main();
