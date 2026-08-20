#!/usr/bin/env bash
set -o errexit

pip install --upgrade pip setuptools wheel
pip install -r backend/requirements.txt

cd frontend
npm install
npm run build
cd ..

cd backend
python manage.py migrate --noinput
python manage.py collectstatic --noinput
python manage.py shell -c "
from accounts.models import User;
User.objects.filter(is_superuser=True).exists() or User.objects.create_superuser('admin@aicode.com', 'admin12345', first_name='Admin', last_name='User')
" || true
cd ..
