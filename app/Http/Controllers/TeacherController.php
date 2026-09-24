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
        
        // Fetch classes belonging to this teacher so data is isolated per account
        $classes = Kelas::where('user_id', $user->id)->orderBy('name', 'asc')->get()->map(function ($kelas) use ($user) {
            
            // Load students
            $siswaList = Siswa::where('class_id', $kelas->id)
                ->orderBy('name', 'asc')
                ->get()
                ->map(function ($s) {
                    return [
                        'id' => $s->id,
                        'nama' => $s->name,
                        'name' => $s->name,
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

            // Structure grades (nilaiPerMapel) via batch query to eliminate N+1 latency
            $siswaIds = $siswaList->pluck('id')->toArray();
            $nilaiPerMapel = [];

            if (!empty($siswaIds) && $mapelList->isNotEmpty()) {
                $allColumns = GradingColumn::where('class_id', $kelas->id)
                    ->whereIn('mapel_id', $mapelList->pluck('id'))
                    ->where('user_id', $user->id)
                    ->get();

                $allColumnIds = $allColumns->pluck('id')->toArray();

                $gradesMap = [];
                if (!empty($allColumnIds)) {
                    $allGrades = Nilai::whereIn('siswa_id', $siswaIds)
                        ->whereIn('grading_column_id', $allColumnIds)
                        ->get(['siswa_id', 'grading_column_id', 'value']);

                    foreach ($allGrades as $g) {
                        $gradesMap[$g->grading_column_id][$g->siswa_id] = $g->value;
                    }
                }

                foreach ($mapelList as $mapel) {
                    $columns = $allColumns->where('mapel_id', $mapel->id);

                    $kolomNilai = $columns->map(function ($col) {
                        return [
                            'id' => 'col_' . $col->id,
                            'nama' => $col->name,
                        ];
                    })->values()->toArray();

                    $nilaiData = [];
                    foreach ($columns as $col) {
                        $colGrades = $gradesMap[$col->id] ?? [];
                        foreach ($colGrades as $sId => $val) {
                            $nilaiData[$sId]['col_' . $col->id] = $val;
                        }
                    }

                    $nilaiPerMapel[$mapel->id] = [
                        'kolomNilai' => $kolomNilai,
                        'nilaiData' => $nilaiData,
                    ];
                }
            } else {
                foreach ($mapelList as $mapel) {
                    $nilaiPerMapel[$mapel->id] = [
                        'kolomNilai' => [],
                        'nilaiData' => [],
                    ];
                }
            }

            // Load attendance (absenSiswa) recorded by this teacher using indexed batch query
            $absenSiswa = !empty($siswaIds)
                ? Absensi::whereIn('siswa_id', $siswaIds)
                    ->where('user_id', $user->id)
                    ->select('id', 'siswa_id as siswaId', 'tanggal', 'status')
                    ->get()
                : collect([]);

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
                        'link_rpp' => $j->link_rpp,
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
                'name' => $kelas->name,
                'siswa' => $siswaList,
                'mapel' => $mapelList,
                'nilaiPerMapel' => $nilaiPerMapel,
                'absenSiswa' => $absenSiswa,
                'rpp' => [], // Empty for now or mock data
                'jurnal' => $jurnal,
                'jadwal' => $jadwalPelajaran,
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
            'namaKepsek' => $user->nama_kepsek ?? 'H. Mulyadi, M.Pd.',
            'nipKepsek' => $user->nip_kepsek ?? '197405122000031002',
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
            'namaKepsek' => 'nullable|string|max:255',
            'nipKepsek' => 'nullable|string|max:50',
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
            'nama_kepsek' => $data['namaKepsek'] ?? 'H. Mulyadi, M.Pd.',
            'nip_kepsek' => $data['nipKepsek'] ?? '197405122000031002',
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
        if ($class->user_id !== Auth::id()) abort(403, 'Akses ditolak: Kelas ini bukan milik Anda.');
        $request->validate(['name' => 'required|string|max:255']);
        $class->update(['name' => $request->name]);
        return redirect()->back()->with('success', 'Nama kelas berhasil diubah');
    }

    public function destroyClass(Kelas $class)
    {
        if ($class->user_id !== Auth::id()) abort(403, 'Akses ditolak: Kelas ini bukan milik Anda.');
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

        Kelas::where('id', $data['class_id'])->where('user_id', Auth::id())->firstOrFail();

        if ($request->hasFile('foto')) {
            $data['foto'] = $request->file('foto')->store('students', 'public');
        }

        Siswa::create($data);
        return redirect()->back()->with('success', 'Siswa berhasil ditambahkan');
    }

    public function updateSiswa(Request $request, Siswa $siswa)
    {
        if ($siswa->kelas->user_id !== Auth::id()) abort(403, 'Akses ditolak: Data siswa ini bukan milik kelas Anda.');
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
        if ($siswa->kelas->user_id !== Auth::id()) abort(403, 'Akses ditolak: Data siswa ini bukan milik kelas Anda.');
        if ($siswa->foto) {
            Storage::disk('public')->delete($siswa->foto);
        }
        $siswa->delete();
        return redirect()->back()->with('success', 'Siswa berhasil dihapus');
    }

    public function destroyMultipleSiswa(Request $request)
    {
        $request->validate(['ids' => 'required|array', 'ids.*' => 'exists:siswas,id']);
        $students = Siswa::whereIn('id', $request->ids)
            ->whereHas('kelas', fn($q) => $q->where('user_id', Auth::id()))
            ->get();
        foreach ($students as $siswa) {
            if ($siswa->foto) {
                Storage::disk('public')->delete($siswa->foto);
            }
            $siswa->delete();
        }
        return redirect()->back()->with('success', count($students) . ' siswa berhasil dihapus');
    }

    // CSV & Excel Import Action
    public function importSiswaCSV(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'csv_file' => 'required|file|max:10240'
        ]);

        $file = $request->file('csv_file');
        $csvData = file_get_contents($file->getRealPath());
        
        // Strip UTF-8 BOM if present
        $csvData = preg_replace('/\x{EF}\x{BB}\x{BF}/', '', $csvData);
        
        // Support various line endings (\r\n or \n or \r)
        $lines = preg_split('/\r\n|\r|\n/', $csvData);
        
        $header = null;
        $importedCount = 0;
        
        foreach ($lines as $line) {
            if (trim($line) === '') continue;
            
            $data = str_getcsv($line, ";"); // Support semicolon, comma, or tab
            if (count($data) < 2) {
                $data = str_getcsv($line, ",");
            }
            if (count($data) < 2) {
                $data = str_getcsv($line, "\t");
            }
            
            if (!$header) {
                $header = array_map(function($h) {
                    return strtolower(trim(str_replace(['"', "'"], '', $h)));
                }, $data);
                continue;
            }
            
            if (count($data) < 2 || empty($data[0])) continue;
            
            $row = array_combine(array_slice($header, 0, count($data)), array_slice($data, 0, count($header)));
            if (!$row) continue;

            $name = $row['nama siswa'] ?? $row['nama'] ?? $row['name'] ?? $row['nama_siswa'] ?? null;
            $jk = $row['jenis kelamin'] ?? $row['jk'] ?? $row['jenis_kelamin'] ?? $row['sex'] ?? $row['gender'] ?? null;
            
            if (!$name || !$jk) continue;
            
            // Format JK to L/P
            $jkVal = 'L';
            if (str_contains(strtoupper($jk), 'P') || str_contains(strtoupper($jk), 'PEREMPUAN') || str_contains(strtoupper($jk), 'WANITA')) {
                $jkVal = 'P';
            }

            $nisn = $row['nisn'] ?? $row['nis'] ?? null;
            $agama = $row['agama'] ?? null;
            $tempatLahir = $row['tempat lahir'] ?? $row['tempat_lahir'] ?? null;
            $tanggalLahirRaw = $row['tanggal lahir'] ?? $row['tanggal_lahir'] ?? $row['tgl_lahir'] ?? $row['tgl lahir'] ?? null;
            $alamat = $row['alamat'] ?? null;
            $namaAyah = $row['nama ayah'] ?? $row['nama_ayah'] ?? $row['ayah'] ?? null;
            $namaIbu = $row['nama ibu'] ?? $row['nama_ibu'] ?? $row['ibu'] ?? null;
            $hpOrtu = $row['hp ortu'] ?? $row['hp_ortu'] ?? $row['no_hp'] ?? $row['hp'] ?? $row['telepon'] ?? null;

            $tanggalLahir = null;
            if ($tanggalLahirRaw) {
                $tStr = trim(str_replace(['"', "'"], '', $tanggalLahirRaw));
                if (preg_match('/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/', $tStr, $matches)) {
                    $tanggalLahir = sprintf('%04d-%02d-%02d', $matches[3], $matches[2], $matches[1]);
                } elseif (strtotime($tStr)) {
                    $tanggalLahir = date('Y-m-d', strtotime($tStr));
                }
            }

            Siswa::create([
                'class_id' => $request->class_id,
                'name' => trim(str_replace(['"', "'"], '', $name)),
                'jk' => $jkVal,
                'nisn' => $nisn ? trim(str_replace(['"', "'"], '', $nisn)) : null,
                'agama' => $agama ? trim(str_replace(['"', "'"], '', $agama)) : 'Islam',
                'tempat_lahir' => $tempatLahir ? trim(str_replace(['"', "'"], '', $tempatLahir)) : null,
                'tanggal_lahir' => $tanggalLahir,
                'alamat' => $alamat ? trim(str_replace(['"', "'"], '', $alamat)) : null,
                'nama_ayah' => $namaAyah ? trim(str_replace(['"', "'"], '', $namaAyah)) : null,
                'nama_ibu' => $namaIbu ? trim(str_replace(['"', "'"], '', $namaIbu)) : null,
                'hp_ortu' => $hpOrtu ? trim(str_replace(['"', "'"], '', $hpOrtu)) : null,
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

        Kelas::where('id', $request->class_id)->where('user_id', Auth::id())->firstOrFail();

        Mapel::create([
            'class_id' => $request->class_id,
            'user_id' => Auth::id(),
            'name' => $request->name,
        ]);
        return redirect()->back()->with('success', 'Mata pelajaran berhasil ditambahkan');
    }

    public function destroyMapel(Mapel $mapel)
    {
        if ($mapel->user_id !== Auth::id()) abort(403, 'Akses ditolak: Mata pelajaran ini bukan milik Anda.');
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

        Kelas::where('id', $request->class_id)->where('user_id', Auth::id())->firstOrFail();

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
        if ($column->user_id !== Auth::id()) abort(403, 'Akses ditolak: Kolom penilaian ini bukan milik Anda.');
        $request->validate(['name' => 'required|string|max:255']);
        $column->update(['name' => $request->name]);
        return redirect()->back()->with('success', 'Nama kolom penilaian berhasil diubah');
    }

    public function destroyGradingColumn(GradingColumn $column)
    {
        if ($column->user_id !== Auth::id()) abort(403, 'Akses ditolak: Kolom penilaian ini bukan milik Anda.');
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
            'link_rpp' => 'nullable|string|max:500',
        ]);

        if (isset($data['id'])) {
            $jurnal = Jurnal::where('id', $data['id'])->where('user_id', Auth::id())->firstOrFail();
            $jurnal->update([
                'tanggal' => $data['tanggal'],
                'mapel_name' => $data['mapel'],
                'materi' => $data['materi'],
                'link_rpp' => $data['link_rpp'] ?? null,
            ]);
            $msg = 'Jurnal berhasil diperbarui';
        } else {
            Jurnal::create([
                'class_id' => $data['class_id'],
                'user_id' => Auth::id(),
                'tanggal' => $data['tanggal'],
                'mapel_name' => $data['mapel'],
                'materi' => $data['materi'],
                'link_rpp' => $data['link_rpp'] ?? null,
            ]);
            $msg = 'Jurnal berhasil ditambahkan';
        }

        return redirect()->back()->with('success', $msg);
    }

    public function destroyJurnal(Jurnal $jurnal)
    {
        if ($jurnal->user_id !== Auth::id()) abort(403, 'Akses ditolak.');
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
        if ($jadwal->user_id !== Auth::id()) abort(403, 'Akses ditolak.');
        $jadwal->delete();
        return redirect()->back()->with('success', 'Jadwal pelajaran berhasil dihapus');
    }

    // Import CSV Jadwal Pelajaran
    public function importJadwalCSV(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'csv_file' => 'required|file|max:5120',
        ]);

        $classId = $request->class_id;
        $userId = Auth::id();
        $file = $request->file('csv_file');
        $handle = fopen($file->getRealPath(), 'r');

        if (!$handle) {
            return redirect()->back()->with('error', 'Gagal membaca file CSV');
        }

        // Read header
        $header = fgetcsv($handle, 1000, ',');
        if ($header && count($header) == 1 && strpos($header[0], ';') !== false) {
            $header = explode(';', $header[0]);
        }

        $importedCount = 0;
        $validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

        while (($row = fgetcsv($handle, 1000, ',')) !== false) {
            if ($row && count($row) == 1 && strpos($row[0], ';') !== false) {
                $row = explode(';', $row[0]);
            }
            if ($row && count($row) >= 2) {
                $hari = ucfirst(strtolower(trim($row[0])));
                $mapel = trim($row[1] ?? '');
                $jamMulai = trim($row[2] ?? '07:30');
                $jamSelesai = trim($row[3] ?? '08:40');

                // Check if row is header
                if (strtolower($hari) === 'hari') {
                    continue;
                }

                if (in_array($hari, $validDays) && !empty($mapel)) {
                    Jadwal::create([
                        'class_id' => $classId,
                        'user_id' => $userId,
                        'hari' => $hari,
                        'mapel_name' => $mapel,
                        'jam_mulai' => $jamMulai,
                        'jam_selesai' => $jamSelesai,
                    ]);

                    // Make sure mapel exists in class subjects
                    Mapel::firstOrCreate([
                        'class_id' => $classId,
                        'name' => $mapel,
                    ], [
                        'user_id' => $userId,
                    ]);

                    $importedCount++;
                }
            }
        }
        fclose($handle);

        if ($importedCount === 0) {
            return redirect()->back()->with('error', 'Tidak ada data jadwal valid yang diimpor. Pastikan format CSV: Hari, Mata Pelajaran, Jam Mulai, Jam Selesai');
        }

        return redirect()->back()->with('success', "$importedCount Jadwal pelajaran berhasil diimpor dari file CSV!");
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

    public function savePiketAll(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:classes,id',
            'piket_data' => 'required|array',
        ]);

        $classId = $request->class_id;
        $userId = Auth::id();

        // Delete all piket for this class and teacher
        JadwalPiket::where('class_id', $classId)
            ->where('user_id', $userId)
            ->delete();

        // Re-add per day
        foreach ($request->piket_data as $hari => $siswaIds) {
            if (is_array($siswaIds)) {
                foreach ($siswaIds as $sId) {
                    JadwalPiket::create([
                        'class_id' => $classId,
                        'user_id' => $userId,
                        'hari' => $hari,
                        'siswa_id' => $sId
                    ]);
                }
            }
        }

        return redirect()->back()->with('success', 'Seluruh jadwal piket kelas berhasil diperbarui');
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
            $violation = Pelanggaran::where('id', $data['id'])->where('user_id', Auth::id())->firstOrFail();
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
        if ($violation->user_id !== Auth::id()) abort(403, 'Akses ditolak.');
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
            $inv = Inventaris::where('id', $data['id'])->where('user_id', Auth::id())->firstOrFail();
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
        if ($inventory->user_id !== Auth::id()) abort(403, 'Akses ditolak.');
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
            $loan = Peminjaman::where('id', $data['id'])->where('user_id', Auth::id())->firstOrFail();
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
        if ($loan->user_id !== Auth::id()) abort(403, 'Akses ditolak.');
        $loan->delete();
        return redirect()->back()->with('success', 'Catatan peminjaman berhasil dihapus');
    }

    // Reset Data Action
    public function resetClassData(Request $request)
    {
        $request->validate(['class_id' => 'required|exists:classes,id']);
        $classId = $request->class_id;
        $userId = Auth::id();

        Kelas::where('id', $classId)->where('user_id', $userId)->firstOrFail();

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

    // Export Backup JSON
    public function exportClassBackup(Request $request)
    {
        $request->validate(['class_id' => 'required|exists:classes,id']);
        $kelas = Kelas::findOrFail($request->class_id);
        $userId = Auth::id();
        $user = Auth::user();

        $siswas = Siswa::where('class_id', $kelas->id)->get();
        $mapels = Mapel::where('class_id', $kelas->id)->get();
        
        $absensis = Absensi::join('siswas', 'absensis.siswa_id', '=', 'siswas.id')
            ->where('siswas.class_id', $kelas->id)
            ->select('absensis.*', 'siswas.nisn')
            ->get();

        $jurnals = Jurnal::where('class_id', $kelas->id)->get();
        $jadwals = Jadwal::where('class_id', $kelas->id)->get();
        $jadwalPikets = JadwalPiket::where('class_id', $kelas->id)->get();
        $pelanggarans = Pelanggaran::where('class_id', $kelas->id)->get();
        $inventaris = Inventaris::where('class_id', $kelas->id)->get();
        $peminjamans = Peminjaman::where('class_id', $kelas->id)->get();
        $gradingColumns = GradingColumn::where('class_id', $kelas->id)->get();
        $nilais = Nilai::join('grading_columns', 'nilais.grading_column_id', '=', 'grading_columns.id')
            ->where('grading_columns.class_id', $kelas->id)
            ->select('nilais.*')
            ->get();

        $backupData = [
            'app' => 'Administrasi Digital Guru',
            'version' => '2.5',
            'backup_timestamp' => now()->toDateTimeString(),
            'tahun_pelajaran' => $user->tahun_pelajaran ?? '2025/2026',
            'class_name' => $kelas->name,
            'teacher_name' => $user->name,
            'siswas' => $siswas,
            'mapels' => $mapels,
            'absensis' => $absensis,
            'jurnals' => $jurnals,
            'jadwals' => $jadwals,
            'jadwal_pikets' => $jadwalPikets,
            'pelanggarans' => $pelanggarans,
            'inventaris' => $inventaris,
            'peminjamans' => $peminjamans,
            'grading_columns' => $gradingColumns,
            'nilais' => $nilais,
        ];

        $filename = 'Backup_' . preg_replace('/[^A-Za-z0-9_\-]/', '_', $kelas->name) . '_' . date('Y-m-d_H-i-s') . '.json';

        return response()->streamDownload(function () use ($backupData) {
            echo json_encode($backupData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }, $filename, [
            'Content-Type' => 'application/json',
        ]);
    }

    // Export Backup JSON for ALL Classes
    public function exportAllBackup(Request $request)
    {
        $userId = Auth::id();
        $user = Auth::user();
        
        $allClasses = Kelas::where('user_id', $user->id)->get();

        $classesData = [];
        foreach ($allClasses as $kelas) {
            $siswas = Siswa::where('class_id', $kelas->id)->get();
            $mapels = Mapel::where('class_id', $kelas->id)->get();
            
            $absensis = Absensi::join('siswas', 'absensis.siswa_id', '=', 'siswas.id')
                ->where('siswas.class_id', $kelas->id)
                ->select('absensis.*', 'siswas.nisn')
                ->get();

            $jurnals = Jurnal::where('class_id', $kelas->id)->get();
            $jadwals = Jadwal::where('class_id', $kelas->id)->get();
            $jadwalPikets = JadwalPiket::where('class_id', $kelas->id)->get();
            $pelanggarans = Pelanggaran::where('class_id', $kelas->id)->get();
            $inventaris = Inventaris::where('class_id', $kelas->id)->get();
            $peminjamans = Peminjaman::where('class_id', $kelas->id)->get();
            $gradingColumns = GradingColumn::where('class_id', $kelas->id)->get();
            $nilais = Nilai::join('grading_columns', 'nilais.grading_column_id', '=', 'grading_columns.id')
                ->where('grading_columns.class_id', $kelas->id)
                ->select('nilais.*')
                ->get();

            $classesData[] = [
                'class_info' => $kelas,
                'siswas' => $siswas,
                'mapels' => $mapels,
                'absensis' => $absensis,
                'jurnals' => $jurnals,
                'jadwals' => $jadwals,
                'jadwal_pikets' => $jadwalPikets,
                'pelanggarans' => $pelanggarans,
                'inventaris' => $inventaris,
                'peminjamans' => $peminjamans,
                'grading_columns' => $gradingColumns,
                'nilais' => $nilais,
            ];
        }

        $backupData = [
            'app' => 'Administrasi Digital Guru',
            'type' => 'GLOBAL_ALL_CLASSES',
            'version' => '2.5',
            'backup_timestamp' => now()->toDateTimeString(),
            'tahun_pelajaran' => $user->tahun_pelajaran ?? '2025/2026',
            'teacher_name' => $user->name,
            'total_classes' => count($classesData),
            'classes' => $classesData,
        ];

        $filename = 'Backup_Seluruh_Kelas_' . date('Y-m-d_H-i-s') . '.json';

        return response()->streamDownload(function () use ($backupData) {
            echo json_encode($backupData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }, $filename, [
            'Content-Type' => 'application/json',
        ]);
    }

    // Import / Restore Backup JSON (Tarik Data Semester)
    public function importClassBackup(Request $request)
    {
        $request->validate([
            'class_id' => 'required',
            'backup_file' => 'required|file|mimes:json,txt|max:10240',
            'import_mode' => 'required|in:students_only,full_restore',
        ]);

        $targetClassId = $request->class_id;
        $userId = Auth::id();
        $importMode = $request->import_mode;

        $content = file_get_contents($request->file('backup_file')->getRealPath());
        $data = json_decode($content, true);

        if (!$data) {
            return redirect()->back()->with('error', 'Format file backup JSON tidak valid atau rusak');
        }

        DB::beginTransaction();
        try {
            // Determine if global backup or single class backup
            $isGlobal = isset($data['type']) && $data['type'] === 'GLOBAL_ALL_CLASSES' && isset($data['classes']);
            $classListToProcess = $isGlobal ? $data['classes'] : [$data];

            foreach ($classListToProcess as $classPayload) {
                // If global backup, find or create corresponding class by name
                if ($isGlobal && isset($classPayload['class_info']['name'])) {
                    $className = $classPayload['class_info']['name'];
                    $targetClass = Kelas::firstOrCreate(['name' => $className], ['user_id' => $userId]);
                    $classId = $targetClass->id;
                } else {
                    $classId = $targetClassId;
                }

                $siswaIdMapping = [];
                if (isset($classPayload['siswas']) && is_array($classPayload['siswas'])) {
                    foreach ($classPayload['siswas'] as $s) {
                        $existing = Siswa::where('class_id', $classId)
                            ->where(function($q) use ($s) {
                                if (!empty($s['nisn'])) {
                                    $q->where('nisn', $s['nisn']);
                                } else {
                                    $q->where('name', $s['name']);
                                }
                            })->first();

                        if (!$existing) {
                            $newSiswa = Siswa::create([
                                'class_id' => $classId,
                                'name' => $s['name'],
                                'nisn' => $s['nisn'] ?? null,
                                'jk' => $s['jk'] ?? 'L',
                                'agama' => $s['agama'] ?? 'Islam',
                                'tempat_lahir' => $s['tempat_lahir'] ?? null,
                                'tanggal_lahir' => $s['tanggal_lahir'] ?? null,
                                'alamat' => $s['alamat'] ?? null,
                                'nama_ayah' => $s['nama_ayah'] ?? null,
                                'nama_ibu' => $s['nama_ibu'] ?? null,
                                'hp_ortu' => $s['hp_ortu'] ?? null,
                                'foto' => $s['foto'] ?? null,
                            ]);
                            $siswaIdMapping[$s['id']] = $newSiswa->id;
                        } else {
                            $existing->update([
                                'name' => $s['name'],
                                'jk' => $s['jk'] ?? $existing->jk,
                                'agama' => $s['agama'] ?? $existing->agama,
                                'tempat_lahir' => $s['tempat_lahir'] ?? $existing->tempat_lahir,
                                'tanggal_lahir' => $s['tanggal_lahir'] ?? $existing->tanggal_lahir,
                                'alamat' => $s['alamat'] ?? $existing->alamat,
                                'nama_ayah' => $s['nama_ayah'] ?? $existing->nama_ayah,
                                'nama_ibu' => $s['nama_ibu'] ?? $existing->nama_ibu,
                                'hp_ortu' => $s['hp_ortu'] ?? $existing->hp_ortu,
                            ]);
                            $siswaIdMapping[$s['id']] = $existing->id;
                        }
                    }
                }

                // Import Subjects (Mapel)
                $mapelIdMapping = [];
                if (isset($classPayload['mapels']) && is_array($classPayload['mapels'])) {
                    foreach ($classPayload['mapels'] as $m) {
                        $existingMapel = Mapel::firstOrCreate([
                            'class_id' => $classId,
                            'name' => $m['name'],
                        ], [
                            'user_id' => $userId,
                        ]);
                        if (isset($m['id'])) {
                            $mapelIdMapping[$m['id']] = $existingMapel->id;
                        }
                    }
                }

                // Full restore
                if ($importMode === 'full_restore') {
                    // Absensi
                    if (isset($classPayload['absensis']) && is_array($classPayload['absensis'])) {
                        foreach ($classPayload['absensis'] as $a) {
                            $newSId = $siswaIdMapping[$a['siswa_id']] ?? null;
                            if ($newSId) {
                                Absensi::updateOrCreate([
                                    'siswa_id' => $newSId,
                                    'user_id' => $userId,
                                    'tanggal' => $a['tanggal'],
                                ], [
                                    'status' => $a['status'],
                                ]);
                            }
                        }
                    }

                    // Jurnal
                    if (isset($classPayload['jurnals']) && is_array($classPayload['jurnals'])) {
                        foreach ($classPayload['jurnals'] as $j) {
                            Jurnal::updateOrCreate([
                                'class_id' => $classId,
                                'user_id' => $userId,
                                'tanggal' => $j['tanggal'],
                                'mapel_name' => $j['mapel_name'] ?? null,
                            ], [
                                'materi' => $j['materi'],
                                'link_rpp' => $j['link_rpp'] ?? null,
                            ]);
                        }
                    }

                    // Jadwal Pelajaran
                    if (isset($classPayload['jadwals']) && is_array($classPayload['jadwals'])) {
                        foreach ($classPayload['jadwals'] as $jd) {
                            Jadwal::updateOrCreate([
                                'class_id' => $classId,
                                'user_id' => $userId,
                                'hari' => $jd['hari'],
                                'mapel_name' => $jd['mapel_name'],
                            ], [
                                'jam_mulai' => $jd['jam_mulai'],
                                'jam_selesai' => $jd['jam_selesai'],
                            ]);
                        }
                    }

                    // Jadwal Piket
                    if (isset($classPayload['jadwal_pikets']) && is_array($classPayload['jadwal_pikets'])) {
                        foreach ($classPayload['jadwal_pikets'] as $piket) {
                            $newSId = isset($piket['siswa_id']) ? ($siswaIdMapping[$piket['siswa_id']] ?? null) : null;
                            if ($newSId) {
                                JadwalPiket::firstOrCreate([
                                    'class_id' => $classId,
                                    'user_id' => $userId,
                                    'hari' => $piket['hari'],
                                    'siswa_id' => $newSId,
                                ]);
                            }
                        }
                    }

                    // Inventaris
                    if (isset($classPayload['inventaris']) && is_array($classPayload['inventaris'])) {
                        foreach ($classPayload['inventaris'] as $inv) {
                            Inventaris::updateOrCreate([
                                'class_id' => $classId,
                                'user_id' => $userId,
                                'nama_barang' => $inv['nama_barang'],
                            ], [
                                'jumlah' => $inv['jumlah'] ?? 1,
                                'kondisi' => $inv['kondisi'] ?? 'Baik',
                                'keterangan' => $inv['keterangan'] ?? null,
                            ]);
                        }
                    }

                    // Pelanggaran
                    if (isset($classPayload['pelanggarans']) && is_array($classPayload['pelanggarans'])) {
                        foreach ($classPayload['pelanggarans'] as $p) {
                            $newSId = isset($p['siswa_id']) ? ($siswaIdMapping[$p['siswa_id']] ?? null) : null;
                            if ($newSId) {
                                Pelanggaran::firstOrCreate([
                                    'class_id' => $classId,
                                    'user_id' => $userId,
                                    'siswa_id' => $newSId,
                                    'tanggal' => $p['tanggal'],
                                    'deskripsi' => $p['deskripsi'],
                                ], [
                                    'kategori' => $p['kategori'] ?? 'Ringan',
                                    'tindakan' => $p['tindakan'] ?? null,
                                ]);
                            }
                        }
                    }

                    // Peminjaman Buku
                    if (isset($classPayload['peminjamans']) && is_array($classPayload['peminjamans'])) {
                        foreach ($classPayload['peminjamans'] as $pm) {
                            $newSId = isset($pm['siswa_id']) ? ($siswaIdMapping[$pm['siswa_id']] ?? null) : null;
                            if ($newSId) {
                                Peminjaman::firstOrCreate([
                                    'class_id' => $classId,
                                    'user_id' => $userId,
                                    'siswa_id' => $newSId,
                                    'judul_buku' => $pm['judul_buku'],
                                    'tanggal_pinjam' => $pm['tanggal_pinjam'],
                                ], [
                                    'tanggal_kembali' => $pm['tanggal_kembali'] ?? null,
                                    'status' => $pm['status'] ?? 'Dipinjam',
                                ]);
                            }
                        }
                    }

                    // Kolom Penilaian & Nilai Siswa
                    $columnIdMapping = [];
                    if (isset($classPayload['grading_columns']) && is_array($classPayload['grading_columns'])) {
                        foreach ($classPayload['grading_columns'] as $col) {
                            $targetMapelId = isset($col['mapel_id']) ? ($mapelIdMapping[$col['mapel_id']] ?? null) : null;
                            
                            $colQuery = GradingColumn::where('class_id', $classId)
                                ->where('user_id', $userId)
                                ->where('name', $col['name']);
                            
                            if ($targetMapelId) {
                                $colQuery->where('mapel_id', $targetMapelId);
                            }
                            
                            $existingCol = $colQuery->first();

                            if (!$existingCol) {
                                $existingCol = GradingColumn::create([
                                    'class_id' => $classId,
                                    'user_id' => $userId,
                                    'mapel_id' => $targetMapelId,
                                    'name' => $col['name'],
                                ]);
                            }
                            $columnIdMapping[$col['id']] = $existingCol->id;
                        }
                    }

                    if (isset($classPayload['nilais']) && is_array($classPayload['nilais'])) {
                        foreach ($classPayload['nilais'] as $n) {
                            $newSId = $siswaIdMapping[$n['siswa_id']] ?? null;
                            $newColId = $columnIdMapping[$n['grading_column_id']] ?? null;
                            if ($newSId && $newColId) {
                                Nilai::updateOrCreate([
                                    'siswa_id' => $newSId,
                                    'grading_column_id' => $newColId,
                                ], [
                                    'value' => $n['value'],
                                ]);
                            }
                        }
                    }
                }
            }

            DB::commit();
            $msg = $isGlobal 
                ? 'Seluruh data (Siswa, Mapel, Absensi, Nilai, Jurnal, Piket, Pelanggaran, Inventaris, Buku) dari backup global berhasil diimpor!' 
                : ($importMode === 'students_only' 
                    ? 'Daftar siswa & mapel berhasil ditarik!' 
                    : 'Restorasi data kelas lengkap (Siswa, Mapel, Absensi, Nilai, Jurnal, Piket, Pelanggaran, Inventaris, Buku) berhasil diproses!');

            return redirect()->back()->with('success', $msg);

        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->back()->with('error', 'Gagal memproses data: ' . $e->getMessage());
        }
    }
}
