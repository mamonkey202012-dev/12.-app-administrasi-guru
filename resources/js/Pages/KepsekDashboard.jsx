import React, { useState, useEffect } from 'react';
import { useForm, router, Head } from '@inertiajs/react';
import AmbientBackground from '@/Components/AmbientBackground';

export default function KepsekDashboard({ classes = [], teachers = [], pendingTeachers = [], totalStudents = 0, boysCount = 0, girlsCount = 0, attendanceToday = {}, recentJournals = [], avgGrades = [], profile = {}, userRole = 'kepsek' }) {
    // ----------------------------------------------------
    // STATE & INITIALIZATIONS
    // ----------------------------------------------------
    const [isDarkTheme, setIsDarkTheme] = useState(false);
    const [currentTime, setCurrentTime] = useState('');
    const [currentDate, setCurrentDate] = useState('');
    const [activeSection, setActiveSection] = useState('overview');

    // Toast Notification State
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ ...toast, show: false }), 3000);
    };

    // Clock effect
    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            setCurrentDate(now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
        };
        updateTime();
        const timer = setInterval(updateTime, 1000);
        return () => clearInterval(timer);
    }, []);

    // Theme effect
    useEffect(() => {
        if (isDarkTheme) {
            document.body.classList.add('theme-dark');
            document.body.classList.remove('theme-light');
        } else {
            document.body.classList.add('theme-light');
            document.body.classList.remove('theme-dark');
        }
    }, [isDarkTheme]);

    // Profile updates form
    const profileForm = useForm({
        namaGuru: profile.namaGuru || '',
        namaSekolah: profile.namaSekolah || '',
        nip: profile.nip || '',
        jabatan: 'Kepala Sekolah',
        email: profile.email || '',
        hp: profile.hp || '',
        motto: profile.motto || '',
        alamat: profile.alamat || '',
        tahunPelajaran: profile.tahunPelajaran || '2025/2026',
        semesterAktif: 'Ganjil',
        visiSekolah: profile.visiSekolah || '',
        misiSekolah: profile.misiSekolah || '',
        foto: null,
    });

    const handleProfileSubmit = (e) => {
        e.preventDefault();
        profileForm.post(route('teacher.profile.update'), {
            onSuccess: () => showToast('Pengaturan sekolah & profil kepsek disimpan'),
            onError: () => showToast('Gagal menyimpan profil', 'error')
        });
    };

    const handleLogout = () => {
        router.post(route('logout'));
    };

    const handleApproveTeacher = (teacherId) => {
        router.post(route('kepsek.teachers.approve', teacherId), {}, {
            onSuccess: () => showToast('Akun guru berhasil disetujui'),
            onError: () => showToast('Gagal menyetujui akun guru', 'error')
        });
    };

    const handleRejectTeacher = (teacherId) => {
        if (window.confirm('Apakah Anda yakin ingin menolak dan menghapus pendaftaran guru ini?')) {
            router.delete(route('kepsek.teachers.destroy', teacherId), {
                onSuccess: () => showToast('Pendaftaran guru berhasil ditolak'),
                onError: () => showToast('Gagal menolak pendaftaran', 'error')
            });
        }
    };

    const handleDeleteTeacher = (teacherId) => {
        if (window.confirm('Apakah Anda yakin ingin menghapus akun guru ini secara permanen? Semua data kelas dan administrasi guru tersebut akan ikut terhapus.')) {
            router.delete(route('kepsek.teachers.destroy', teacherId), {
                onSuccess: () => showToast('Akun guru berhasil dihapus'),
                onError: () => showToast('Gagal menghapus akun guru', 'error')
            });
        }
    };

    return (
        <div className="h-full min-h-screen text-slate-900 dark:text-slate-100 flex flex-col relative">
            <Head title="Principal Dashboard Monitoring" />
            
            {/* Background elements */}
            <AmbientBackground />
            <div id="bgOverlay" className="transition-all duration-300" style={{ backgroundColor: isDarkTheme ? '#000000d0' : '#f5f5f7c0', zIndex: 1 }}></div>

            {/* Main container */}
            <div id="app" className="min-h-full relative z-10 p-4 max-w-[1600px] mx-auto w-full flex-1 flex flex-col gap-4">
                
                {/* HEADER */}
                <header id="header" className="rounded-3xl p-5 glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-white/20">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="profile-frame w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 flex-shrink-0 shadow-lg">
                            {profile.foto ? (
                                <img src={profile.foto} alt="Foto Profil" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-3xl text-gray-400 bg-white/20"><i className="fas fa-user-tie"></i></div>
                            )}
                        </div>
                        <div className="flex-1 text-left">
                            <h1 className="font-orbitron font-bold text-lg md:text-2xl lg:text-3xl rainbow-text mb-1 drop-shadow-md">
                                MONITORING DIGITAL KEPALA SEKOLAH
                            </h1>
                            <div className="text-xs md:text-sm flex flex-wrap items-center gap-2 font-medium opacity-80 mb-1">
                                <span>{profile.namaSekolah || 'Sekolah'}</span> • <span>{profile.namaGuru} (Kepala Sekolah)</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="digital-clock"><i className="far fa-clock text-xs mr-1"></i> {currentTime} <span className="opacity-50 mx-1.5">|</span> <span className="text-xs font-sans font-medium tracking-normal">{currentDate}</span></div>
                                <div>
                                    <span className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-xl text-xs font-bold border border-emerald-500/30 whitespace-nowrap shadow-sm">
                                        <i className="fas fa-bookmark mr-1"></i> Tahun Pelajaran {profile.tahunPelajaran}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex flex-col items-start md:items-end gap-3 w-full md:w-auto">
                        <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto justify-start md:justify-end">
                            {/* Theme toggler */}
                            <div className="theme-switch flex items-center justify-center">
                                <input 
                                    type="checkbox" 
                                    id="checkbox" 
                                    checked={isDarkTheme}
                                    onChange={(e) => setIsDarkTheme(e.target.checked)}
                                    className="hidden"
                                />
                                <label htmlFor="checkbox" className="slider bg-white/20 border border-white/35 relative w-14 h-7 rounded-full cursor-pointer flex items-center justify-between p-1">
                                    <span className="text-xs">☀️</span>
                                    <span className="text-xs">🌙</span>
                                    <div className={`absolute w-5 h-5 rounded-full bg-white transition-transform duration-300 ${isDarkTheme ? 'transform translate-x-7' : ''}`} />
                                </label>
                            </div>

                            {/* Logout */}
                            <button onClick={handleLogout} className="p-2.5 rounded-xl glass-btn text-red-500" title="Keluar Akun">
                                <i className="fas fa-sign-out-alt"></i>
                            </button>
                        </div>
                    </div>
                </header>

                {/* NAVIGATION MENU */}
                <nav id="navMenu" className="glass-panel overflow-x-auto rounded-3xl p-2.5 border border-white/20 hide-scrollbar scroll-smooth">
                    <div className="flex gap-2 min-w-max">
                        <button
                            onClick={() => setActiveSection('overview')}
                            className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 md:px-5 py-2.5 md:py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none whitespace-nowrap justify-center ${activeSection === 'overview' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'hover:bg-white/10'}`}
                        >
                            <i className="fas fa-chart-pie md:mr-2"></i>IKHTISAR SEKOLAH
                        </button>
                        <button
                            onClick={() => setActiveSection('teachers')}
                            className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 md:px-5 py-2.5 md:py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none whitespace-nowrap justify-center relative ${activeSection === 'teachers' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'hover:bg-white/10'}`}
                        >
                            <i className="fas fa-chalkboard-teacher md:mr-2"></i>DATA GURU & KELAS BINAAN
                            {pendingTeachers.length > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-600 text-white rounded-full text-[10px] font-black flex items-center justify-center border border-white dark:border-gray-900 shadow-md animate-pulse">
                                    {pendingTeachers.length}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => setActiveSection('journals')}
                            className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 md:px-5 py-2.5 md:py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none whitespace-nowrap justify-center ${activeSection === 'journals' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'hover:bg-white/10'}`}
                        >
                            <i className="fas fa-history md:mr-2"></i>JURNAL MENGAJAR GLOBAL
                        </button>
                        <button
                            onClick={() => setActiveSection('grades')}
                            className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 md:px-5 py-2.5 md:py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none whitespace-nowrap justify-center ${activeSection === 'grades' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'hover:bg-white/10'}`}
                        >
                            <i className="fas fa-star-half-alt md:mr-2"></i>PRESTASI & NILAI
                        </button>
                        <button
                            onClick={() => setActiveSection('school_info')}
                            className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 md:px-5 py-2.5 md:py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none whitespace-nowrap justify-center ${activeSection === 'school_info' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'hover:bg-white/10'}`}
                        >
                            <i className="fas fa-school md:mr-2"></i>PENGATURAN SEKOLAH
                        </button>
                    </div>
                </nav>

                {/* CONTENT AREA */}
                <main id="contentArea" className="w-full flex-1 rounded-3xl p-5 md:p-6 min-h-[60vh] glass-panel shadow-2xl relative border border-white/20">
                    
                    {activeSection === 'overview' && (
                        <div className="space-y-6 animate-fadeIn">
                            <h2 className="font-orbitron font-bold text-xl md:text-2xl flex items-center gap-3"><i className="fas fa-chart-pie text-blue-500"></i> MONITORING SEKOLAH GLOBAL</h2>
                            
                            {/* Summary cards */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-blue-600/70 to-cyan-500/50 text-white shadow-sm">
                                    <i className="fas fa-graduation-cap text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">{classes.length}</div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80 uppercase">Total Kelas</div>
                                </div>
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-purple-600/70 to-indigo-500/50 text-white shadow-sm">
                                    <i className="fas fa-users text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">{totalStudents}</div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80 uppercase">Siswa Terdaftar</div>
                                </div>
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-green-500/70 to-emerald-600/50 text-white shadow-sm">
                                    <i className="fas fa-chalkboard-teacher text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">{teachers.length}</div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80 uppercase">Guru Pengajar</div>
                                </div>
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-pink-500/70 to-rose-600/50 text-white shadow-sm">
                                    <i className="fas fa-calendar-check text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">
                                        {attendanceToday.hadir + attendanceToday.sakit + attendanceToday.izin + attendanceToday.alpa > 0 
                                            ? Math.round((attendanceToday.hadir / (attendanceToday.hadir + attendanceToday.sakit + attendanceToday.izin + attendanceToday.alpa)) * 100) + '%' 
                                            : '100%'}
                                    </div>
                                    <div className="text-[10px] font-bold mt-1 opacity-80 uppercase">Kehadiran Hari Ini</div>
                                </div>
                            </div>

                            {/* Gender split & attendance */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="glass-item rounded-3xl p-6 shadow-sm flex flex-col justify-center">
                                    <h3 className="font-orbitron font-bold text-base mb-4"><i className="fas fa-venus-mars text-blue-500 mr-2"></i>Komposisi Gender Siswa</h3>
                                    <div className="space-y-4">
                                        <div>
                                            <div className="flex justify-between text-xs font-bold mb-1">
                                                <span>Laki-Laki ({boysCount})</span>
                                                <span>{totalStudents > 0 ? Math.round((boysCount / totalStudents) * 100) : 0}%</span>
                                            </div>
                                            <div className="w-full bg-black/10 dark:bg-white/10 rounded-full h-3.5 overflow-hidden">
                                                <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: `${totalStudents > 0 ? (boysCount / totalStudents) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-xs font-bold mb-1">
                                                <span>Perempuan ({girlsCount})</span>
                                                <span>{totalStudents > 0 ? Math.round((girlsCount / totalStudents) * 100) : 0}%</span>
                                            </div>
                                            <div className="w-full bg-black/10 dark:bg-white/10 rounded-full h-3.5 overflow-hidden">
                                                <div className="bg-pink-500 h-full rounded-full transition-all duration-500" style={{ width: `${totalStudents > 0 ? (girlsCount / totalStudents) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="glass-item rounded-3xl p-6 shadow-sm">
                                    <h3 className="font-orbitron font-bold text-base mb-4"><i className="fas fa-clipboard-check text-green-500 mr-2"></i>Presensi Hari Ini ({new Date().toISOString().split('T')[0]})</h3>
                                    <div className="grid grid-cols-4 gap-2 text-center">
                                        <div className="p-3 bg-green-500/10 rounded-2xl border border-green-500/25">
                                            <div className="text-xl font-black text-green-500">{attendanceToday.hadir || 0}</div>
                                            <div className="text-[10px] font-bold opacity-75 mt-0.5">HADIR</div>
                                        </div>
                                        <div className="p-3 bg-yellow-500/10 rounded-2xl border border-yellow-500/25">
                                            <div className="text-xl font-black text-yellow-500">{attendanceToday.sakit || 0}</div>
                                            <div className="text-[10px] font-bold opacity-75 mt-0.5">SAKIT</div>
                                        </div>
                                        <div className="p-3 bg-orange-500/10 rounded-2xl border border-orange-500/25">
                                            <div className="text-xl font-black text-orange-500">{attendanceToday.izin || 0}</div>
                                            <div className="text-[10px] font-bold opacity-75 mt-0.5">IZIN</div>
                                        </div>
                                        <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/25">
                                            <div className="text-xl font-black text-red-500">{attendanceToday.alpa || 0}</div>
                                            <div className="text-[10px] font-bold opacity-75 mt-0.5">ALPA</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'teachers' && (
                        <div className="space-y-6 animate-fadeIn">
                            {/* PENDING APPROVAL TABLE */}
                            {pendingTeachers.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="font-orbitron font-bold text-base md:text-lg flex items-center gap-3 text-amber-600 dark:text-amber-400">
                                        <i className="fas fa-user-clock text-amber-500"></i> PENDAFTARAN GURU MENUNGGU PERSETUJUAN
                                    </h3>
                                    <div className="glass-item rounded-3xl overflow-hidden shadow-md border border-amber-500/25">
                                        <table className="w-full text-left">
                                            <thead>
                                                <tr className="border-b border-gray-500/20 bg-amber-500/10 text-xs font-black uppercase text-amber-700 dark:text-amber-300">
                                                    <th className="p-4 text-center" style={{ width: '50px' }}>NO</th>
                                                    <th className="p-4">Nama Guru</th>
                                                    <th className="p-4">Role Pilihan</th>
                                                    <th className="p-4">NIP</th>
                                                    <th className="p-4">Email</th>
                                                    <th className="p-4 text-center" style={{ width: '180px' }}>AKSI</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {pendingTeachers.map((t, idx) => (
                                                    <tr key={t.id} className="border-b border-gray-500/10 hover:bg-white/5 transition text-sm">
                                                        <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                        <td className="p-4 font-bold">{t.name}</td>
                                                        <td className="p-4">
                                                            <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${t.role === 'guru_kelas' ? 'bg-blue-500/10 text-blue-500' : 'bg-purple-500/10 text-purple-500'}`}>
                                                                {t.role === 'guru_kelas' ? 'Guru Kelas' : 'Guru Mapel'}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 font-mono text-xs">{t.nip || '-'}</td>
                                                        <td className="p-4 text-xs">{t.email}</td>
                                                        <td className="p-4 text-center">
                                                            <div className="flex items-center justify-center gap-2">
                                                                <button
                                                                    onClick={() => handleApproveTeacher(t.id)}
                                                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-sm"
                                                                >
                                                                    <i className="fas fa-check"></i> Setujui
                                                                </button>
                                                                <button
                                                                    onClick={() => handleRejectTeacher(t.id)}
                                                                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-sm"
                                                                >
                                                                    <i className="fas fa-times"></i> Tolak
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            <h2 className="font-orbitron font-bold text-xl md:text-2xl flex items-center gap-3"><i className="fas fa-chalkboard-teacher text-blue-500"></i> DATA GURU & KELAS BINAAN</h2>
                            <div className="glass-item rounded-3xl overflow-hidden shadow-sm">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-gray-500/20 bg-black/10 dark:bg-white/5 text-xs font-black uppercase">
                                            <th className="p-4 text-center" style={{ width: '50px' }}>NO</th>
                                            <th className="p-4">Nama Guru</th>
                                            <th className="p-4">Role</th>
                                            <th className="p-4">NIP</th>
                                            <th className="p-4">Kelas Pengajar</th>
                                            <th className="p-4">Email</th>
                                            <th className="p-4 text-center" style={{ width: '100px' }}>Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {teachers.length === 0 ? (
                                            <tr>
                                                <td colSpan="7" className="p-6 text-center opacity-50 font-bold">Belum ada data guru terdaftar.</td>
                                            </tr>
                                        ) : (
                                            teachers.map((t, idx) => {
                                                const teacherClasses = classes.filter(c => c.owner === t.name);
                                                return (
                                                    <tr key={t.id} className="border-b border-gray-500/10 hover:bg-white/5 transition text-sm">
                                                        <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                        <td className="p-4 font-bold">{t.name}</td>
                                                        <td className="p-4">
                                                            <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${t.role === 'guru_kelas' ? 'bg-blue-500/10 text-blue-500' : 'bg-purple-500/10 text-purple-500'}`}>
                                                                {t.role === 'guru_kelas' ? 'Guru Kelas' : 'Guru Mapel'}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 font-mono text-xs">{t.nip || '-'}</td>
                                                        <td className="p-4 font-bold text-xs">{teacherClasses.map(c => c.name).join(', ') || '-'}</td>
                                                        <td className="p-4 text-xs">{t.email}</td>
                                                        <td className="p-4 text-center">
                                                            <button
                                                                onClick={() => handleDeleteTeacher(t.id)}
                                                                className="p-2 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 rounded-lg text-xs transition"
                                                                title="Hapus Guru"
                                                            >
                                                                <i className="fas fa-trash"></i>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeSection === 'journals' && (
                        <div className="space-y-6 animate-fadeIn">
                            <h2 className="font-orbitron font-bold text-xl md:text-2xl flex items-center gap-3"><i className="fas fa-history text-blue-500"></i> JURNAL MENGAJAR SELURUH GURU</h2>
                            
                            <div className="space-y-4">
                                {recentJournals.length === 0 ? (
                                    <p className="opacity-50 text-center py-6 font-bold text-sm">Belum ada jurnal mengajar terposting oleh guru.</p>
                                ) : (
                                    recentJournals.map(j => (
                                        <div key={j.id} className="p-5 bg-black/5 dark:bg-white/5 border-l-4 border-indigo-500 rounded-3xl flex justify-between items-center shadow-sm">
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider opacity-85">
                                                    <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-lg shadow-sm">
                                                        <i className="fas fa-calendar mr-1"></i> {j.tanggal}
                                                    </span>
                                                    <span className="bg-black/15 dark:bg-white/15 px-2.5 py-0.5 rounded-lg">
                                                        <i className="fas fa-chalkboard mr-1"></i> {j.class_name}
                                                    </span>
                                                    {j.mapel && (
                                                        <span className="bg-black/10 dark:bg-white/10 border border-white/10 px-2.5 py-0.5 rounded-lg">
                                                            <i className="fas fa-book mr-1"></i> {j.mapel}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm font-semibold opacity-95">{j.materi}</p>
                                                <div className="text-xs opacity-70 italic"><i className="fas fa-user mr-1"></i>Oleh: {j.teacher_name}</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {activeSection === 'grades' && (
                        <div className="space-y-6 animate-fadeIn">
                            <h2 className="font-orbitron font-bold text-xl md:text-2xl flex items-center gap-3"><i className="fas fa-star-half-alt text-blue-500"></i> REKAPITULASI RATA-RATA NILAI SISWA</h2>
                            
                            <div className="glass-item rounded-3xl overflow-hidden shadow-sm">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-gray-500/20 bg-black/10 dark:bg-white/5 text-xs font-black uppercase">
                                            <th className="p-4 text-center" style={{ width: '50px' }}>NO</th>
                                            <th className="p-4">Ruang Kelas</th>
                                            <th className="p-4">Mata Pelajaran</th>
                                            <th className="p-4 text-center">Rata-Rata Nilai Global</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {avgGrades.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="p-6 text-center opacity-50 font-bold">Belum ada data nilai diinput oleh guru.</td>
                                            </tr>
                                        ) : (
                                            avgGrades.map((g, idx) => (
                                                <tr key={idx} className="border-b border-gray-500/10 hover:bg-white/5 transition text-sm">
                                                    <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                    <td className="p-4 font-bold">{g.class_name}</td>
                                                    <td className="p-4">{g.mapel_name}</td>
                                                    <td className="p-4 text-center font-black text-blue-600 dark:text-blue-400 bg-black/5 dark:bg-white/5">
                                                        {g.average_value}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeSection === 'school_info' && (
                        <form onSubmit={handleProfileSubmit} className="glass-item rounded-3xl p-6 space-y-6 shadow-sm animate-fadeIn">
                            <h2 className="font-orbitron font-bold text-xl md:text-2xl flex items-center gap-3"><i className="fas fa-school text-blue-500"></i> PENGATURAN IDENTITAS SEKOLAH</h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold">
                                <div>
                                    <label className="block mb-1 opacity-80">Tahun Pelajaran Sekolah</label>
                                    <input 
                                        type="text" 
                                        value={profileForm.tahunPelajaran} 
                                        onChange={(e) => profileForm.setData('tahunPelajaran', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Nama Sekolah</label>
                                    <input 
                                        type="text" 
                                        value={profileForm.namaSekolah} 
                                        onChange={(e) => profileForm.setData('namaSekolah', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block mb-1 opacity-80">Alamat Sekolah</label>
                                    <input 
                                        type="text" 
                                        value={profileForm.alamat} 
                                        onChange={(e) => profileForm.setData('alamat', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input" 
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block mb-1 opacity-80">Visi Sekolah</label>
                                    <textarea 
                                        value={profileForm.visiSekolah} 
                                        onChange={(e) => profileForm.setData('visiSekolah', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input" 
                                        rows="3"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block mb-1 opacity-80">Misi Sekolah</label>
                                    <textarea 
                                        value={profileForm.misiSekolah} 
                                        onChange={(e) => profileForm.setData('misiSekolah', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input" 
                                        rows="3"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-4 border-t border-gray-500/20">
                                <button 
                                    type="submit" 
                                    disabled={profileForm.processing}
                                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md flex items-center gap-2 transition"
                                >
                                    <i className="fas fa-save"></i>Simpan Pengaturan Sekolah
                                </button>
                            </div>
                        </form>
                    )}
                </main>
            </div>

            {/* Toast Box */}
            {toast.show && (
                <div className="toast-container">
                    <div className={`toast-msg ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
                        {toast.message}
                    </div>
                </div>
            )}
        </div>
    );
}
