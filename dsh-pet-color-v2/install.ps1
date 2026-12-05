param(
  [string]$Target = "C:\Users\PC\.dsh\profiles\desktop\node_modules\dsh-pet"
)

# 把 overlay-package/ 覆盖到已安装的 dsh-pet 插件目录。
# 覆盖前会把原始文件备份到 backup-before-install\（仅第一次），可随时用 rollback.ps1 回滚。
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$overlay = Join-Path $root "overlay-package"
$targetRoot = (Resolve-Path $Target).Path

if (-not (Test-Path -LiteralPath (Join-Path $targetRoot "package.json"))) {
  throw "目标不是 dsh-pet 插件目录：$targetRoot"
}
if (-not (Test-Path -LiteralPath $overlay)) {
  throw "找不到 overlay-package：$overlay"
}

$backup = Join-Path $root "backup-before-install"
if (-not (Test-Path -LiteralPath $backup)) {
  New-Item -ItemType Directory -Path $backup | Out-Null
  $copied = 0
  Get-ChildItem -LiteralPath $overlay -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($overlay.Length + 1)
    $src = Join-Path $targetRoot $rel
    if (Test-Path -LiteralPath $src) {
      $dst = Join-Path $backup $rel
      New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent) | Out-Null
      Copy-Item -LiteralPath $src -Destination $dst -Force
      $copied += 1
    }
  }
  Write-Output ("备份额外文件: " + $copied)
}

$n = 0
Get-ChildItem -LiteralPath $overlay -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($overlay.Length + 1)
  $dst = Join-Path $targetRoot $rel
  New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent) | Out-Null
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
  Copy-Item -LiteralPath $_.FullName -Destination $dst -Force
  $n += 1
}
Write-Output ("已安装 " + $n + " 个文件 -> " + $targetRoot)
Write-Output "下一步：刷新 DSH 页面 -> 设置 -> 桌宠配置 -> 桌宠颜色。"
