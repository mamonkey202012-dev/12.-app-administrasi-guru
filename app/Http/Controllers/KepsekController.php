<?php

namespace App\Http\Controllers;

use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\Jurnal;
use App\Models\Absensi;
use App\Models\Nilai;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class KepsekController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        // 1. Classes with count of students and subjects
        $classes = Kelas::orderBy('name', 'asc')->get()->map(function ($kelas) {
            $studentsCount = Siswa::where('class_id', $kelas->id)->count();
            return [
                'id' => $kelas->id,
                'name' => $kelas->name,
                'students_count' => $studentsCount,
                'owner' => $kelas->user->name ?? 'Admin',
            ];
        });

        // 2. Teachers list (Approved)
        $teachers = User::whereIn('role', ['guru_kelas', 'guru_mapel'])
            ->where('is_approved', true)
            ->select('id', 'name', 'email', 'role', 'nip', 'jabatan')
            ->get();

        // Pending Teachers list
        $pendingTeachers = User::whereIn('role', ['guru_kelas', 'guru_mapel'])
            ->where('is_approved', false)
            ->select('id', 'name', 'email', 'role', 'nip', 'jabatan', 'created_at')
            ->get();

        // 3. Students Aggregated stats
        $totalStudents = Siswa::count();
        $boysCount = Siswa::where('jk', 'L')->count();
        $girlsCount = Siswa::where('jk', 'P')->count();

        // 4. Attendance Aggregations
        $today = date('Y-m-d');
        $attendanceToday = Absensi::where('tanggal', $today)->get();
        
        $statHadir = $attendanceToday->where('status', 'hadir')->count();
        $statSakit = $attendanceToday->where('status', 'sakit')->count();
        $statIzin = $attendanceToday->where('status', 'izin')->count();
        $statAlpa = $attendanceToday->where('status', 'alpa')->count();

        // 5. Recent Journals from all teachers
        $recentJournals = Jurnal::join('users', 'jurnals.user_id', '=', 'users.id')
            ->join('classes', 'jurnals.class_id', '=', 'classes.id')
            ->select(
                'jurnals.id',
                'jurnals.tanggal',
                'jurnals.mapel_name as mapel',
                'jurnals.materi',
                'jurnals.link_rpp',
                'users.name as teacher_name',
                'classes.name as class_name'
            )
            ->orderBy('jurnals.tanggal', 'desc')
            ->limit(30)
            ->get();

        // 6. Overall Grade averages for all subjects
        $avgGrades = Nilai::join('grading_columns', 'nilais.grading_column_id', '=', 'grading_columns.id')
            ->join('mapels', 'grading_columns.mapel_id', '=', 'mapels.id')
            ->join('classes', 'grading_columns.class_id', '=', 'classes.id')
            ->select(
                'classes.name as class_name',
                'mapels.name as mapel_name',
                DB::raw('ROUND(AVG(nilais.value), 2) as average_value')
            )
            ->groupBy('classes.name', 'mapels.name')
            ->get();

        // Profile for Kepsek
        $profile = [
            'namaAplikasi' => 'MONITORING DIGITAL KEPALA SEKOLAH',
            'namaSekolah' => $user->school_name ?? 'SD Negeri 007 Long Ikis',
            'namaGuru' => $user->name,
            'nip' => $user->nip ?? '',
            'jabatan' => 'Kepala Sekolah',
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

        return Inertia::render('KepsekDashboard', [
            'classes' => $classes,
            'teachers' => $teachers,
            'pendingTeachers' => $pendingTeachers,
            'totalStudents' => $totalStudents,
            'boysCount' => $boysCount,
            'girlsCount' => $girlsCount,
            'attendanceToday' => [
                'hadir' => $statHadir,
                'sakit' => $statSakit,
                'izin' => $statIzin,
                'alpa' => $statAlpa,
            ],
            'recentJournals' => $recentJournals,
            'avgGrades' => $avgGrades,
            'profile' => $profile,
            'userRole' => $user->role,
        ]);
    }

    public function approveTeacher(User $teacher)
    {
        if ($teacher->role === 'kepsek') {
            return redirect()->back()->with('error', 'Aksi tidak diizinkan');
        }

        $teacher->update(['is_approved' => true]);

        return redirect()->back()->with('success', 'Akun guru berhasil disetujui dan diaktifkan');
    }

    public function destroyTeacher(User $teacher)
    {
        if ($teacher->role === 'kepsek') {
            return redirect()->back()->with('error', 'Aksi tidak diizinkan');
        }

        $teacher->delete();

        return redirect()->back()->with('success', 'Akun guru berhasil dihapus');
    }
}
