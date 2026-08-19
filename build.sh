#!/usr/bin/env bash
set -o errexit

# Install backend dependencies
pip install -r backend/requirements.txt

# Install frontend dependencies and build
cd frontend
npm install
npm run build
cd ..

# Run Django migrations and collectstatic
cd backend
python manage.py migrate --noinput
python manage.py collectstatic --noinput
python manage.py shell -c "
from accounts.models import User;
User.objects.filter(is_superuser=True).exists() or User.objects.create_superuser('admin@aicode.com', 'admin12345', first_name='Admin', last_name='User')
" || true
cd ..
