#!/usr/bin/env bash
# Build script used by Render.com (Build Command: ./build.sh)
set -o errexit

pip install --upgrade pip
pip install -r requirements.txt

python manage.py collectstatic --noinput
# Creates migration files if you forgot to commit them (harmless if they exist).
python manage.py makemigrations --noinput
python manage.py migrate --noinput
# Adds demo products, coupons and the admin/demo accounts (safe to run every deploy).
python manage.py seed
