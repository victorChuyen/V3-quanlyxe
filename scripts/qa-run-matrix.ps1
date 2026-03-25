$scripts = @(
  'qa:dashboard','qa:vehicles','qa:drivers','qa:routes','qa:customers','qa:trips',
  'qa:expenses','qa:dispatch','qa:users-logic','qa:maintenance','qa:reports',
  'qa:logic','qa:alerts','qa:settings'
)

$results = @()
foreach ($scriptName in $scripts) {
  cmd.exe /c "npm run $scriptName >nul 2>nul"
  $results += [pscustomobject]@{
    script = $scriptName
    exit = $LASTEXITCODE
    ok = ($LASTEXITCODE -eq 0)
  }
}

$results | ConvertTo-Json -Depth 4
