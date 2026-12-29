<#
  Opens every generated DOCX in real Microsoft Word (COM automation), invisibly and read-only.
  For each file it reports: opened without error, Word's page count, the PDF renderer's page
  count (from report.json), and saves Word's own PDF rendering to __output__\word\ for visual review.
  Requires Microsoft Word on Windows. Usage: pnpm verify:word
#>
$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot '..\tests\documents\__output__' | Resolve-Path
$wordDir = Join-Path $out 'word'
New-Item -ItemType Directory -Force $wordDir | Out-Null
$report = Get-Content (Join-Path $out 'report.json') -Raw | ConvertFrom-Json

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0   # wdAlertsNone: never block on a dialog
$results = @()
try {
  foreach ($file in Get-ChildItem $out -Filter *.docx) {
    $row = [ordered]@{ File = $file.BaseName; Opened = $false; WordPages = $null; PdfPages = $null; Match = $false; Error = $null }
    $row.PdfPages = ($report | Where-Object { $_.file -eq $file.BaseName }).pdfPages
    $doc = $null
    try {
      # Open(FileName, ConfirmConversions, ReadOnly, AddToRecentFiles, ..., Visible, OpenAndRepair, ..., NoEncodingDialog)
      $doc = $word.Documents.Open($file.FullName, $false, $true, $false, '', '', $false, '', '', 0, 0, $false, $false, 0, $true)
      $row.Opened = $true
      $doc.Repaginate()
      $row.WordPages = $doc.ComputeStatistics(2)   # wdStatisticPages
      $row.Match = ($row.WordPages -eq $row.PdfPages)
      # A plain string: Word hangs here when given Join-Path's wrapped output (found 2026-12-29).
      [string]$pdf = Join-Path $wordDir "$($file.BaseName).word.pdf"
      $doc.ExportAsFixedFormat($pdf, 17)   # wdExportFormatPDF
    } catch {
      $row.Error = $_.Exception.Message
    } finally {
      if ($doc) { $doc.Close(0) }   # wdDoNotSaveChanges
    }
    $results += [pscustomobject]$row
  }
} finally {
  $word.Quit()
  [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
$results | Format-Table -AutoSize
$results | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $wordDir 'word-report.json')
if ($results | Where-Object { -not $_.Opened }) { exit 1 }
