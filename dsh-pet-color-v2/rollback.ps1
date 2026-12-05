param(
  [string]$Target = "C:\Users\PC\.dsh\profiles\desktop\node_modules\dsh-pet"
)

# 回滚：优先用 backup-before-install\（本次安装前的现场），否则用 backup-original\（0.4.4 原始文件）。
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$targetRoot = (Resolve-Path $Target).Path
if (-not (Test-Path -LiteralPath (Join-Path $targetRoot "package.json"))) {
  throw "目标不是 dsh-pet 插件目录：$targetRoot"
}

$backup = Join-Path $root "backup-before-install"
if (-not (Test-Path -LiteralPath $backup)) {
  $backup = Join-Path $root "backup-original"
  Write-Output "未找到 backup-before-install，改用 backup-original（0.4.4 原始文件）。"
}
if (-not (Test-Path -LiteralPath $backup)) {
  throw "找不到任何备份目录：$backup"
}

$n = 0
Get-ChildItem -LiteralPath $backup -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($backup.Length + 1)
  $dst = Join-Path $targetRoot $rel
  New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent) | Out-Null
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
  Copy-Item -LiteralPath $_.FullName -Destination $dst -Force
  $n += 1
}
# 本次功能新增、0.4.4 原版没有的文件：备份里没有它们 → 回滚时删除
$newFiles = @(
  "assets\pic\color-preview.png",
  "src\shared\color.ts",
  "src\shared\color.test.ts",
  "src\client\pet\color-filter.ts",
  "src\client\settings\color-card.ts"
)
foreach ($rel in $newFiles) {
  $fromBackup = Join-Path $backup $rel
  if (Test-Path -LiteralPath $fromBackup) { continue }   # 备份里有 = 已被复制恢复
  $p = Join-Path $targetRoot $rel
  if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force; Write-Output ("已删除新增文件: " + $rel) }
}
Write-Output ("已回滚 " + $n + " 个文件 -> " + $targetRoot)
Write-Output "下一步：刷新 DSH 页面（或重启 DSH）。"
