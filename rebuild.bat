@echo off
echo Rebuilding ErgoGuard frontend only...
docker compose build --no-cache frontend
docker compose up -d --no-deps frontend
echo.
echo Done! Refresh http://localhost:3000
pause
