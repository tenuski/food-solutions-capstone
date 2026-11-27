@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js 22.13 o superior. Instalelo desde nodejs.org & pause & exit /b 1)
echo Version de Node:
node -v
if not exist node_modules\vinext (
  echo Instalando dependencias, solo la primera vez. Puede tardar varios minutos...
  call npm install --legacy-peer-deps || goto :error
)
call node scripts\setup-local.mjs || goto :error
call npm run build || goto :error
call npm run db:local || goto :error
call node scripts\seed-demo-sales.mjs || goto :error
call node --import ./scripts/sites-env.mjs node_modules\wrangler\bin\wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file scripts/seed-demo-rules.sql || goto :error
echo.
echo ==============================================
echo  Panel: http://localhost:5173/admin
echo  Usuario: dejar vacio
echo  Contrasena (lo que va despues del signo =):
type .dev.vars
echo.
echo  No cierre esta ventana mientras use el sistema.
echo ==============================================
start "" /min cmd /c "timeout /t 15 >nul & start http://localhost:5173/admin"
call npm run dev
pause
exit /b 0
:error
echo.
echo Algo fallo. Tome una captura de esta ventana y enviela.
pause
exit /b 1
