# Solar Planner Localhost Server Launcher (Backend API + Next.js Frontend)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path "backend\.env") -and (Test-Path "backend\.env.example")) {
    Copy-Item "backend\.env.example" "backend\.env"
}

if (-not (Test-Path "frontend\.env.local") -and (Test-Path "frontend\.env.example")) {
    Copy-Item "frontend\.env.example" "frontend\.env.local"
}

if (-not (Test-Path "backend\node_modules")) {
    Write-Host "Installing backend dependencies..."
    npm --prefix backend install
}

if (-not (Test-Path "backend\dist\main.js")) {
    Write-Host "Generating Prisma client and building backend..."
    npm --prefix backend run prisma:generate
    npm --prefix backend run build
}

if (-not (Test-Path "backend\prisma\solar_planner.db")) {
    Write-Host "Initializing local SQLite database and seeding sample data..."
    npm --prefix backend run prisma:push
    npm --prefix backend run prisma:seed
}

if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..."
    npm --prefix frontend install
}

if (-not (Test-Path "frontend\.next\BUILD_ID")) {
    Write-Host "Building Next.js frontend..."
    npm --prefix frontend run build
}

Write-Host "Starting Solar Planner Backend API on http://127.0.0.1:4000/api (Swagger: /api/docs)..."
$backendProc = Start-Process -FilePath "node" -ArgumentList "dist/main.js" -WorkingDirectory "$PSScriptRoot\backend" -PassThru -NoNewWindow

try {
    Write-Host "Starting Solar Planner Frontend on http://127.0.0.1:3000 ..."
    npm --prefix frontend run start
}
finally {
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force
    }
}
