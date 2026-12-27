# LM Studio 简体中文增强包 - 安装
# 用法: powershell -ExecutionPolicy Bypass -File scripts/install.ps1

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir

Write-Host ''
Write-Host '========================================' -ForegroundColor Cyan
Write-Host '  LM Studio 简体中文增强包 - 安装' -ForegroundColor Cyan
Write-Host '========================================' -ForegroundColor Cyan
Write-Host ''

# 检查 Node.js
Write-Host '[1/3] 检查环境...' -ForegroundColor Yellow
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host '  ✗ 未找到 Node.js' -ForegroundColor Red
    Write-Host ''
    Write-Host '  请先安装 Node.js 18 或更高版本:' -ForegroundColor Yellow
    Write-Host '  https://nodejs.org' -ForegroundColor Yellow
    Write-Host ''
    Read-Host '按回车退出'
    exit 1
}
$nodeVersion = & node --version
Write-Host "  ✓ Node.js $nodeVersion" -ForegroundColor Green

# 检查词典
$dictFile = Join-Path $projectRoot 'dict\zh-CN.json'
if (-not (Test-Path $dictFile)) {
    Write-Host "  ✗ 词典文件不存在: $dictFile" -ForegroundColor Red
    Read-Host '按回车退出'
    exit 1
}
Write-Host "  ✓ 词典文件存在" -ForegroundColor Green

# 检查 LM Studio 进程
Write-Host ''
Write-Host '[2/3] 检查 LM Studio 状态...' -ForegroundColor Yellow
$proc = Get-Process | Where-Object { $_.ProcessName -like '*LM Studio*' }
if ($proc) {
    Write-Host '  ⚠ LM Studio 正在运行' -ForegroundColor Red
    Write-Host ''
    Write-Host '  请完全退出 LM Studio：' -ForegroundColor Yellow
    Write-Host '    1. 关闭主窗口' -ForegroundColor Gray
    Write-Host '    2. 右键系统托盘图标 → 退出' -ForegroundColor Gray
    Write-Host ''
    Read-Host '退出后按回车继续'
    $proc = Get-Process | Where-Object { $_.ProcessName -like '*LM Studio*' }
    if ($proc) {
        Write-Host '  ✗ LM Studio 仍在运行，安装中止' -ForegroundColor Red
        Read-Host '按回车退出'
        exit 1
    }
}
Write-Host '  ✓ LM Studio 未运行' -ForegroundColor Green

# 执行安装
Write-Host ''
Write-Host '[3/3] 安装汉化...' -ForegroundColor Yellow
Write-Host ''

& node (Join-Path $scriptDir 'build.js')

$exitCode = $LASTEXITCODE

Write-Host ''
if ($exitCode -eq 0) {
    Write-Host '========================================' -ForegroundColor Cyan
    Write-Host '  ✓ 安装成功！' -ForegroundColor Green
    Write-Host '========================================' -ForegroundColor Cyan
    Write-Host ''
    Write-Host '  现在可以启动 LM Studio 了' -ForegroundColor Yellow
    Write-Host ''
    Write-Host '  如需卸载: powershell -ExecutionPolicy Bypass -File scripts/uninstall.ps1' -ForegroundColor Gray
} else {
    Write-Host '========================================' -ForegroundColor Cyan
    Write-Host '  ✗ 安装失败' -ForegroundColor Red
    Write-Host '========================================' -ForegroundColor Cyan
    Write-Host ''
    Write-Host '  请查看上方错误信息' -ForegroundColor Yellow
}

Write-Host ''
Read-Host '按回车退出'
