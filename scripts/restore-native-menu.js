/**
 * 撤销原生右键菜单汉化补丁
 *
 * 从备份还原 main_window.js。LM Studio 升级后补丁本来就会失效，
 * 这种情况直接重跑 patch-native-menu.js 即可，不必先运行本脚本。
 */
const fs = require('fs');

const JS_FILE = 'D:/Program Files(x86)/LM Studio/resources/app/.webpack/renderer/main_window.js';
const BACKUP = 'D:/AI/lm-studio/backup/main_window.js.ORIGINAL';

if (!fs.existsSync(BACKUP)) {
  console.error('✗ 找不到原始备份: ' + BACKUP);
  process.exit(1);
}

const p = require('child_process').spawnSync('tasklist', ['/FI', 'IMAGENAME eq LM Studio.exe'], { encoding: 'utf8' });
if (p.stdout && p.stdout.includes('LM Studio.exe')) {
  console.error('⚠ LM Studio 正在运行，请先完全退出（含托盘）再还原');
  process.exit(1);
}

fs.copyFileSync(BACKUP, JS_FILE);
console.log('✓ 已从备份还原 main_window.js');
console.log('  大小: ' + (fs.statSync(JS_FILE).size / 1024 / 1024).toFixed(2) + ' MB');
