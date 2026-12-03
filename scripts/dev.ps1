$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$portableNode = Join-Path $projectRoot '.tools/node-v24.11.1-win-x64'
if (Test-Path -LiteralPath (Join-Path $portableNode 'node.exe')) {
  $env:Path = "$portableNode;$env:Path"
  & (Join-Path $portableNode 'npm.cmd') run dev
} else {
  npm run dev
}
