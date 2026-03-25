$base = 'https://script.google.com/macros/s/AKfycbzxU8JI_q47JuZxjXoDPuZubYKIY3VJlso6ivcDgcaytIJy9a9H6mZKR0yU_93DsAv2/exec'
$tests = @(
  @{ name='tenant_config_known'; query='action=tenant-config&tenant_id=v3-quanlyxe.local' },
  @{ name='tenant_config_unknown'; query='action=tenant-config&tenant_id=unknown-tenant.invalid' },
  @{ name='list_trips'; query='action=list&resource=trips&tenant_id=v3-quanlyxe.local' },
  @{ name='list_vehicles'; query='action=list&resource=vehicles&tenant_id=v3-quanlyxe.local' },
  @{ name='list_expenses'; query='action=list&resource=expenses&tenant_id=v3-quanlyxe.local' },
  @{ name='legacy_getTrips'; query='action=getTrips&tenant_id=v3-quanlyxe.local' },
  @{ name='legacy_getVehicles'; query='action=getVehicles&tenant_id=v3-quanlyxe.local' },
  @{ name='legacy_getExpenses'; query='action=getExpenses&tenant_id=v3-quanlyxe.local' }
)

$results = @()
foreach ($t in $tests) {
  $url = "${base}?$($t.query)"
  $raw = & curl.exe -sSL --url "$url"
  $parsed = $null
  try { $parsed = $raw | ConvertFrom-Json } catch {}

  $kind = if ($parsed -is [System.Array]) { 'array' } elseif ($null -ne $parsed) { 'object' } else { 'raw' }
  $count = if ($parsed -is [System.Array]) { $parsed.Count } elseif ($null -eq $parsed) { 0 } else { 1 }
  $status = if ($parsed -and $parsed.status) { $parsed.status } else { 'n/a' }
  $message = if ($parsed -and $parsed.message) { $parsed.message } else { '' }

  $sample = ($raw -replace "`r|`n", ' ')
  if ($sample.Length -gt 140) { $sample = $sample.Substring(0, 140) }

  $results += [pscustomobject]@{
    test = $t.name
    kind = $kind
    count = $count
    status = $status
    message = $message
    sample = $sample
  }
}

$results | ConvertTo-Json -Depth 4
