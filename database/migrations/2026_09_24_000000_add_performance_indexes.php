<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for performance indexes on low-spec hardware (e.g. STB Armbian).
     */
    public function up(): void
    {
        Schema::table('nilais', function (Blueprint $table) {
            $table->index(['siswa_id', 'grading_column_id'], 'idx_nilais_siswa_col');
        });

        Schema::table('absensis', function (Blueprint $table) {
            $table->index(['siswa_id', 'tanggal'], 'idx_absensis_siswa_tgl');
        });

        Schema::table('jurnals', function (Blueprint $table) {
            $table->index(['class_id', 'user_id', 'tanggal'], 'idx_jurnals_class_user_tgl');
        });

        Schema::table('jadwals', function (Blueprint $table) {
            $table->index(['class_id', 'user_id'], 'idx_jadwals_class_user');
        });

        Schema::table('jadwal_pikets', function (Blueprint $table) {
            $table->index(['class_id', 'user_id', 'hari'], 'idx_pikets_class_user_hari');
        });

        Schema::table('pelanggarans', function (Blueprint $table) {
            $table->index(['class_id', 'user_id'], 'idx_pelanggarans_class_user');
        });

        Schema::table('inventaris', function (Blueprint $table) {
            $table->index(['class_id', 'user_id'], 'idx_inventaris_class_user');
        });

        Schema::table('peminjamans', function (Blueprint $table) {
            $table->index(['class_id', 'user_id'], 'idx_peminjamans_class_user');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('nilais', function (Blueprint $table) {
            $table->dropIndex('idx_nilais_siswa_col');
        });

        Schema::table('absensis', function (Blueprint $table) {
            $table->dropIndex('idx_absensis_siswa_tgl');
        });

        Schema::table('jurnals', function (Blueprint $table) {
            $table->dropIndex('idx_jurnals_class_user_tgl');
        });

        Schema::table('jadwals', function (Blueprint $table) {
            $table->dropIndex('idx_jadwals_class_user');
        });

        Schema::table('jadwal_pikets', function (Blueprint $table) {
            $table->dropIndex('idx_pikets_class_user_hari');
        });

        Schema::table('pelanggarans', function (Blueprint $table) {
            $table->dropIndex('idx_pelanggarans_class_user');
        });

        Schema::table('inventaris', function (Blueprint $table) {
            $table->dropIndex('idx_inventaris_class_user');
        });

        Schema::table('peminjamans', function (Blueprint $table) {
            $table->dropIndex('idx_peminjamans_class_user');
        });
    }
};
