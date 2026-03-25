# QA Full System Check for FleetPro V3 Online
# Test API, Database, Frontend Configuration

param(
    [string]$WebhookUrl = "https://script.google.com/macros/s/AKfycbxAa4tpkPPQdbEPqSd_xv9Wb5U0fpe6nYcwTSfWw-cwwuojRN7mw9lM3rybxjpaldDeCg/exec",
    [string]$TenantId = "internal-tenant-1"
)

Write-Host "╔════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  FleetPro V3 Online - QA Full System Check             ║" -ForegroundColor Cyan
Write-Host "║  $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')                          ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$results = @{
    passed = 0
    failed = 0
    tests = @()
}

# Test 1: Check .env.local exists
Write-Host "📋 Test 1: Kiểm tra .env.local..." -ForegroundColor Yellow
if (Test-Path ".\1-ONLINE\.env.local") {
    Write-Host "✅ PASS: .env.local tồn tại" -ForegroundColor Green
    $results.passed++
    $results.tests += @{ name = ".env.local exists"; status = "PASS" }
} else {
    Write-Host "❌ FAIL: Không tìm thấy .env.local" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = ".env.local exists"; status = "FAIL" }
}
Write-Host ""

# Test 2: API Connectivity - List Vehicles
Write-Host "📋 Test 2: Kiểm tra API - List Vehicles..." -ForegroundColor Yellow
try {
    $apiUrl = "$WebhookUrl`?action=list&resource=vehicles&tenant_id=$TenantId"
    $response = Invoke-RestMethod -Uri $apiUrl -Method Get -ErrorAction Stop
    
    if ($response.count -gt 0 -or ($response -is [array] -and $response.Length -gt 0)) {
        Write-Host "✅ PASS: API trả về dữ liệu vehicles ($($response.count ?? $response.Length) records)" -ForegroundColor Green
        Write-Host "   Vehicles: $(($response | Select-Object -ExpandProperty 'Mã xe' | ConvertTo-Json) -replace '[\n\r]', ', ')" -ForegroundColor DarkGray
        $results.passed++
        $results.tests += @{ name = "API - List Vehicles"; status = "PASS" }
    } else {
        Write-Host "⚠️  WARNING: API respond nhưng không có dữ liệu" -ForegroundColor Yellow
        $results.passed++
    }
} catch {
    Write-Host "❌ FAIL: API không hoạt động: $($_.Exception.Message)" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = "API - List Vehicles"; status = "FAIL"; error = $_.Exception.Message }
}
Write-Host ""

# Test 3: API Connectivity - List Drivers
Write-Host "📋 Test 3: Kiểm tra API - List Drivers..." -ForegroundColor Yellow
try {
    $apiUrl = "$WebhookUrl`?action=list&resource=drivers&tenant_id=$TenantId"
    $response = Invoke-RestMethod -Uri $apiUrl -Method Get -ErrorAction Stop
    
    if ($response.count -gt 0 -or ($response -is [array] -and $response.Length -gt 0)) {
        Write-Host "✅ PASS: API trả về dữ liệu drivers ($($response.count ?? $response.Length) records)" -ForegroundColor Green
        Write-Host "   Drivers: $(($response | Select-Object -ExpandProperty 'Mã tài xế' | ConvertTo-Json) -replace '[\n\r]', ', ')" -ForegroundColor DarkGray
        $results.passed++
        $results.tests += @{ name = "API - List Drivers"; status = "PASS" }
    } else {
        Write-Host "⚠️  WARNING: API respond nhưng không có dữ liệu" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ FAIL: API không hoạt động: $($_.Exception.Message)" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = "API - List Drivers"; status = "FAIL"; error = $_.Exception.Message }
}
Write-Host ""

# Test 4: API Connectivity - List Trips
Write-Host "📋 Test 4: Kiểm tra API - List Trips..." -ForegroundColor Yellow
try {
    $apiUrl = "$WebhookUrl`?action=list&resource=trips&tenant_id=$TenantId"
    $response = Invoke-RestMethod -Uri $apiUrl -Method Get -ErrorAction Stop
    
    if ($response.count -gt 0 -or ($response -is [array] -and $response.Length -gt 0)) {
        Write-Host "✅ PASS: API trả về dữ liệu trips ($($response.count ?? $response.Length) records)" -ForegroundColor Green
        $results.passed++
        $results.tests += @{ name = "API - List Trips"; status = "PASS" }
    } else {
        Write-Host "⚠️  WARNING: API respond nhưng không có dữ liệu" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ FAIL: API không hoạt động: $($_.Exception.Message)" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = "API - List Trips"; status = "FAIL"; error = $_.Exception.Message }
}
Write-Host ""

# Test 5: Tenant Config Endpoint
Write-Host "📋 Test 5: Kiểm tra Tenant Config Endpoint..." -ForegroundColor Yellow
try {
    $apiUrl = "$WebhookUrl`?action=tenant-config&tenant_id=$TenantId"
    $response = Invoke-RestMethod -Uri $apiUrl -Method Get -ErrorAction Stop
    
    if ($response.status -eq "ok") {
        Write-Host "✅ PASS: Tenant config trả về: $($response.tenant_id)" -ForegroundColor Green
        Write-Host "   Domain: $($response.domain)" -ForegroundColor DarkGray
        Write-Host "   App: $($response.app_name)" -ForegroundColor DarkGray
        $results.passed++
        $results.tests += @{ name = "Tenant Config Endpoint"; status = "PASS" }
    } else {
        Write-Host "❌ FAIL: Tenant config trả về lỗi: $($response.message)" -ForegroundColor Red
        $results.failed++
        $results.tests += @{ name = "Tenant Config Endpoint"; status = "FAIL" }
    }
} catch {
    Write-Host "❌ FAIL: Endpoint lỗi: $($_.Exception.Message)" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = "Tenant Config Endpoint"; status = "FAIL"; error = $_.Exception.Message }
}
Write-Host ""

# Test 6: Check package.json exists
Write-Host "📋 Test 6: Kiểm tra package.json..." -ForegroundColor Yellow
if (Test-Path ".\1-ONLINE\package.json") {
    Write-Host "✅ PASS: package.json tồn tại" -ForegroundColor Green
    $results.passed++
    $results.tests += @{ name = "package.json exists"; status = "PASS" }
} else {
    Write-Host "❌ FAIL: Không tìm thấy package.json" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = "package.json exists"; status = "FAIL" }
}
Write-Host ""

# Test 7: Check vite.config.ts exists
Write-Host "📋 Test 7: Kiểm tra vite.config.ts..." -ForegroundColor Yellow
if (Test-Path ".\1-ONLINE\vite.config.ts") {
    Write-Host "✅ PASS: vite.config.ts tồn tại" -ForegroundColor Green
    $results.passed++
    $results.tests += @{ name = "vite.config.ts exists"; status = "PASS" }
} else {
    Write-Host "❌ FAIL: Không tìm thấy vite.config.ts" -ForegroundColor Red
    $results.failed++
    $results.tests += @{ name = "vite.config.ts exists"; status = "FAIL" }
}
Write-Host ""

# Summary
Write-Host "╔════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  📊 QA SUMMARY                                         ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "✅ Passed: $($results.passed)" -ForegroundColor Green
Write-Host "❌ Failed: $($results.failed)" -ForegroundColor Red
Write-Host "📈 Success Rate: $(([math]::Round($results.passed / ($results.passed + $results.failed) * 100, 2)))%" -ForegroundColor Yellow
Write-Host ""

if ($results.failed -eq 0) {
    Write-Host "🎉 ALL TESTS PASSED! System is ready for production." -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. cd 1-ONLINE" -ForegroundColor Gray
    Write-Host "  2. npm install (nếu chưa chạy)" -ForegroundColor Gray
    Write-Host "  3. npm run dev" -ForegroundColor Gray
    Write-Host "  4. Go to http://localhost:5173" -ForegroundColor Gray
    exit 0
} else {
    Write-Host "⚠️  SOME TESTS FAILED! Vui lòng kiểm tra lại cấu hình." -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting:" -ForegroundColor Yellow
    foreach ($test in $results.tests | Where-Object { $_.status -eq "FAIL" }) {
        Write-Host "  ❌ $($test.name)" -ForegroundColor Red
        if ($test.error) {
            Write-Host "     Error: $($test.error)" -ForegroundColor DarkRed
        }
    }
    exit 1
}
