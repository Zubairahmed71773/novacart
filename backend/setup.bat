@echo off
REM ============================================================
REM  NovaCart backend - one-click setup for Windows
REM  Double-click this file (or run "setup.bat" in this folder).
REM ============================================================
echo.
echo [1/5] Creating virtual environment...
python -m venv venv || goto :error
call venv\Scripts\activate

echo [2/5] Installing packages (this takes 1-2 minutes)...
python -m pip install --upgrade pip
pip install -r requirements.txt || goto :error

echo [3/5] Creating .env file...
if not exist .env copy .env.example .env

echo [4/5] Creating the database (SQLite)...
python manage.py makemigrations || goto :error
python manage.py migrate || goto :error

echo [5/5] Adding demo data...
python manage.py seed || goto :error

echo.
echo ===== All done! =====
echo Start the server with:   venv\Scripts\activate  then  python manage.py runserver
echo Admin login:  admin@novacart.com / Admin@12345
pause
exit /b 0

:error
echo.
echo Something went wrong. Read the red message above, or see docs\INSTALLATION.md (Troubleshooting).
pause
exit /b 1
