<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->enum('role', ['kepsek', 'guru_kelas', 'guru_mapel'])->default('guru_kelas');
            $table->boolean('is_approved')->default(false);
            $table->string('nip')->nullable();
            $table->string('jabatan')->nullable();
            $table->string('hp')->nullable();
            $table->string('motto')->nullable();
            $table->text('alamat')->nullable();
            $table->string('foto')->nullable();
            $table->string('logo_kiri')->nullable();
            $table->string('logo_kanan')->nullable();
            $table->string('school_name')->nullable();
            $table->text('visi_sekolah')->nullable();
            $table->text('misi_sekolah')->nullable();
            $table->string('tahun_pelajaran')->default('2025/2026');
            $table->string('semester_aktif')->default('Ganjil');
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};
