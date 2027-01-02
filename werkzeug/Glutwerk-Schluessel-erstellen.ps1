# Erstellt den geheimen Schlüssel, mit dem Glutwerk-Launcher-Updates unterschrieben werden.
# Nur Foxy braucht das, und nur einmal. Benutzen: Rechtsklick auf die Datei -> "Mit PowerShell ausführen".
# Der geheime Schlüssel bleibt auf diesem PC und bei GitHub. Er gehört nie in einen Chat.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$test = $env:GLUTWERK_TEST -eq '1'
$url = 'https://github.com/tauri-apps/tauri/releases/download/tauri-cli-v2.13.1/cargo-tauri-x86_64-pc-windows-msvc.zip'
$summe = 'b4ecddd30c3150e0c9ca829a2b65d8c56e03adfb94bb9bb2437cafb2c0b32f3c'
$ordner = Join-Path $env:USERPROFILE 'Glutwerk-Schluessel'
$geheim = Join-Path $ordner 'GEHEIM-nicht-weitergeben.key'

function Warte($text) { if ($test) { Write-Host "[$text]" } else { Read-Host $text | Out-Null } }
# Kopieren, ohne dass der Text im Zwischenablage-Verlauf (Windows + V) landet
function Kopiere($text) {
  Add-Type -AssemblyName System.Windows.Forms
  $d = New-Object System.Windows.Forms.DataObject
  $d.SetText($text)
  $d.SetData('ExcludeClipboardContentFromMonitorProcessing', (New-Object IO.MemoryStream(, [byte[]](0, 0, 0, 0))))
  [System.Windows.Forms.Clipboard]::SetDataObject($d, $true, 10, 100)
}

try {
  Write-Host ''
  Write-Host '  GLUTWERK: Schlüssel für Launcher-Updates' -ForegroundColor Yellow
  Write-Host ''
  if (Test-Path $geheim) {
    Write-Host '  Du hast schon einen Schlüssel, ich nehme den.'
  } else {
    Write-Host '  Lade das offizielle Tauri-Werkzeug (8 MB) ...'
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ('glutwerk-' + [guid]::NewGuid())
    New-Item -ItemType Directory $tmp | Out-Null
    try {
      $zip = Join-Path $tmp 'w.zip'
      Invoke-WebRequest $url -OutFile $zip -UseBasicParsing
      if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $summe) { throw 'Die geladene Datei ist nicht die richtige. Bitte sag Claude Bescheid.' }
      Expand-Archive $zip (Join-Path $tmp 'w')
      New-Item -ItemType Directory -Force $ordner | Out-Null
      # Ausgabe nicht zeigen
      $p = Start-Process (Join-Path $tmp 'w\cargo-tauri.exe') -ArgumentList "signer generate --ci -w `"$geheim`"" -Wait -PassThru -WindowStyle Hidden
      if ($p.ExitCode -ne 0 -or -not (Test-Path "$geheim.pub")) { throw 'Der Schlüssel konnte nicht erstellt werden.' }
    } finally { Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue }
    Write-Host '  Schlüssel erstellt.' -ForegroundColor Green
  }

  Write-Host ''
  Write-Host '  SCHRITT 1: Geheimen Schlüssel bei GitHub eintragen' -ForegroundColor Yellow
  Write-Host '  Gleich öffnet sich GitHub. Dort:'
  Write-Host '    Name:    LAUNCHER_SCHLUESSEL  (abtippen)'
  Write-Host '    Secret:  ins Feld klicken und Strg + V drücken (wird mit dem nächsten Enter kopiert, danach nichts anderes kopieren)'
  Write-Host '    Dann auf "Add secret".'
  Write-Host '  Diesen Schlüssel nirgendwo anders einfügen, auch nicht im Chat.' -ForegroundColor Red
  Write-Host ''
  Warte '  Enter drücken, um GitHub zu öffnen'
  Kopiere ([IO.File]::ReadAllText($geheim).Trim())
  if (-not $test) { Start-Process 'https://github.com/foxy0561/glutwerk/settings/secrets/actions/new' }
  Warte '  Erst wenn du auf "Add secret" geklickt hast: Enter drücken'

  $offen = [IO.File]::ReadAllText("$geheim.pub").Trim()
  Kopiere $offen
  Write-Host ''
  Write-Host '  SCHRITT 2: Öffentlichen Schlüssel an Claude schicken' -ForegroundColor Yellow
  Write-Host '  Der hier ist NICHT geheim und jetzt kopiert. Im Chat Strg + V drücken und abschicken:'
  Write-Host ''
  Write-Host $offen -ForegroundColor Cyan
  Write-Host ''
  Write-Host '  SCHRITT 3: Sicherung' -ForegroundColor Yellow
  Write-Host "  Kopiere den Ordner $ordner auf einen USB-Stick."
  Write-Host '  Geht der Schlüssel verloren, muss jeder den Launcher einmal neu von Hand laden.'
  Write-Host ''
} catch {
  Write-Host ''
  Write-Host "  Das hat nicht geklappt: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host '  Mach ein Bild von diesem Fenster und schick es Claude.'
  Warte '  Enter zum Schließen'
  exit 1
}
Warte '  Fertig. Enter zum Schließen'
