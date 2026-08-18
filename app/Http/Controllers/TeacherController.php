<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\Mapel;
use App\Models\GradingColumn;
use App\Models\Nilai;
use App\Models\Absensi;
use App\Models\Jurnal;
use App\Models\Jadwal;
use App\Models\JadwalPiket;
use App\Models\Pelanggaran;
use App\Models\Inventaris;
use App\Models\Peminjaman;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class TeacherController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        
        // Fetch all classes globally so both roles can access them
        $classes = Kelas::orderBy('name', 'asc')->get()->map(function ($kelas) use ($user) {
            
            // Load students
            $siswaList = Siswa::where('class_id', $kelas->id)
                ->orderBy('name', 'asc')
                ->get()
                ->map(function ($s) {
                    return [
                        'id' => $s->id,
                        'nama' => $s->name,
                        'nisn' => $s->nisn,
                        'jk' => $s->jk,
                        'agama' => $s->agama,
                        'tempatLahir' => $s->tempat_lahir,
                        'tanggalLahir' => $s->tanggal_lahir,
                        'alamat' => $s->alamat,
                        'namaAyah' => $s->nama_ayah,
                        'namaIbu' => $s->nama_ibu,
                        'hpOrtu' => $s->hp_ortu,
                        'foto' => $s->foto ? asset('storage/' . $s->foto) : null,
                    ];
                });

            // Load subjects (mapels) created by this teacher
            $mapelList = Mapel::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->orderBy('name', 'asc')
                ->get();

            // Structure grades (nilaiPerMapel)
            $nilaiPerMapel = [];
            foreach ($mapelList as $mapel) {
                $columns = GradingColumn::where('class_id', $kelas->id)
                    ->where('mapel_id', $mapel->id)
                    ->where('user_id', $user->id)
                    ->get();

                $kolomNilai = $columns->map(function ($col) {
                    return [
                        'id' => 'col_' . $col->id,
                        'nama' => $col->name,
                    ];
                })->toArray();

                $nilaiData = [];
                foreach ($siswaList as $s) {
                    $studentGrades = [];
                    foreach ($columns as $col) {
                        $grade = Nilai::where('siswa_id', $s['id'])
                            ->where('grading_column_id', $col->id)
                            ->first();
                        if ($grade) {
                            $studentGrades['col_' . $col->id] = $grade->value;
                        }
                    }
                    if (!empty($studentGrades)) {
                        $nilaiData[$s['id']] = $studentGrades;
                    }
                }

                $nilaiPerMapel[$mapel->id] = [
                    'kolomNilai' => $kolomNilai,
                    'nilaiData' => $nilaiData,
                ];
            }

            // Load attendance (absenSiswa) recorded by this teacher
            $absenSiswa = Absensi::join('siswas', 'absensis.siswa_id', '=', 'siswas.id')
                ->where('siswas.class_id', $kelas->id)
                ->where('absensis.user_id', $user->id)
                ->select('absensis.id', 'absensis.siswa_id as siswaId', 'absensis.tanggal', 'absensis.status')
                ->get();

            // Load journals (jurnals) recorded by this teacher
            $jurnal = Jurnal::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->orderBy('tanggal', 'desc')
                ->get()
                ->map(function ($j) {
                    return [
                        'id' => $j->id,
                        'tanggal' => $j->tanggal,
                        'mapel' => $j->mapel_name,
                        'materi' => $j->materi,
                    ];
                });

            // Load schedules (jadwalPelajaran) configured by this teacher
            $jadwalPelajaran = Jadwal::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->get()
                ->map(function ($jd) {
                    return [
                        'id' => $jd->id,
                        'hari' => $jd->hari,
                        'mapel' => $jd->mapel_name,
                        'jamMulai' => $jd->jam_mulai,
                        'jamSelesai' => $jd->jam_selesai,
                    ];
                });

            // Load pikets (jadwalPiket)
            $piketRaw = JadwalPiket::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->get();
            $jadwalPiket = [
                'Senin' => [], 'Selasa' => [], 'Rabu' => [], 'Kamis' => [], 'Jumat' => [], 'Sabtu' => []
            ];
            foreach ($piketRaw as $p) {
                if (isset($jadwalPiket[$p->hari])) {
                    $jadwalPiket[$p->hari][] = (string)$p->siswa_id;
                }
            }

            // Load violations (pelanggaranSiswa)
            $pelanggaranSiswa = Pelanggaran::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->get()
                ->map(function ($p) {
                    return [
                        'id' => $p->id,
                        'siswaId' => $p->siswa_id,
                        'tanggal' => $p->tanggal,
                        'kategori' => $p->kategori,
                        'deskripsi' => $p->deskripsi,
                        'tindakan' => $p->tindakan,
                    ];
                });

            // Load inventory (inventarisKelas)
            $inventarisKelas = Inventaris::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->get()
                ->map(function ($iv) {
                    return [
                        'id' => $iv->id,
                        'nama_barang' => $iv->nama_barang,
                        'jumlah' => $iv->jumlah,
                        'kondisi' => $iv->kondisi,
                        'keterangan' => $iv->keterangan,
                    ];
                });

            // Load book loans (peminjamanBuku)
            $peminjamanBuku = Peminjaman::where('class_id', $kelas->id)
                ->where('user_id', $user->id)
                ->get()
                ->map(function ($pm) {
                    return [
                        'id' => $pm->id,
                        'siswaId' => $pm->siswa_id,
                        'tanggal_pinjam' => $pm->tanggal_pinjam,
                        'tanggal_kembali' => $pm->tanggal_kembali,
                        'judul_buku' => $pm->judul_buku,
                        'status' => $pm->status,
                    ];
                });

            return [
                'id' => $kelas->id,
                'nama' => $kelas->name,
                'siswa' => $siswaList,
                'mapel' => $mapelList,
                'nilaiPerMapel' => $nilaiPerMapel,
                'absenSiswa' => $absenSiswa,
                'rpp' => [], // Empty for now or mock data
                'jurnal' => $jurnal,
                'jadwalPelajaran' => $jadwalPelajaran,
                'jadwalPiket' => $jadwalPiket,
                'pelanggaranSiswa' => $pelanggaranSiswa,
                'inventarisKelas' => $inventarisKelas,
                'peminjamanBuku' => $peminjamanBuku,
            ];
        });

        // Load profile settings matching the structure expected
        $profile = [
            'namaAplikasi' => $user->school_name ? 'ADMINISTRASI ' . strtoupper($user->name) : 'ADMINISTRASI DIGITAL GURU',
            'namaSekolah' => $user->school_name ?? '',
            'namaGuru' => $user->name,
            'nip' => $user->nip ?? '',
            'jabatan' => $user->jabatan ?? '',
            'email' => $user->email,
            'hp' => $user->hp ?? '',
            'motto' => $user->motto ?? '',
            'alamat' => $user->alamat ?? '',
            'foto' => $user->foto ? asset('storage/' . $user->foto) : null,
            'logoKiri' => $user->logo_kiri ? asset('storage/' . $user->logo_kiri) : null,
            'logoKanan' => $user->logo_kanan ? asset('storage/' . $user->logo_kanan) : null,
            'tahunPelajaran' => $user->tahun_pelajaran ?? '2025/2026',
            'visiSekolah' => $user->visi_sekolah ?? '',
            'misiSekolah' => $user->misi_sekolah ?? '',
        ];

        return Inertia::render('TeacherDashboard', [
            'initialClasses' => $classes,
            'initialProfile' => $profile,
            'activeSemester' => $user->semester_aktif ?? 'Ganjil',
            'userRole' => $user->role,
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = Auth::user();
        $data = $request->validate([
            'namaGuru' => 'required|string|max:255',
            'namaSekolah' => 'nullable|string|max:255',
            'nip' => 'nullable|string|max:50',
            'jabatan' => 'nullable|string|max:255',
            'email' => 'required|email|unique:users,email,' . $user->id,
            'hp' => 'nullable|string|max:20',
            'motto' => 'nullable|string|max:255',
            'alamat' => 'nullable|string',
            'tahunPelajaran' => 'nullable|string|max:20',
            'semesterAktif' => 'nullable|string|in:Ganjil,Genap',
            'visiSekolah' => 'nullable|string',
            'misiSekolah' => 'nullable|string',
            'foto' => 'nullable|image|max:5120', // Max 5MB
            'logo_kiri' => 'nullable|image|max:5120',
            'logo_kanan' => 'nullable|image|max:5120',
        ]);

        if ($request->hasFile('foto')) {
            if ($user->foto) {
                Storage::disk('public')->delete($user->foto);
            }
            $path = $request->file('foto')->store('profiles', 'public');
            $user->foto = $path;
        }

        if ($request->hasFile('logo_kiri')) {
            if ($user->logo_kiri) {
                Storage::disk('public')->delete($user->logo_kiri);
            }
            $path = $request->file('logo_kiri')->store('logos', 'public');
            $user->logo_kiri = $path;
        }

        if ($request->hasFile('logo_kanan')) {
            if ($user->logo_kanan) {
                Storage::disk('public')->delete($user->logo_kanan);
            }
            $path = $request->file('logo_kanan')->store('logos', 'public');
            $user->logo_kanan = $path;
        }

        $user->update([
            'name' => $data['namaGuru'],
            'school_name' => $data['namaSekolah'],
            'nip' => $data['nip'],
            'jabatan' => $data['jabatan'],
            'email' => $data['email'],
            'hp' => $data['hp'],
            'motto' => $data['motto'],
            'alamat' => $data['alamat'],
            'tahun_pelajaran' => $data['tahunPelajaran'] ?? '2025/2026',
            'semester_aktif' => $data['semesterAktif'] ?? 'Ganjil',
            'visi_sekolah' => $data['visiSekolah'],
            'misi_sekolah' => $data['misiSekolah'],
        ]);

        return redirect()->back()->with('success', 'Profil guru berhasil diperbarui');
    }

    // Classes Actions
    public function storeClass(Request $request)
    {
        $request->validate(['name' => 'required|string|max:255']);
        Kelas::create([
            'name' => $request->name,
            'user_id' => Auth::id(),
        ]);
        return redirect()->back()->with('success', 'Kelas baru berhasil dibuat');
    }

    public function updateClass(Request $request, Kelas $class)
    {
        $request->validate(['name' => 'required|string|max:255']);
        $class->update(['name' => $request->name]);
        return redirect()->back()->with('success', 'Nama kelas berhasil diubah');
    }

    public function destroyClass(Kelas $class)
    {
        $class->delete();
        return redirect()->back()->with('success', 'Kelas berhasil dihapus');
    }

    // Students Actions
    public function storeSiswa(Request $request)
    {
        $data = $request->validate([
            'class_id' => 'required|exists:classes,id',
            'name' => 'required|string|max:255',
            'nisn' => 'nullable|string|max:20',
            'jk' => 'required|in:L,P',
            'agama' => 'nullable|string|max:50',
            'tempat_lahir' => 'nullable|string|max:255',
            'tanggal_lahir' => 'nullable|date',
            'alamat' => 'nullable|string',
            'nama_ayah' => 'nullable|string|max:255',
            'nama_ibu' => 'nullable|string|max:255',
            'hp_ortu' => 'nullable|string|max:20',
            'foto' => 'nullable|image|max:5120',
        ]);

        if ($request->hasFile('foto')) {
            $data['foto'] = $request->file('foto')->store('students', 'public');
        }

        Siswa::create($data);
        return redirect()->back()->with('success', 'Siswa berhasil ditambahkan');
    }

    public function updateSiswa(Request $request, Siswa $siswa)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'nisn' => 'nullable|string|max:20',
            'jk' => 'required|in:L,P',
            'agama' => 'nullable|string|max:50',
            'tempat_lahir' => 'nullable|string|max:255',
            'tanggal_lahir' => 'nullable|date',
            'alamat' => 'nullable|string',
            'nama_ayah' => 'nullable|string|max:255',
            'nama_ibu' => 'nullable|string|max:255',
            'hp_ortu' => 'nullable|string|max:20',
            'foto' => 'nullable|image|max:5120',
        ]);

        if ($request->hasFile('foto')) {
            if ($siswa->foto) {
                Storage::disk('public')->delete($siswa->foto);
            }
            $data['foto'] = $request->file('foto')->store('students', 'public');
        }

        $siswa->update($data);
        return redirect()->back()->with('success', 'Data siswa berhasil diubah');
    }

    public function destroySiswa(Siswa $siswa)
    {
        if ($siswa->foto) {
            Storage::disk('public')->delete($siswa->foto);
        }
        $siswa->delete();
        return redirect()->back()->with('success', 'Siswa berhasil dihapus');
    }

    public function destroyMultipleSiswa(Request $request)
    {
        $request->validate(['ids' => 'required|array', 'ids.*' => 'exists:siswas,id']);
        $students = Siswa::whereIn('id', $request->ids)->get();
        foreach ($students as $siswa) {
            if ($siswa->foto) {
                Storage::disk('public')->delete($siswa->foto);
            }
            $siswa->delete();
        }
        return redirect()->back()->with('success', count($students) . ' siswa berhasil dihapus');
    }

    // CSV Import Action
    public function importSiswaCSV(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'csv_file' => 'required|file|mimes:csv,txt|max:5120'
        ]);

        $file = $request->file('csv_file');
        $csvData = file_get_contents($file->getRealPath());
        $lines = explode("\n", $csvData);
        
        $header = null;
        $importedCount = 0;
        
        foreach ($lines as $line) {
            $data = str_getcsv($line, ";"); // Support semicolon or comma CSVs
            if (count($data) < 2) {
                $data = str_getcsv($line, ",");
            }
            
            if (!$header) {
                $header = array_map(function($h) {
                    return strtolower(trim(str_replace('"', '', $h)));
                }, $data);
                continue;
            }
            
            if (count($data) < 2 || empty($data[0])) continue;
            
            $row = array_combine(array_slice($header, 0, count($data)), $data);
            
            $name = $row['nama siswa'] ?? $row['nama'] ?? null;
            $jk = $row['jenis kelamin'] ?? $row['jk'] ?? null;
            
            if (!$name || !$jk) continue;
            
            // Format JK to L/P
            $jkVal = 'L';
            if (str_contains(strtoupper($jk), 'P') || str_contains(strtoupper($jk), 'WANITA')) {
                $jkVal = 'P';
            }

            Siswa::create([
                'class_id' => $request->class_id,
                'name' => trim(str_replace('"', '', $name)),
                'jk' => $jkVal,
                'nisn' => isset($row['nisn']) ? trim(str_replace('"', '', $row['nisn'])) : null,
                'agama' => isset($row['agama']) ? trim(str_replace('"', '', $row['agama'])) : null,
                'tempat_lahir' => isset($row['tempat lahir']) ? trim(str_replace('"', '', $row['tempat lahir'])) : null,
                'tanggal_lahir' => (isset($row['tanggal lahir']) && strtotime($row['tanggal lahir'])) ? date('Y-m-d', strtotime($row['tanggal lahir'])) : null,
                'alamat' => isset($row['alamat']) ? trim(str_replace('"', '', $row['alamat'])) : null,
                'nama_ayah' => isset($row['nama ayah']) ? trim(str_replace('"', '', $row['nama ayah'])) : null,
                'nama_ibu' => isset($row['nama ibu']) ? trim(str_replace('"', '', $row['nama ibu'])) : null,
                'hp_ortu' => isset($row['hp ortu']) ? trim(str_replace('"', '', $row['hp ortu'])) : null,
            ]);
            $importedCount++;
        }

        return redirect()->back()->with('success', "Berhasil mengimpor {$importedCount} siswa");
    }

    // Subjects (Mapels) Actions
    public function storeMapel(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'name' => 'required|string|max:255'
        ]);

        Mapel::create([
            'class_id' => $request->class_id,
            'user_id' => Auth::id(),
            'name' => $request->name,
        ]);
        return redirect()->back()->with('success', 'Mata pelajaran berhasil ditambahkan');
    }

    public function destroyMapel(Mapel $mapel)
    {
        $mapel->delete();
        return redirect()->back()->with('success', 'Mata pelajaran berhasil dihapus');
    }

    // Grading Columns Actions
    public function storeGradingColumn(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'mapel_id' => 'required|exists:mapels,id',
            'name' => 'required|string|max:255'
        ]);

        GradingColumn::create([
            'class_id' => $request->class_id,
            'mapel_id' => $request->mapel_id,
            'user_id' => Auth::id(),
            'name' => $request->name
        ]);
        return redirect()->back()->with('success', 'Kolom penilaian berhasil dibuat');
    }

    public function updateGradingColumn(Request $request, GradingColumn $column)
    {
        $request->validate(['name' => 'required|string|max:255']);
        $column->update(['name' => $request->name]);
        return redirect()->back()->with('success', 'Nama kolom penilaian berhasil diubah');
    }

    public function destroyGradingColumn(GradingColumn $column)
    {
        $column->delete();
        return redirect()->back()->with('success', 'Kolom penilaian berhasil dihapus');
    }

    // Grades Actions
    public function updateGrades(Request $request)
    {
        $request->validate([
            'grades' => 'required|array',
            'grades.*.siswa_id' => 'required|exists:siswas,id',
            'grades.*.grading_column_id' => 'required|exists:grading_columns,id',
            'grades.*.value' => 'nullable|numeric|min:0|max:100'
        ]);

        foreach ($request->grades as $gradeData) {
            Nilai::updateOrCreate(
                [
                    'siswa_id' => $gradeData['siswa_id'],
                    'grading_column_id' => $gradeData['grading_column_id']
                ],
                ['value' => $gradeData['value']]
            );
        }

        return redirect()->back()->with('success', 'Nilai siswa berhasil disimpan');
    }

    // Attendance Actions
    public function updateAttendance(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'tanggal' => 'required|date',
            'attendances' => 'required|array',
            'attendances.*.siswa_id' => 'required|exists:siswas,id',
            'attendances.*.status' => 'required|in:hadir,sakit,izin,alpa'
        ]);

        foreach ($request->attendances as $att) {
            Absensi::updateOrCreate(
                [
                    'siswa_id' => $att['siswa_id'],
                    'user_id' => Auth::id(),
                    'tanggal' => $request->tanggal
                ],
                ['status' => $att['status']]
            );
        }

        return redirect()->back()->with('success', 'Absensi siswa berhasil disimpan');
    }

    public function resetAttendance(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'tanggal' => 'required|date'
        ]);

        $siswaIds = Siswa::where('class_id', $request->class_id)->pluck('id');
        Absensi::whereIn('siswa_id', $siswaIds)
            ->where('user_id', Auth::id())
            ->where('tanggal', $request->tanggal)
            ->delete();

        return redirect()->back()->with('success', 'Absensi tanggal ini berhasil dikosongkan');
    }

    // Journals Actions
    public function storeJurnal(Request $request)
    {
        $data = $request->validate([
            'id' => 'nullable',
            'class_id' => 'required|exists:classes,id',
            'tanggal' => 'required|date',
            'mapel' => 'nullable|string',
            'materi' => 'required|string',
        ]);

        if (isset($data['id'])) {
            $jurnal = Jurnal::findOrFail($data['id']);
            $jurnal->update([
                'tanggal' => $data['tanggal'],
                'mapel_name' => $data['mapel'],
                'materi' => $data['materi']
            ]);
            $msg = 'Jurnal berhasil diperbarui';
        } else {
            Jurnal::create([
                'class_id' => $data['class_id'],
                'user_id' => Auth::id(),
                'tanggal' => $data['tanggal'],
                'mapel_name' => $data['mapel'],
                'materi' => $data['materi']
            ]);
            $msg = 'Jurnal berhasil ditambahkan';
        }

        return redirect()->back()->with('success', $msg);
    }

    public function destroyJurnal(Jurnal $jurnal)
    {
        $jurnal->delete();
        return redirect()->back()->with('success', 'Jurnal berhasil dihapus');
    }

    // Schedules Actions
    public function storeJadwal(Request $request)
    {
        $data = $request->validate([
            'class_id' => 'required|exists:classes,id',
            'hari' => 'required|in:Senin,Selasa,Rabu,Kamis,Jumat,Sabtu,Minggu',
            'mapel' => 'required|string|max:255',
            'jamMulai' => 'nullable|string',
            'jamSelesai' => 'nullable|string',
        ]);

        Jadwal::create([
            'class_id' => $data['class_id'],
            'user_id' => Auth::id(),
            'hari' => $data['hari'],
            'mapel_name' => $data['mapel'],
            'jam_mulai' => $data['jamMulai'],
            'jam_selesai' => $data['jamSelesai'],
        ]);

        return redirect()->back()->with('success', 'Jadwal pelajaran berhasil ditambahkan');
    }

    public function destroyJadwal(Jadwal $jadwal)
    {
        $jadwal->delete();
        return redirect()->back()->with('success', 'Jadwal pelajaran berhasil dihapus');
    }

    // Piket Action
    public function savePiket(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'hari' => 'required|string',
            'siswa_ids' => 'array',
            'siswa_ids.*' => 'exists:siswas,id'
        ]);

        // Delete existing piket for this day, class, and teacher
        JadwalPiket::where('class_id', $request->class_id)
            ->where('hari', $request->hari)
            ->where('user_id', Auth::id())
            ->delete();

        // Re-add
        if ($request->siswa_ids) {
            foreach ($request->siswa_ids as $sId) {
                JadwalPiket::create([
                    'class_id' => $request->class_id,
                    'user_id' => Auth::id(),
                    'hari' => $request->hari,
                    'siswa_id' => $sId
                ]);
            }
        }

        return redirect()->back()->with('success', 'Jadwal piket kelas berhasil disimpan');
    }

    // Violations Actions
    public function storeViolation(Request $request)
    {
        $data = $request->validate([
            'id' => 'nullable',
            'class_id' => 'required|exists:classes,id',
            'siswa_id' => 'required|exists:siswas,id',
            'tanggal' => 'required|date',
            'kategori' => 'required|string',
            'deskripsi' => 'required|string',
            'tindakan' => 'required|string'
        ]);

        if (isset($data['id'])) {
            $violation = Pelanggaran::findOrFail($data['id']);
            $violation->update($data);
            $msg = 'Laporan pelanggaran siswa berhasil diperbarui';
        } else {
            Pelanggaran::create(array_merge($data, ['user_id' => Auth::id()]));
            $msg = 'Laporan pelanggaran siswa berhasil ditambahkan';
        }

        return redirect()->back()->with('success', $msg);
    }

    public function destroyViolation(Pelanggaran $violation)
    {
        $violation->delete();
        return redirect()->back()->with('success', 'Laporan pelanggaran berhasil dihapus');
    }

    // Inventory Actions
    public function storeInventory(Request $request)
    {
        $data = $request->validate([
            'id' => 'nullable',
            'class_id' => 'required|exists:classes,id',
            'nama_barang' => 'required|string|max:255',
            'jumlah' => 'required|integer|min:1',
            'kondisi' => 'required|string',
            'keterangan' => 'nullable|string'
        ]);

        if (isset($data['id'])) {
            $inv = Inventaris::findOrFail($data['id']);
            $inv->update($data);
            $msg = 'Inventaris barang berhasil diperbarui';
        } else {
            Inventaris::create(array_merge($data, ['user_id' => Auth::id()]));
            $msg = 'Inventaris barang berhasil ditambahkan';
        }

        return redirect()->back()->with('success', $msg);
    }

    public function destroyInventory(Inventaris $inventory)
    {
        $inventory->delete();
        return redirect()->back()->with('success', 'Barang inventaris berhasil dihapus');
    }

    // Book Loans Actions
    public function storeLoan(Request $request)
    {
        $data = $request->validate([
            'id' => 'nullable',
            'class_id' => 'required|exists:classes,id',
            'siswa_id' => 'required|exists:siswas,id',
            'tanggal_pinjam' => 'required|date',
            'tanggal_kembali' => 'nullable|date',
            'judul_buku' => 'required|string|max:255',
            'status' => 'required|in:Dipinjam,Dikembalikan'
        ]);

        if (isset($data['id'])) {
            $loan = Peminjaman::findOrFail($data['id']);
            $loan->update($data);
            $msg = 'Catatan peminjaman buku berhasil diperbarui';
        } else {
            Peminjaman::create(array_merge($data, ['user_id' => Auth::id()]));
            $msg = 'Catatan peminjaman buku berhasil ditambahkan';
        }

        return redirect()->back()->with('success', $msg);
    }

    public function destroyLoan(Peminjaman $loan)
    {
        $loan->delete();
        return redirect()->back()->with('success', 'Catatan peminjaman berhasil dihapus');
    }

    // Reset Data Action
    public function resetClassData(Request $request)
    {
        $request->validate(['class_id' => 'required|exists:classes,id']);
        $classId = $request->class_id;
        $userId = Auth::id();

        // Reset operational data for this class and user
        Absensi::join('siswas', 'absensis.siswa_id', '=', 'siswas.id')
            ->where('siswas.class_id', $classId)
            ->where('absensis.user_id', $userId)
            ->delete();

        Jurnal::where('class_id', $classId)->where('user_id', $userId)->delete();
        Jadwal::where('class_id', $classId)->where('user_id', $userId)->delete();
        JadwalPiket::where('class_id', $classId)->where('user_id', $userId)->delete();
        Pelanggaran::where('class_id', $classId)->where('user_id', $userId)->delete();
        Inventaris::where('class_id', $classId)->where('user_id', $userId)->delete();
        Peminjaman::where('class_id', $classId)->where('user_id', $userId)->delete();

        // Clear grades
        $columns = GradingColumn::where('class_id', $classId)->where('user_id', $userId)->get();
        foreach ($columns as $col) {
            Nilai::where('grading_column_id', $col->id)->delete();
            $col->delete();
        }

        return redirect()->back()->with('success', 'Seluruh data kelas berhasil direset');
    }
}
