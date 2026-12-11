$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not $env:JWT_SECRET) { $env:JWT_SECRET = (node -e "console.log(require('crypto').randomBytes(32).toString('hex'))") }
if (-not $env:ADMIN_EMAIL) { $env:ADMIN_EMAIL = Read-Host 'Admin email' }
if (-not $env:ADMIN_PASSWORD) { $secure = Read-Host 'Admin password (local development)' -AsSecureString; $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password }
npm run dev
