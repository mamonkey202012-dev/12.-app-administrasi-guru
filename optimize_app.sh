#!/bin/bash
# ==============================================================================
# Script Akselerasi Performa untuk Armbian STB / Low-Spec Hardware
# ==============================================================================

echo "🚀 Memulai Optimasi Aplikasi Administrasi Guru untuk Armbian STB..."

# 1. Jalankan cache konfigurasi, route, view, dan event
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# 2. Aktifkan WAL mode pada SQLite untuk kecepatan baca-tulis tinggi di SD Card/eMMC
php artisan tinker --execute="DB::statement('PRAGMA journal_mode=WAL;'); DB::statement('PRAGMA synchronous=NORMAL;');"

# 3. Kompilasi asset frontend terkompresi
npm run build

echo "✅ Optimasi selesai! Aplikasi siap berjalan ultra-cepat di STB Armbian."
