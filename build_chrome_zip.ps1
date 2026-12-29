Param(
    [Parameter(Mandatory = $true)][string]$SourceDir,
    [Parameter(Mandatory = $true)][string]$OutPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (-not (Test-Path -LiteralPath $SourceDir -PathType Container)) {
    Write-Error "Source directory not found: $SourceDir"
    exit 1
}

$sourceFull = (Resolve-Path -LiteralPath $SourceDir).ProviderPath.TrimEnd('\', '/')
$outFull = [System.IO.Path]::GetFullPath($OutPath)
$outDir = [System.IO.Path]::GetDirectoryName($outFull)
if ($outDir -and -not (Test-Path -LiteralPath $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$excludedNames = @('.git', '.gitignore', '.DS_Store', 'Thumbs.db')

$files = Get-ChildItem -LiteralPath $sourceFull -Recurse -File -Force | Where-Object {
    $full = $_.FullName
    if ($full -ieq $outFull) { return $false }
    if ($excludedNames -contains $_.Name) { return $false }
    if ($_.Extension -ieq '.zip') { return $false }
    $relCheck = $full.Substring($sourceFull.Length).TrimStart('\', '/')
    if ($relCheck -match '(^|[\\/])\.git([\\/]|$)') { return $false }
    return $true
}

if (-not $files -or @($files).Count -eq 0) {
    Write-Error "No files to compress in $sourceFull"
    exit 1
}

if (Test-Path -LiteralPath $outFull) {
    Remove-Item -LiteralPath $outFull -Force
}

$zip = $null
try {
    $zip = [System.IO.Compression.ZipFile]::Open($outFull, [System.IO.Compression.ZipArchiveMode]::Create)
    foreach ($file in $files) {
        $rel = $file.FullName.Substring($sourceFull.Length + 1)
        $entryName = $rel -replace '\\', '/'
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip,
            $file.FullName,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
}
catch {
    Write-Error "Failed to create ZIP archive: $($_.Exception.Message)"
    exit 1
}
finally {
    if ($zip -ne $null) {
        $zip.Dispose()
    }
}

Write-Host "Created $outFull"
