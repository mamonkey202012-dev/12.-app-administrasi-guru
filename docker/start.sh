#!/usr/bin/env bash
set -e

echo "🚀 Mempersiapkan kontainer Aplikasi Administrasi Guru..."

# Pastikan folder dan file database SQLite ada serta dapat ditulis oleh web server
mkdir -p /var/www/html/database
touch /var/www/html/database/database.sqlite
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache /var/www/html/database
chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache /var/www/html/database

# Buat symbolic link storage jika belum ada
php artisan storage:link || true

# Pastikan APP_KEY tersedia agar enkripsi session dan cookie berfungsi
if [ -z "$APP_KEY" ]; then
    if [ ! -f /var/www/html/.env ]; then
        touch /var/www/html/.env
    fi
    echo "⚠️ APP_KEY belum ditentukan di environment. Menghasilkan APP_KEY otomatis..."
    php artisan key:generate --force || true
fi

# Jalankan migrasi database otomatis saat kontainer dinyalakan
php artisan migrate --force || true

# Aktifkan WAL mode untuk SQLite agar performa baca-tulis tinggi di Armbian STB
php artisan tinker --execute="DB::statement('PRAGMA journal_mode=WAL;'); DB::statement('PRAGMA synchronous=NORMAL;');" || true

# Cache konfigurasi, route, dan view untuk performa maksimal
php artisan config:cache || true
php artisan route:cache || true
php artisan view:cache || true

echo "✅ Persiapan selesai. Menjalankan PHP-FPM dan Nginx..."

# Jalankan PHP-FPM di latar belakang
php-fpm -D

# Jalankan Nginx di depan agar kontainer tetap aktif
nginx -g "daemon off;"