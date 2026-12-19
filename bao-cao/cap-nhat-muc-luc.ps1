# Mở tệp bằng Word để cập nhật mục lục, lưu lại và xuất thêm bản PDF.
param($ten = "Bao-cao-PTTKHT-ban-sua.docx")
$tep = (Resolve-Path "$PSScriptRoot\..\$ten").Path
$word = New-Object -ComObject Word.Application
$word.Visible = $false; $word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($tep)
  foreach ($t in $doc.TablesOfContents) { $t.Update() }
  $doc.Save()
  $doc.ExportAsFixedFormat(($tep -replace '\.docx$', '.pdf'), 17)
  "Trang: " + $doc.ComputeStatistics(2)
  $doc.Close($false)
} finally { $word.Quit() }
