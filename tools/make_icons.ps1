# Generate shogi-piece icons for the extension (ASCII-only source to avoid
# Windows PowerShell 5.1 encoding issues with non-ASCII characters).
Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"
$outDir = Join-Path (Split-Path $PSScriptRoot -Parent) "icons"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$fontName = "MS Gothic"
Write-Host "Font: $fontName"

function New-ShogiIcon {
  param(
    [int]$FinalSize,
    [string]$FillHex,
    [string]$BorderHex,
    [string]$TextHex,
    [string]$OutPath
  )
  $S = 512
  $bmp = New-Object System.Drawing.Bitmap($S, $S)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::Transparent)

  $w = [float]$S; $h = [float]$S
  # Pentagon shape like a shogi piece (apex on top, wide base)
  $pts = @(
    (New-Object System.Drawing.PointF([float]($w * 0.50), [float]($h * 0.05))),
    (New-Object System.Drawing.PointF([float]($w * 0.93), [float]($h * 0.72))),
    (New-Object System.Drawing.PointF([float]($w * 0.86), [float]($h * 0.96))),
    (New-Object System.Drawing.PointF([float]($w * 0.14), [float]($h * 0.96))),
    (New-Object System.Drawing.PointF([float]($w * 0.07), [float]($h * 0.72)))
  )
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddPolygon($pts)

  $fillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($FillHex))
  $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml($BorderHex), [float]($S * 0.05))
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.FillPath($fillBrush, $path)
  $g.DrawPath($pen, $path)

  # Kanji "shi" (U+6307) in the center
  $font = New-Object System.Drawing.Font($fontName, [float]($S * 0.40), [System.Drawing.FontStyle]::Bold)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($TextHex))
  $rect = New-Object System.Drawing.RectangleF([float]($w * 0.08), [float]($h * 0.28), [float]($w * 0.84), [float]($h * 0.62))
  $g.DrawString([string][char]0x6307, $font, $textBrush, $rect, $fmt)

  # Downscale and save
  $out = New-Object System.Drawing.Bitmap($FinalSize, $FinalSize)
  $og = [System.Drawing.Graphics]::FromImage($out)
  $og.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $og.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $og.DrawImage($bmp, 0, 0, $FinalSize, $FinalSize)
  $out.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)

  $og.Dispose(); $out.Dispose()
  $font.Dispose(); $fmt.Dispose(); $fillBrush.Dispose(); $textBrush.Dispose(); $pen.Dispose(); $path.Dispose(); $g.Dispose(); $bmp.Dispose()
  Write-Host "saved: $OutPath"
}

foreach ($size in @(16, 32, 48, 128)) {
  New-ShogiIcon -FinalSize $size -FillHex "#F0D9B5" -BorderHex "#7A5C33" -TextHex "#3E2B16" -OutPath (Join-Path $outDir "icon$size.png")
  New-ShogiIcon -FinalSize $size -FillHex "#D93A2B" -BorderHex "#8F1F14" -TextHex "#FFFFFF" -OutPath (Join-Path $outDir "alert$size.png")
}
Write-Host "DONE"
