<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Users (Kepsek, Guru Kelas, Guru Mapel)
        $schoolName = 'SD Negeri 007 Long Ikis';
        $visi = 'Terwujudnya sekolah yang unggul, berkarakter, mandiri, dan berwawasan lingkungan.';
        $misi = "1. Menyelenggarakan pembelajaran yang aktif, kreatif dan inovatif.\n2. Menanamkan nilai-nilai karakter bangsa melalui kegiatan pembiasaan.\n3. Mengembangkan potensi diri secara mandiri melalui kegiatan ekstrakurikuler.\n4. Memelihara kelestarian lingkungan sekolah.";

        $kepsekId = DB::table('users')->insertGetId([
            'name' => 'H. Mulyadi, M.Pd.',
            'email' => 'kepsek@sekolah.id',
            'password' => Hash::make('password'),
            'role' => 'kepsek',
            'is_approved' => true,
            'nip' => '197405122000031002',
            'jabatan' => 'Kepala Sekolah',
            'school_name' => $schoolName,
            'visi_sekolah' => $visi,
            'misi_sekolah' => $misi,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $guruKelasId = DB::table('users')->insertGetId([
            'name' => 'Rahmat Sutanto, S.Pd',
            'email' => 'guru_kelas@sekolah.id',
            'password' => Hash::make('password'),
            'role' => 'guru_kelas',
            'is_approved' => true,
            'nip' => '198608172010011003',
            'jabatan' => 'Guru Kelas VI',
            'motto' => 'Pendidikan adalah tiket ke masa depan.',
            'school_name' => $schoolName,
            'visi_sekolah' => $visi,
            'misi_sekolah' => $misi,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $guruMapelId = DB::table('users')->insertGetId([
            'name' => 'Siti Rahma, S.Pd',
            'email' => 'guru_mapel@sekolah.id',
            'password' => Hash::make('password'),
            'role' => 'guru_mapel',
            'is_approved' => true,
            'nip' => '198902142015042001',
            'jabatan' => 'Guru Mapel PJOK',
            'motto' => 'Men sana in corpore sano.',
            'school_name' => $schoolName,
            'visi_sekolah' => $visi,
            'misi_sekolah' => $misi,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 2. Seed Class for Guru Kelas
        $kelasId = DB::table('classes')->insertGetId([
            'name' => 'Kelas VI A',
            'user_id' => $guruKelasId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Seed Students (Siswa) for the Class
        $siswas = [
            ['name' => 'Ahmad Fauzi', 'nisn' => '0123456789', 'jk' => 'L', 'agama' => 'Islam', 'tempat_lahir' => 'Long Ikis', 'tanggal_lahir' => '2014-05-10', 'alamat' => 'Jl. Merdeka No. 12', 'nama_ayah' => 'Budi', 'nama_ibu' => 'Ani', 'hp_ortu' => '081234567890'],
            ['name' => 'Bunga Lestari', 'nisn' => '0123456790', 'jk' => 'P', 'agama' => 'Islam', 'tempat_lahir' => 'Long Ikis', 'tanggal_lahir' => '2014-09-15', 'alamat' => 'Jl. Melati No. 4', 'nama_ayah' => 'Candra', 'nama_ibu' => 'Dewi', 'hp_ortu' => '081234567891'],
            ['name' => 'Daniel Christian', 'nisn' => '0123456791', 'jk' => 'L', 'agama' => 'Kristen', 'tempat_lahir' => 'Balikpapan', 'tanggal_lahir' => '2014-03-22', 'alamat' => 'Jl. Sudirman No. 45', 'nama_ayah' => 'Edi', 'nama_ibu' => 'Fanny', 'hp_ortu' => '081234567892'],
            ['name' => 'Eka Saputri', 'nisn' => '0123456792', 'jk' => 'P', 'agama' => 'Islam', 'tempat_lahir' => 'Long Ikis', 'tanggal_lahir' => '2014-11-05', 'alamat' => 'Jl. Mawar No. 8', 'nama_ayah' => 'Gani', 'nama_ibu' => 'Hana', 'hp_ortu' => '081234567893'],
            ['name' => 'Fajar Ramadhan', 'nisn' => '0123456793', 'jk' => 'L', 'agama' => 'Islam', 'tempat_lahir' => 'Long Ikis', 'tanggal_lahir' => '2014-07-30', 'alamat' => 'Jl. Dahlia No. 17', 'nama_ayah' => 'Indra', 'nama_ibu' => 'Jamilah', 'hp_ortu' => '081234567894'],
        ];

        $siswaIds = [];
        foreach ($siswas as $siswa) {
            $siswaIds[] = DB::table('siswas')->insertGetId(array_merge($siswa, [
                'class_id' => $kelasId,
                'created_at' => now(),
                'updated_at' => now(),
            ]));
        }

        // 4. Seed Subjects (Mapel)
        $mapels = [
            ['name' => 'Pendidikan Jasmani Olahraga dan Kesehatan (PJOK)', 'user_id' => $guruMapelId],
            ['name' => 'Matematika', 'user_id' => $guruKelasId],
            ['name' => 'Bahasa Indonesia', 'user_id' => $guruKelasId],
            ['name' => 'Ilmu Pengetahuan Alam', 'user_id' => $guruKelasId],
        ];

        $mapelIds = [];
        foreach ($mapels as $mapel) {
            $mapelIds[$mapel['name']] = DB::table('mapels')->insertGetId([
                'class_id' => $kelasId,
                'user_id' => $mapel['user_id'],
                'name' => $mapel['name'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 5. Seed Attendance (Absensi) for last 2 days
        $dates = [date('Y-m-d', strtotime('-1 day')), date('Y-m-d')];
        foreach ($dates as $date) {
            foreach ($siswaIds as $index => $sId) {
                // Guru kelas records attendance
                DB::table('absensis')->insert([
                    'siswa_id' => $sId,
                    'user_id' => $guruKelasId,
                    'tanggal' => $date,
                    'status' => $index === 3 ? 'sakit' : 'hadir',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        // 6. Seed Jurnal
        DB::table('jurnals')->insert([
            [
                'class_id' => $kelasId,
                'user_id' => $guruKelasId,
                'tanggal' => date('Y-m-d'),
                'mapel_name' => 'Matematika',
                'materi' => 'Perkalian dan pembagian pecahan biasa.',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'class_id' => $kelasId,
                'user_id' => $guruMapelId,
                'tanggal' => date('Y-m-d'),
                'mapel_name' => 'Pendidikan Jasmani Olahraga dan Kesehatan (PJOK)',
                'materi' => 'Kombinasi gerak dasar lokomotor dan manipulatif dalam bola basket.',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);

        // 7. Seed Schedules (Jadwal Pelajaran)
        $days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        foreach ($days as $day) {
            DB::table('jadwals')->insert([
                'class_id' => $kelasId,
                'user_id' => $guruKelasId,
                'hari' => $day,
                'mapel_name' => $day === 'Senin' ? 'Matematika' : 'Bahasa Indonesia',
                'jam_mulai' => '07:30',
                'jam_selesai' => '09:00',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 8. Seed Piket
        foreach ($siswaIds as $index => $sId) {
            $day = $days[$index % count($days)];
            DB::table('jadwal_pikets')->insert([
                'class_id' => $kelasId,
                'user_id' => $guruKelasId,
                'hari' => $day,
                'siswa_id' => $sId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 9. Seed Violations (Pelanggaran)
        DB::table('pelanggarans')->insert([
            'class_id' => $kelasId,
            'user_id' => $guruKelasId,
            'siswa_id' => $siswaIds[0],
            'tanggal' => date('Y-m-d', strtotime('-3 days')),
            'kategori' => 'Ringan',
            'deskripsi' => 'Terlambat masuk kelas setelah jam istirahat selama 15 menit.',
            'tindakan' => 'Diberikan teguran lisan dan nasehat.',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 10. Seed Inventory (Inventaris)
        DB::table('inventaris')->insert([
            [
                'class_id' => $kelasId,
                'user_id' => $guruKelasId,
                'nama_barang' => 'Papan Tulis Whiteboard',
                'jumlah' => 1,
                'kondisi' => 'Baik',
                'keterangan' => 'Hibah komite sekolah',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'class_id' => $kelasId,
                'user_id' => $guruKelasId,
                'nama_barang' => 'Kipas Angin Dinding',
                'jumlah' => 2,
                'kondisi' => 'Baik',
                'keterangan' => 'Satu unit berbunyi sedikit bising',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);

        // 11. Seed Book Loans (Peminjaman)
        DB::table('peminjamans')->insert([
            'class_id' => $kelasId,
            'user_id' => $guruKelasId,
            'siswa_id' => $siswaIds[1],
            'tanggal_pinjam' => date('Y-m-d', strtotime('-5 days')),
            'tanggal_kembali' => null,
            'judul_buku' => 'Buku Siswa Bahasa Indonesia Kelas VI',
            'status' => 'Dipinjam',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
