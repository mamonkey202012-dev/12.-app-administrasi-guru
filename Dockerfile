# ==============================================================================
# Tahap 1: Build Aset Frontend (React + Inertia + Vite + Tailwind)
# ==============================================================================
FROM node:20-alpine AS frontend

WORKDIR /app

# Salin file definisi dependensi npm
COPY package*.json ./

# Install dependensi frontend
RUN npm ci

# Salin seluruh source code untuk proses kompilasi Vite
COPY . .

# Build aset produksi (output akan berada di public/build)
RUN npm run build

# ==============================================================================
# Tahap 2: Image Produksi (PHP 8.2-FPM + Nginx)
# ==============================================================================
FROM php:8.2-fpm

# Install Nginx dan dependensi sistem (termasuk libsqlite3-dev untuk SQLite)
RUN apt-get update && apt-get install -y \
    nginx \
    git \
    unzip \
    libzip-dev \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    libsqlite3-dev \
    && rm -rf /var/lib/apt/lists/*

# Install ekstensi PHP yang dibutuhkan Laravel
RUN docker-php-ext-install pdo_mysql pdo_sqlite mbstring exif pcntl bcmath gd zip

# Salin Composer dari image resmi
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Tentukan direktori kerja aplikasi
WORKDIR /var/www/html

# Salin file dependensi composer terlebih dahulu untuk memanfaatkan Docker cache layer
COPY composer.json composer.lock ./

# Install dependensi PHP untuk production tanpa script (agar tidak error sebelum source code disalin)
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts

# Salin seluruh file proyek ke dalam kontainer
COPY . .

# Salin aset frontend hasil kompilasi dari Tahap 1
COPY --from=frontend /app/public/build ./public/build

# Jalankan dump-autoload untuk meregistrasikan service provider dan autoload class
RUN composer dump-autoload --optimize

# Salin konfigurasi Nginx
COPY docker/nginx.conf /etc/nginx/sites-available/default

# Atur hak akses folder storage, cache, dan database SQLite
RUN mkdir -p /var/www/html/database && \
    touch /var/www/html/database/database.sqlite && \
    chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache /var/www/html/database && \
    chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache /var/www/html/database

# Salin dan berikan izin eksekusi pada script start.sh
COPY docker/start.sh /start.sh
RUN chmod +x /start.sh

# Port web standar
EXPOSE 80

# Jalankan layanan lewat script
CMD ["/start.sh"]