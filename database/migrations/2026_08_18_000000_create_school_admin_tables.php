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
        // 1. Classes
        Schema::create('classes', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();
        });

        // 2. Students (Siswa)
        Schema::create('siswas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->string('name');
            $table->string('nisn')->nullable();
            $table->enum('jk', ['L', 'P']);
            $table->string('agama')->nullable();
            $table->string('tempat_lahir')->nullable();
            $table->date('tanggal_lahir')->nullable();
            $table->text('alamat')->nullable();
            $table->string('nama_ayah')->nullable();
            $table->string('nama_ibu')->nullable();
            $table->string('hp_ortu')->nullable();
            $table->string('foto')->nullable();
            $table->timestamps();
        });

        // 3. Subjects (Mapel)
        Schema::create('mapels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('name');
            $table->timestamps();
        });

        // 4. Grading Columns (Dynamic columns for Mapel grading)
        Schema::create('grading_columns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('mapel_id')->constrained('mapels')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('name');
            $table->timestamps();
        });

        // 5. Grades (Nilai)
        Schema::create('nilais', function (Blueprint $table) {
            $table->id();
            $table->foreignId('siswa_id')->constrained('siswas')->onDelete('cascade');
            $table->foreignId('grading_column_id')->constrained('grading_columns')->onDelete('cascade');
            $table->decimal('value', 5, 2)->nullable();
            $table->timestamps();
        });

        // 6. Attendance (Absen)
        Schema::create('absensis', function (Blueprint $table) {
            $table->id();
            $table->foreignId('siswa_id')->constrained('siswas')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->date('tanggal');
            $table->enum('status', ['hadir', 'sakit', 'izin', 'alpa']);
            $table->timestamps();
        });

        // 7. Journals (Jurnal Guru)
        Schema::create('jurnals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->date('tanggal');
            $table->string('mapel_name')->nullable();
            $table->text('materi');
            $table->timestamps();
        });

        // 8. Schedules (Jadwal Pelajaran)
        Schema::create('jadwals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->enum('hari', ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']);
            $table->string('mapel_name');
            $table->string('jam_mulai')->nullable();
            $table->string('jam_selesai')->nullable();
            $table->timestamps();
        });

        // 9. Piket Schedules (Jadwal Piket Kelas)
        Schema::create('jadwal_pikets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('hari');
            $table->foreignId('siswa_id')->constrained('siswas')->onDelete('cascade');
            $table->timestamps();
        });

        // 10. Violations (Pelanggaran Siswa)
        Schema::create('pelanggarans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('siswa_id')->constrained('siswas')->onDelete('cascade');
            $table->date('tanggal');
            $table->string('kategori');
            $table->text('deskripsi');
            $table->text('tindakan');
            $table->timestamps();
        });

        // 11. Classroom Inventory (Inventaris Kelas)
        Schema::create('inventaris', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('nama_barang');
            $table->integer('jumlah');
            $table->string('kondisi');
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });

        // 12. Book Loans (Peminjaman Buku)
        Schema::create('peminjamans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('siswa_id')->constrained('siswas')->onDelete('cascade');
            $table->date('tanggal_pinjam');
            $table->date('tanggal_kembali')->nullable();
            $table->string('judul_buku');
            $table->enum('status', ['Dipinjam', 'Dikembalikan'])->default('Dipinjam');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('peminjamans');
        Schema::dropIfExists('inventaris');
        Schema::dropIfExists('pelanggarans');
        Schema::dropIfExists('jadwal_pikets');
        Schema::dropIfExists('jadwals');
        Schema::dropIfExists('jurnals');
        Schema::dropIfExists('absensis');
        Schema::dropIfExists('nilais');
        Schema::dropIfExists('grading_columns');
        Schema::dropIfExists('mapels');
        Schema::dropIfExists('siswas');
        Schema::dropIfExists('classes');
    }
};
