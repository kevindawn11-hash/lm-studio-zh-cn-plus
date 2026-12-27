# LM Studio 简体中文增强包 - 卸载
# 用法: powershell -ExecutionPolicy Bypass -File scripts/uninstall.ps1

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ''
Write-Host '========================================' -ForegroundColor Cyan
Write-Host '  LM Studio 简体中文增强包 - 卸载' -ForegroundColor Cyan
Write-Host '========================================' -ForegroundColor Cyan
Write-Host ''

# 检查 Node.js
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host '  ✗ 未找到 Node.js' -ForegroundColor Red
    Read-Host '按回车退出'
    exit 1
}

# 检查 LM Studio 进程
$proc = Get-Process | Where-Object { $_.ProcessName -like '*LM Studio*' }
if ($proc) {
    Write-Host '  ⚠ LM Studio 正在运行，请先完全退出' -ForegroundColor Red
    Read-Host '退出后按回车继续'
    $proc = Get-Process | Where-Object { $_.ProcessName -like '*LM Studio*' }
    if ($proc) {
        Write-Host '  ✗ LM Studio 仍在运行，卸载中止' -ForegroundColor Red
        Read-Host '按回车退出'
        exit 1
    }
}

Write-Host '正在卸载...' -ForegroundColor Yellow
Write-Host ''

& node (Join-Path $scriptDir 'build.js') --uninstall

Write-Host ''
Write-Host '========================================' -ForegroundColor Cyan
Write-Host '  ✓ 卸载完成' -ForegroundColor Green
Write-Host '========================================' -ForegroundColor Cyan
Write-Host ''
Write-Host '  启动 LM Studio 应恢复为原始版本' -ForegroundColor Yellow
Write-Host '  （官方简体中文 Beta 仍然有效）' -ForegroundColor Gray
Write-Host ''

Read-Host '按回车退出'
