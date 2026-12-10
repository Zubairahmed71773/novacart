#!/usr/bin/env bash
# NovaCart backend - one-command setup for macOS / Linux:  bash setup.sh
set -e
echo "[1/5] Creating virtual environment..."
python3 -m venv venv
source venv/bin/activate
echo "[2/5] Installing packages..."
pip install --upgrade pip
pip install -r requirements.txt
echo "[3/5] Creating .env file..."
[ -f .env ] || cp .env.example .env
echo "[4/5] Creating the database (SQLite)..."
python manage.py makemigrations
python manage.py migrate
echo "[5/5] Adding demo data..."
python manage.py seed
echo ""
echo "All done! Start with:  source venv/bin/activate && python manage.py runserver"
