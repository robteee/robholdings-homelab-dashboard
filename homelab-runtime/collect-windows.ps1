# Read-only Windows telemetry. Invoked internally by HomeLab, never as admin.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$OutputEncoding = [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
function Read-Safely([scriptblock]$Read) {
    try { & $Read } catch { $null }
}
$cpu = Read-Safely { (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime }
$os = Read-Safely { Get-CimInstance Win32_OperatingSystem }
$uptime = Read-Safely {
    if ($os -and $os.LastBootUpTime) {
        [long][Math]::Max(0, ((Get-Date) - $os.LastBootUpTime).TotalSeconds)
    }
}
$cpuName = Read-Safely { (Get-CimInstance Win32_Processor | Select-Object -First 1).Name }
$memory = if ($os -and $os.TotalVisibleMemorySize -gt 0) {
    @{total_bytes = [long]$os.TotalVisibleMemorySize * 1024; used_bytes = [long]($os.TotalVisibleMemorySize - $os.FreePhysicalMemory) * 1024}
} else { $null }
$volumes = @(Read-Safely {
    Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | Where-Object { $_.Size -gt 0 } | ForEach-Object {
        @{ name = $_.DeviceID; total_bytes = [long]$_.Size; free_bytes = [long]$_.FreeSpace }
    }
})
$adapters = @(Read-Safely {
    Get-NetAdapter -Physical | Where-Object Status -eq 'Up' | ForEach-Object {
        $adapter = $_
        $stats = Get-NetAdapterStatistics -Name $adapter.Name -ErrorAction Stop
        @{ name = $adapter.Name; rx_bytes = [long]$stats.ReceivedBytes; tx_bytes = [long]$stats.SentBytes }
    }
})
$gpu = Read-Safely {
    $smi = Get-Command nvidia-smi.exe -ErrorAction Stop
    $line = & $smi.Source '--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total' '--format=csv,noheader,nounits' | Select-Object -First 1
    if ($LASTEXITCODE -ne 0 -or -not $line) { throw 'GPU telemetry unavailable' }
    $fields = $line.Split(',') | ForEach-Object { $_.Trim() }
    function Number-OrNull($value) { $n = 0.0; if ([double]::TryParse($value, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$n)) { $n } else { $null } }
    if ($fields.Count -ne 5) { throw 'Unexpected GPU reading' }
    @{name=$fields[0]; utilization=Number-OrNull $fields[1]; temperature_c=Number-OrNull $fields[2]; used_mib=Number-OrNull $fields[3]; total_mib=Number-OrNull $fields[4]}
}
@{cpu_percent=$cpu; cpu_name=$cpuName; uptime_seconds=$uptime; memory=$memory; volumes=@($volumes | Where-Object { $_ }); adapters=@($adapters | Where-Object { $_ }); gpu=$gpu} | ConvertTo-Json -Depth 5 -Compress
