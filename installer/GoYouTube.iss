; GoYouTube v0.5.0 — Inno Setup 6 installation script
; Build: & "C:\Users\Aneter-MiniPC\AppData\Local\Programs\Inno Setup 6\ISCC.exe" installer\GoYouTube.iss
#define MyAppName "GoYouTube"
#define MyAppVersion "0.5.0"
#define MyAppExe "GoYouTube.exe"
#define MyAppPublisher "aneterw"
#define MyAppURL "https://github.com/aneterw/GoYouTube"

[Setup]
AppId={{C7E3A5F2-9B41-4D8E-A6D2-3F5B8C1E0A77}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
DefaultDirName={autopf}\GoYouTube
DefaultGroupName=GoYouTube
DisableDirPage=auto
LicenseFile=..\LICENSE.md
OutputDir=output
OutputBaseFilename=GoYouTube-Setup-v{#MyAppVersion}
Compression=lzma2/max
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64compatible
WizardStyle=modern
PrivilegesRequired=admin
PrivilegesRequiredOverridesAllowed=dialog
SetupIconFile=..\build\windows\icon.ico

[Tasks]
Name: desktopicon; Description: "Create desktop shortcut"; GroupDescription: "Shortcut options:"

[Files]
Source: "..\build\bin\{#MyAppExe}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE.md"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\GoYouTube"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"
Name: "{group}\Uninstall GoYouTube"; Filename: "{app}\unins000.exe"
Name: "{autodesktop}\GoYouTube"; Filename: "{app}\{#MyAppExe}"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExe}"; Description: "Run GoYouTube"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
; Do NOT delete %APPDATA% user data; only clean the install directory
Type: files; Name: "{app}\{#MyAppExe}"
Type: files; Name: "{app}\LICENSE.md"
