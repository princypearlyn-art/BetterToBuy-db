$backendPath = (Resolve-Path .\Backend).Path
$frontendPath = (Resolve-Path .\frontend).Path
$legacyBackendPort = 5001
$backendPort = 5002
$frontendPort = 3001

function Test-Port {
    param([int]$Port)

    $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Listen' }
    return [bool]$connection
}

function Stop-PortProcess {
    param([int]$Port)

    $connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Listen' }

    foreach ($connection in $connections) {
        $processId = $connection.OwningProcess

        if ($processId -and $processId -ne 0) {
            try {
                Stop-Process -Id $processId -Force -ErrorAction Stop
                Write-Host "Stopped process $processId using port $Port"
            }
            catch {
                Write-Warning ("Could not stop process {0} on port {1}: {2}" -f $processId, $Port, $_.Exception.Message)
            }
        }
    }
}

function Wait-ForPort {
    param(
        [int]$Port,
        [string]$Name,
        [int]$TimeoutSeconds = 30
    )

    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

    while ($stopwatch.Elapsed.TotalSeconds -lt $TimeoutSeconds) {
        if (Test-Port -Port $Port) {
            Write-Host "$Name is available on http://localhost:$Port"
            return $true
        }

        Start-Sleep -Milliseconds 500
    }

    Write-Host "$Name did not start on http://localhost:$Port within $TimeoutSeconds seconds." -ForegroundColor Red
    return $false
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js is not installed or not on PATH." -ForegroundColor Red
    exit 1
}

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "Python is not installed or not on PATH." -ForegroundColor Red
    exit 1
}

if (Test-Port -Port $legacyBackendPort) {
    Write-Host "Stopping existing legacy backend listener on port $legacyBackendPort..."
    Stop-PortProcess -Port $legacyBackendPort
}

if (Test-Port -Port $backendPort) {
    Write-Host "Stopping existing backend listener on port $backendPort..."
    Stop-PortProcess -Port $backendPort
}

if (Test-Port -Port $frontendPort) {
    Write-Host "Stopping existing frontend listener on port $frontendPort..."
    Stop-PortProcess -Port $frontendPort
}

Write-Host "Starting backend on http://localhost:$backendPort..."
Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", "Set-Location '$backendPath'; npm start" -WindowStyle Normal

if (-not (Wait-ForPort -Port $backendPort -Name "Backend")) {
    exit 1
}

Write-Host "Starting frontend on http://localhost:$frontendPort..."
Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendPath'; python -m http.server $frontendPort" -WindowStyle Normal

if (-not (Wait-ForPort -Port $frontendPort -Name "Frontend")) {
    exit 1
}

Write-Host "Full stack started."
Write-Host "Backend: http://localhost:$backendPort"
Write-Host "Frontend: http://localhost:$frontendPort"
