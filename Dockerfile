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

# Install ekstensi PHP yang dibutuhkan Laravel (termasuk pdo_sqlite)
RUN docker-php-ext-install pdo_mysql pdo_sqlite mbstring exif pcntl bcmath gd zip

# Salin Composer dari image resmi
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Tentukan direktori kerja
WORKDIR /var/www/html

# Salin seluruh file proyek ke dalam kontainer
COPY . .

# Salin konfigurasi Nginx
COPY docker/nginx.conf /etc/nginx/sites-available/default

# Atur hak akses folder storage, cache, dan database agar bisa ditulis
RUN mkdir -p /var/www/html/database && \
    touch /var/www/html/database/database.sqlite && \
    chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache /var/www/html/database

# Salin dan berikan izin eksekusi pada script start.sh
COPY docker/start.sh /start.sh
RUN chmod +x /start.sh

# Port web standar
EXPOSE 80

# Jalankan layanan lewat script
CMD ["/start.sh"]