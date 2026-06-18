Add-Type -AssemblyName System.Drawing
$img1 = [System.Drawing.Image]::FromFile('d:\2 0 2 6\arc system jsf\src\assets\pdf-header.png')
$img1.Save('d:\2 0 2 6\arc system jsf\src\assets\pdf-header-clean.png', [System.Drawing.Imaging.ImageFormat]::Png)
$img1.Dispose()

$img2 = [System.Drawing.Image]::FromFile('d:\2 0 2 6\arc system jsf\src\assets\pdf-footer.png')
$img2.Save('d:\2 0 2 6\arc system jsf\src\assets\pdf-footer-clean.png', [System.Drawing.Imaging.ImageFormat]::Png)
$img2.Dispose()
