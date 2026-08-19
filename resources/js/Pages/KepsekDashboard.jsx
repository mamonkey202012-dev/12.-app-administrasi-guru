import React, { useState, useEffect } from 'react';
import { useForm, router, Head } from '@inertiajs/react';
import AmbientBackground from '@/Components/AmbientBackground';

export default function KepsekDashboard({ classes = [], teachers = [], pendingTeachers = [], totalStudents = 0, boysCount = 0, girlsCount = 0, attendanceToday = {}, recentJournals = [], avgGrades = [], profile = {}, userRole = 'kepsek' }) {
    // ----------------------------------------------------
    // STATE & INITIALIZATIONS
    // ----------------------------------------------------
    const [isDarkTheme, setIsDarkTheme] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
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
            document.documentElement.classList.add('dark');
            document.body.classList.add('theme-dark', 'dark');
            document.body.classList.remove('theme-light');
        } else {
            document.documentElement.classList.remove('dark');
            document.body.classList.add('theme-light');
            document.body.classList.remove('theme-dark', 'dark');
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
            <div id="bgOverlay" className="transition-all duration-300" style={{ backgroundColor: isDarkTheme ? '#090d16d0' : '#f1f5f990', zIndex: 1 }}></div>

            {/* Main container */}
            <div id="app" className="min-h-full relative z-10 p-4 max-w-[1600px] mx-auto w-full flex-1 flex flex-col gap-4">
                
                {/* HEADER */}
                <header id="header" className="rounded-3xl p-5 glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-slate-200/80 dark:border-white/20">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <button 
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
                            className="md:hidden p-2.5 rounded-xl glass-btn text-slate-700 dark:text-slate-200 hover:text-blue-500 transition"
                            title="Toggle Menu Navigation"
                        >
                            <i className={`fas ${isSidebarOpen ? 'fa-times' : 'fa-bars'} text-lg`}></i>
                        </button>
                        <div className="profile-frame w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 flex-shrink-0 shadow-lg border-2 border-white dark:border-slate-700">
                            {profile.foto ? (
                                <img src={profile.foto} alt="Foto Profil" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-3xl text-slate-500 dark:text-gray-400 bg-slate-200/50 dark:bg-white/20"><i className="fas fa-user-tie"></i></div>
                            )}
                        </div>
                        <div className="flex-1 text-left">
                            <h1 className="font-orbitron font-bold text-lg md:text-2xl lg:text-3xl rainbow-text mb-1 drop-shadow-md">
                                MONITORING DIGITAL KEPALA SEKOLAH
                            </h1>
                            <div className="text-xs md:text-sm flex flex-wrap items-center gap-2 font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                <span>{profile.namaSekolah || 'Sekolah'}</span> • <span>{profile.namaGuru} (Kepala Sekolah)</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="digital-clock"><i className="far fa-clock text-xs mr-1"></i> {currentTime} <span className="opacity-50 mx-1.5">|</span> <span className="text-xs font-sans font-medium tracking-normal">{currentDate}</span></div>
                                <div>
                                    <span className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-xl text-xs font-bold border border-emerald-500/30 whitespace-nowrap shadow-sm">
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
                                <label htmlFor="checkbox" className="slider bg-slate-300 dark:bg-white/20 border border-slate-400 dark:border-white/35 relative w-14 h-7 rounded-full cursor-pointer flex items-center justify-between p-1">
                                    <span className="text-xs">☀️</span>
                                    <span className="text-xs">🌙</span>
                                    <div className={`absolute w-5 h-5 rounded-full bg-white transition-transform duration-300 ${isDarkTheme ? 'transform translate-x-7' : ''}`} />
                                </label>
                            </div>

                            {/* Logout */}
                            <button onClick={handleLogout} className="p-2.5 rounded-xl glass-btn text-red-500 hover:text-red-600" title="Keluar Akun">
                                <i className="fas fa-sign-out-alt"></i>
                            </button>
                        </div>
                    </div>
                </header>

                {/* BACKDROP OVERLAY FOR MOBILE SIDEBAR */}
                {isSidebarOpen && (
                    <div 
                        onClick={() => setIsSidebarOpen(false)} 
                        className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm transition-opacity" 
                        title="Tutup Menu Navigasi"
                    />
                )}

                {/* MAIN BODY FLEX LAYOUT: SIDEBAR + MAIN CONTENT */}
                <div className="flex flex-col md:flex-row gap-4 flex-1 items-start w-full relative">
                    
                    {/* SIDEBAR NAVIGATION */}
                    <aside 
                        id="sidebarNav" 
                        className={`fixed md:static top-0 left-0 h-full md:h-auto z-50 md:z-auto w-72 md:w-64 lg:w-72 glass-panel rounded-r-3xl md:rounded-3xl p-4 md:p-3 border border-slate-200/80 dark:border-white/20 flex-shrink-0 transition-all duration-300 shadow-2xl md:shadow-none overflow-y-auto ${isSidebarOpen ? 'translate-x-0 block' : '-translate-x-full md:translate-x-0 hidden md:block'}`}
                    >
                        <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 px-2 py-2 border-b border-slate-200 dark:border-white/10 mb-2 flex items-center justify-between">
                            <span>MENU MONITORING</span>
                            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-500 hover:text-red-500 p-1">
                                <i className="fas fa-times text-base"></i>
                            </button>
                            <i className="fas fa-chart-line text-blue-500 hidden md:inline"></i>
                        </div>
                        <div className="flex flex-col gap-1.5 max-h-[calc(100vh-260px)] overflow-y-auto pr-1 hide-scrollbar">
                            {[
                                { id: 'overview', label: 'IKHTISAR SEKOLAH', icon: 'fa-chart-pie' },
                                { id: 'teachers', label: 'DATA GURU & KELAS BINAAN', icon: 'fa-chalkboard-teacher', badge: pendingTeachers.length },
                                { id: 'journals', label: 'JURNAL MENGAJAR GLOBAL', icon: 'fa-history' },
                                { id: 'grades', label: 'PRESTASI & NILAI', icon: 'fa-star-half-alt' },
                                { id: 'school_info', label: 'PENGATURAN SEKOLAH', icon: 'fa-school' },
                            ].map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setActiveSection(item.id);
                                        setIsSidebarOpen(false);
                                    }}
                                    className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none text-left w-full justify-between ${activeSection === item.id ? 'bg-blue-600 text-white border-blue-600 shadow-md transform translate-x-1' : 'hover:bg-slate-200/60 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'}`}
                                >
                                    <div className="flex items-center gap-2.5 truncate">
                                        <i className={`fas ${item.icon} w-6 text-center text-sm ${activeSection === item.id ? 'text-white' : 'text-blue-500'}`}></i>
                                        <span className="truncate">{item.label}</span>
                                    </div>
                                    {item.badge > 0 && (
                                        <span className="w-5 h-5 bg-rose-600 text-white rounded-full text-[10px] font-black flex items-center justify-center border border-white dark:border-gray-900 shadow-sm animate-pulse ml-1">
                                            {item.badge}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </aside>

                    {/* CONTENT AREA */}
                    <main id="contentArea" className="w-full flex-1 rounded-3xl p-5 md:p-6 min-h-[65vh] glass-panel shadow-2xl relative border border-slate-200/80 dark:border-white/20">
                    
                    {activeSection === 'overview' && (
                        <div className="space-y-6 animate-fadeIn">
                            <h2 className="font-orbitron font-extrabold text-xl md:text-2xl flex items-center gap-3 text-slate-800 dark:text-slate-100"><i className="fas fa-chart-pie text-blue-500"></i> MONITORING SEKOLAH GLOBAL</h2>
                            
                            {/* Summary cards */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md">
                                    <i className="fas fa-graduation-cap text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">{classes.length}</div>
                                    <div className="text-[10px] font-bold mt-1 opacity-90 uppercase tracking-wider">Total Kelas</div>
                                </div>
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-purple-600 to-indigo-500 text-white shadow-md">
                                    <i className="fas fa-users text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">{totalStudents}</div>
                                    <div className="text-[10px] font-bold mt-1 opacity-90 uppercase tracking-wider">Siswa Terdaftar</div>
                                </div>
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-md">
                                    <i className="fas fa-chalkboard-teacher text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">{teachers.length}</div>
                                    <div className="text-[10px] font-bold mt-1 opacity-90 uppercase tracking-wider">Guru Pengajar</div>
                                </div>
                                <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-pink-600 to-rose-500 text-white shadow-md">
                                    <i className="fas fa-calendar-check text-2xl mb-1 opacity-90"></i>
                                    <div className="font-orbitron font-bold text-3xl">
                                        {attendanceToday.hadir + attendanceToday.sakit + attendanceToday.izin + attendanceToday.alpa > 0 
                                            ? Math.round((attendanceToday.hadir / (attendanceToday.hadir + attendanceToday.sakit + attendanceToday.izin + attendanceToday.alpa)) * 100) + '%' 
                                            : '100%'}
                                    </div>
                                    <div className="text-[10px] font-bold mt-1 opacity-90 uppercase tracking-wider">Kehadiran Hari Ini</div>
                                </div>
                            </div>

                            {/* Gender split & attendance */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="glass-item rounded-3xl p-6 shadow-sm flex flex-col justify-center">
                                    <h3 className="font-orbitron font-bold text-base mb-4 text-slate-800 dark:text-slate-100"><i className="fas fa-venus-mars text-blue-500 mr-2"></i>Komposisi Gender Siswa</h3>
                                    <div className="space-y-4">
                                        <div>
                                            <div className="flex justify-between text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-200">
                                                <span>Laki-Laki ({boysCount})</span>
                                                <span>{totalStudents > 0 ? Math.round((boysCount / totalStudents) * 100) : 0}%</span>
                                            </div>
                                            <div className="w-full bg-slate-200 dark:bg-white/10 rounded-full h-3.5 overflow-hidden">
                                                <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: `${totalStudents > 0 ? (boysCount / totalStudents) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-200">
                                                <span>Perempuan ({girlsCount})</span>
                                                <span>{totalStudents > 0 ? Math.round((girlsCount / totalStudents) * 100) : 0}%</span>
                                            </div>
                                            <div className="w-full bg-slate-200 dark:bg-white/10 rounded-full h-3.5 overflow-hidden">
                                                <div className="bg-pink-500 h-full rounded-full transition-all duration-500" style={{ width: `${totalStudents > 0 ? (girlsCount / totalStudents) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="glass-item rounded-3xl p-6 shadow-sm">
                                    <h3 className="font-orbitron font-bold text-base mb-4 text-slate-800 dark:text-slate-100"><i className="fas fa-clipboard-check text-green-500 mr-2"></i>Presensi Hari Ini ({new Date().toISOString().split('T')[0]})</h3>
                                    <div className="grid grid-cols-4 gap-2 text-center">
                                        <div className="p-3 bg-emerald-500/15 rounded-2xl border border-emerald-500/30">
                                            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{attendanceToday.hadir || 0}</div>
                                            <div className="text-[10px] font-black text-emerald-800 dark:text-emerald-300 mt-0.5 tracking-wider">HADIR</div>
                                        </div>
                                        <div className="p-3 bg-amber-500/15 rounded-2xl border border-amber-500/30">
                                            <div className="text-xl font-black text-amber-600 dark:text-amber-400">{attendanceToday.sakit || 0}</div>
                                            <div className="text-[10px] font-black text-amber-800 dark:text-amber-300 mt-0.5 tracking-wider">SAKIT</div>
                                        </div>
                                        <div className="p-3 bg-orange-500/15 rounded-2xl border border-orange-500/30">
                                            <div className="text-xl font-black text-orange-600 dark:text-orange-400">{attendanceToday.izin || 0}</div>
                                            <div className="text-[10px] font-black text-orange-800 dark:text-orange-300 mt-0.5 tracking-wider">IZIN</div>
                                        </div>
                                        <div className="p-3 bg-rose-500/15 rounded-2xl border border-rose-500/30">
                                            <div className="text-xl font-black text-rose-600 dark:text-rose-400">{attendanceToday.alpa || 0}</div>
                                            <div className="text-[10px] font-black text-rose-800 dark:text-rose-300 mt-0.5 tracking-wider">ALPA</div>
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

                            <h2 className="font-orbitron font-extrabold text-xl md:text-2xl flex items-center gap-3 text-slate-800 dark:text-slate-100"><i className="fas fa-chalkboard-teacher text-blue-500"></i> DATA GURU & KELAS BINAAN</h2>
                            <div className="glass-item rounded-3xl overflow-hidden shadow-sm">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-slate-300 dark:border-gray-500/20 bg-slate-200/80 dark:bg-white/5 text-xs font-black uppercase text-slate-700 dark:text-slate-200">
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
                                                <td colSpan="7" className="p-6 text-center text-slate-500 dark:text-slate-400 font-bold">Belum ada data guru terdaftar.</td>
                                            </tr>
                                        ) : (
                                            teachers.map((t, idx) => {
                                                const teacherClasses = classes.filter(c => c.owner === t.name);
                                                return (
                                                    <tr key={t.id} className="border-b border-slate-200 dark:border-gray-500/10 hover:bg-slate-100/80 dark:hover:bg-white/5 transition text-sm">
                                                        <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                        <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{t.name}</td>
                                                        <td className="p-4">
                                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${t.role === 'guru_kelas' ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30' : 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/30'}`}>
                                                                {t.role === 'guru_kelas' ? 'Guru Kelas' : 'Guru Mapel'}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 font-mono text-xs text-slate-700 dark:text-slate-300">{t.nip || '-'}</td>
                                                        <td className="p-4 font-bold text-xs text-slate-800 dark:text-slate-200">{teacherClasses.map(c => c.name).join(', ') || '-'}</td>
                                                        <td className="p-4 text-xs text-slate-600 dark:text-slate-400">{t.email}</td>
                                                        <td className="p-4 text-center">
                                                            <button
                                                                onClick={() => handleDeleteTeacher(t.id)}
                                                                className="p-2 bg-rose-500/15 text-rose-700 dark:text-rose-400 hover:bg-rose-500/25 rounded-lg text-xs transition"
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
                            <h2 className="font-orbitron font-extrabold text-xl md:text-2xl flex items-center gap-3 text-slate-800 dark:text-slate-100"><i className="fas fa-history text-blue-500"></i> JURNAL MENGAJAR SELURUH GURU</h2>
                            
                            <div className="space-y-4">
                                {recentJournals.length === 0 ? (
                                    <p className="text-slate-500 dark:text-slate-400 text-center py-6 font-bold text-sm">Belum ada jurnal mengajar terposting oleh guru.</p>
                                ) : (
                                    recentJournals.map(j => (
                                        <div key={j.id} className="p-5 bg-slate-100/90 dark:bg-white/5 border-l-4 border-indigo-500 rounded-3xl flex justify-between items-center shadow-sm">
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider">
                                                    <span className="bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border border-indigo-500/30 px-2.5 py-0.5 rounded-lg shadow-sm">
                                                        <i className="fas fa-calendar mr-1"></i> {j.tanggal}
                                                    </span>
                                                    <span className="bg-slate-200 dark:bg-white/15 text-slate-800 dark:text-slate-200 px-2.5 py-0.5 rounded-lg">
                                                        <i className="fas fa-chalkboard mr-1"></i> {j.class_name}
                                                    </span>
                                                    {j.mapel && (
                                                        <span className="bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-white/10 px-2.5 py-0.5 rounded-lg">
                                                            <i className="fas fa-book mr-1"></i> {j.mapel}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{j.materi}</p>
                                                <div className="text-xs text-slate-600 dark:text-slate-400 italic"><i className="fas fa-user mr-1"></i>Oleh: {j.teacher_name}</div>
                                                {j.link_rpp ? (
                                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                                        <a 
                                                            href={j.link_rpp} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/15 text-blue-700 dark:text-blue-400 hover:bg-blue-600 hover:text-white border border-blue-500/30 rounded-xl text-xs font-bold transition shadow-sm"
                                                            title="Buka Tautan RPP / Modul Ajar"
                                                        >
                                                            <i className="fas fa-external-link-alt text-[10px]"></i> Buka Link RPP / Modul Ajar
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(j.link_rpp);
                                                                showToast('Link RPP / Modul Ajar berhasil disalin!');
                                                            }}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                                                            title="Salin Tautan RPP"
                                                        >
                                                            <i className="fas fa-copy text-[10px]"></i> Salin Link
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="pt-1">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 rounded-lg text-[11px] font-semibold opacity-80">
                                                            <i className="fas fa-info-circle text-[10px]"></i> Link RPP Belum Diisi Guru
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {activeSection === 'grades' && (
                        <div className="space-y-6 animate-fadeIn">
                            <h2 className="font-orbitron font-extrabold text-xl md:text-2xl flex items-center gap-3 text-slate-800 dark:text-slate-100"><i className="fas fa-star-half-alt text-blue-500"></i> REKAPITULASI RATA-RATA NILAI SISWA</h2>
                            
                            <div className="glass-item rounded-3xl overflow-hidden shadow-sm">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-slate-300 dark:border-gray-500/20 bg-slate-200/80 dark:bg-white/5 text-xs font-black uppercase text-slate-700 dark:text-slate-200">
                                            <th className="p-4 text-center" style={{ width: '50px' }}>NO</th>
                                            <th className="p-4">Ruang Kelas</th>
                                            <th className="p-4">Mata Pelajaran</th>
                                            <th className="p-4 text-center">Rata-Rata Nilai Global</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {avgGrades.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="p-6 text-center text-slate-500 dark:text-slate-400 font-bold">Belum ada data nilai diinput oleh guru.</td>
                                            </tr>
                                        ) : (
                                            avgGrades.map((g, idx) => (
                                                <tr key={idx} className="border-b border-slate-200 dark:border-gray-500/10 hover:bg-slate-100/80 dark:hover:bg-white/5 transition text-sm">
                                                    <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                    <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{g.class_name}</td>
                                                    <td className="p-4 text-slate-800 dark:text-slate-200">{g.mapel_name}</td>
                                                    <td className="p-4 text-center font-black text-blue-700 dark:text-blue-400 bg-slate-100 dark:bg-white/5">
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
                            <h2 className="font-orbitron font-extrabold text-xl md:text-2xl flex items-center gap-3 text-slate-800 dark:text-slate-100"><i className="fas fa-school text-blue-500"></i> PENGATURAN IDENTITAS SEKOLAH</h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <div>
                                    <label className="block mb-1 font-bold">Tahun Pelajaran Sekolah</label>
                                    <input 
                                        type="text" 
                                        value={profileForm.data.tahunPelajaran} 
                                        onChange={(e) => profileForm.setData('tahunPelajaran', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 font-bold">Nama Sekolah</label>
                                    <input 
                                        type="text" 
                                        value={profileForm.data.namaSekolah} 
                                        onChange={(e) => profileForm.setData('namaSekolah', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block mb-1 font-bold">Alamat Sekolah</label>
                                    <input 
                                        type="text" 
                                        value={profileForm.data.alamat} 
                                        onChange={(e) => profileForm.setData('alamat', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input" 
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block mb-1 font-bold">Visi Sekolah</label>
                                    <textarea 
                                        value={profileForm.data.visiSekolah} 
                                        onChange={(e) => profileForm.setData('visiSekolah', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input" 
                                        rows="3"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block mb-1 font-bold">Misi Sekolah</label>
                                    <textarea 
                                        value={profileForm.data.misiSekolah} 
                                        onChange={(e) => profileForm.setData('misiSekolah', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input" 
                                        rows="3"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-gray-500/20">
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

            {/* BOTTOMBAR / FOOTER */}
            <footer id="bottomBar" className="rounded-2xl p-4 glass-panel border border-slate-200/80 dark:border-white/20 text-center flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 font-semibold shadow-sm mt-2">
                <div className="flex items-center gap-2">
                    <i className="fas fa-shield-alt text-blue-500"></i>
                    <span>© 2026 Monitoring Digital Kepala Sekolah. Hak Cipta Dilindungi.</span>
                </div>
                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 text-[11px]">
                    <span>Tahun Pembuatan: <strong>2026</strong></span>
                    <span>•</span>
                    <span>Dibuat Oleh: <strong className="text-slate-800 dark:text-slate-200">Tim Pengembang Administrasi Sekolah</strong></span>
                </div>
            </footer>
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
