import React, { useState, useEffect } from 'react';
import { useForm, router, Head } from '@inertiajs/react';
import AmbientBackground from '@/Components/AmbientBackground';
import * as XLSX from 'xlsx';

export default function TeacherDashboard({ initialClasses = [], initialProfile = {}, activeSemester = 'Ganjil', userRole = 'guru_kelas' }) {
    // ----------------------------------------------------
    // STATE & INITIALIZATIONS
    // ----------------------------------------------------
    const [classes, setClasses] = useState(initialClasses);
    const [currentClassId, setCurrentClassId] = useState(initialClasses[0]?.id || null);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [isDarkTheme, setIsDarkTheme] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [accentColor, setAccentColor] = useState('#007aff');
    const [currentTime, setCurrentTime] = useState('');
    const [currentDate, setCurrentDate] = useState('');
    const [selectedStudents, setSelectedStudents] = useState([]);
    const [isSavingStudent, setIsSavingStudent] = useState(false);
    
    // Backup Restore States
    const [restoreFile, setRestoreFile] = useState(null);
    const [restoreMode, setRestoreMode] = useState('full_restore');
    const [isRestoring, setIsRestoring] = useState(false);
    
    // Active Class data getter
    const activeClass = classes.find(c => c.id === currentClassId) || null;

    // Toast Notification State
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ ...toast, show: false }), 3000);
    };

    // Modal Control States
    const [modals, setModals] = useState({
        classSelector: false,
        classCreate: false,
        classEdit: false,
        studentEdit: false,
        studentPhoto: false,
        profilePhoto: false,
        importCsv: false,
        whatsNew: false,
        donasi: false,
        survei: false,
        confirm: false,
        cetakAbsenHarian: false,
        cetakRekapAbsen: false,
        cetakPelanggaran: false,
        cetakInventaris: false,
        cetakPeminjaman: false,
        cetakDataSiswa: false,
    });

    const toggleModal = (modalName, isOpen) => {
        setModals(prev => ({ ...prev, [modalName]: isOpen }));
    };

    // Generic Confirmation Modal config
    const [confirmConfig, setConfirmConfig] = useState({ title: '', message: '', onConfirm: () => {} });
    const triggerConfirm = (title, message, onConfirm) => {
        setConfirmConfig({ title, message, onConfirm });
        toggleModal('confirm', true);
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

    // Update internal state when props change
    useEffect(() => {
        setClasses(initialClasses);
        if (initialClasses.length > 0 && !currentClassId) {
            setCurrentClassId(initialClasses[0].id);
        }
    }, [initialClasses]);

    // ----------------------------------------------------
    // INERTIA FORMS & API ACTIONS
    // ----------------------------------------------------
    const profileForm = useForm({
        namaGuru: initialProfile.namaGuru || '',
        namaSekolah: initialProfile.namaSekolah || '',
        nip: initialProfile.nip || '',
        jabatan: initialProfile.jabatan || '',
        email: initialProfile.email || '',
        hp: initialProfile.hp || '',
        motto: initialProfile.motto || '',
        alamat: initialProfile.alamat || '',
        tahunPelajaran: initialProfile.tahunPelajaran || '2025/2026',
        semesterAktif: activeSemester,
        visiSekolah: initialProfile.visiSekolah || '',
        misiSekolah: initialProfile.misiSekolah || '',
        namaKepsek: initialProfile.namaKepsek || '',
        nipKepsek: initialProfile.nipKepsek || '',
        foto: null,
        logo_kiri: null,
        logo_kanan: null,
    });

    useEffect(() => {
        if (initialProfile && Object.keys(initialProfile).length > 0) {
            profileForm.setData({
                namaGuru: initialProfile.namaGuru || '',
                namaSekolah: initialProfile.namaSekolah || '',
                nip: initialProfile.nip || '',
                jabatan: initialProfile.jabatan || '',
                email: initialProfile.email || '',
                hp: initialProfile.hp || '',
                motto: initialProfile.motto || '',
                alamat: initialProfile.alamat || '',
                tahunPelajaran: initialProfile.tahunPelajaran || '2025/2026',
                semesterAktif: activeSemester,
                visiSekolah: initialProfile.visiSekolah || '',
                misiSekolah: initialProfile.misiSekolah || '',
                namaKepsek: initialProfile.namaKepsek || '',
                nipKepsek: initialProfile.nipKepsek || '',
                foto: null,
                logo_kiri: null,
                logo_kanan: null,
            });
        }
    }, [initialProfile]);

    const classForm = useForm({ name: '', id: null });
    const studentForm = useForm({
        id: null,
        class_id: null,
        name: '',
        nisn: '',
        jk: 'L',
        agama: 'Islam',
        tempat_lahir: '',
        tanggal_lahir: '',
        alamat: '',
        nama_ayah: '',
        nama_ibu: '',
        hp_ortu: '',
        foto: null,
    });

    const csvForm = useForm({ class_id: null, csv_file: null });
    const mapelForm = useForm({ class_id: null, name: '' });
    const gradingColumnForm = useForm({ class_id: null, mapel_id: null, name: '', id: null });
    const journalForm = useForm({ id: null, class_id: null, tanggal: '', mapel: '', materi: '', link_rpp: '' });
    const scheduleForm = useForm({ class_id: null, hari: 'Senin', mapel: '', jamMulai: '', jamSelesai: '' });
    
    // Save profile action
    const handleProfileSubmit = (e) => {
        e.preventDefault();
        profileForm.post(route('teacher.profile.update'), {
            forceFormData: true,
            onSuccess: () => showToast('Profil berhasil diperbarui'),
            onError: () => showToast('Gagal memperbarui profil', 'error')
        });
    };

    // Class Create / Edit actions
    const handleClassCreate = (e) => {
        e.preventDefault();
        classForm.post(route('classes.store'), {
            onSuccess: () => {
                toggleModal('classCreate', false);
                classForm.reset();
                showToast('Kelas berhasil dibuat');
            }
        });
    };

    const handleClassUpdate = (e) => {
        e.preventDefault();
        classForm.put(route('classes.update', classForm.data.id), {
            onSuccess: () => {
                toggleModal('classEdit', false);
                classForm.reset();
                showToast('Nama kelas berhasil diubah');
            }
        });
    };

    const handleClassDelete = (id, name) => {
        triggerConfirm('Hapus Kelas?', `Yakin ingin menghapus kelas "${name}" beserta seluruh data siswanya secara permanen?`, () => {
            router.delete(route('classes.destroy', id), {
                onSuccess: () => showToast('Kelas berhasil dihapus')
            });
        });
    };

    // Student CRUD actions
    const handleStudentSubmit = (e) => {
        if (e) e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }

        const studentId = studentForm.data.id;
        const url = studentId ? route('students.update', studentId) : route('students.store');

        const payload = {
            class_id: currentClassId,
            name: studentForm.data.name || '',
            nisn: studentForm.data.nisn || '',
            jk: studentForm.data.jk || 'L',
            agama: studentForm.data.agama || 'Islam',
            tempat_lahir: studentForm.data.tempat_lahir || '',
            tanggal_lahir: studentForm.data.tanggal_lahir || null,
            alamat: studentForm.data.alamat || '',
            nama_ayah: studentForm.data.nama_ayah || '',
            nama_ibu: studentForm.data.nama_ibu || '',
            hp_ortu: studentForm.data.hp_ortu || '',
        };

        if (studentForm.data.foto instanceof File) {
            payload.foto = studentForm.data.foto;
        }

        setIsSavingStudent(true);

        router.post(url, payload, {
            onSuccess: () => {
                setIsSavingStudent(false);
                toggleModal('studentEdit', false);
                studentForm.reset();
                showToast(studentId ? 'Data siswa diperbarui' : 'Siswa berhasil ditambahkan');
            },
            onError: (err) => {
                setIsSavingStudent(false);
                const firstErr = err ? Object.values(err)[0] : null;
                showToast(firstErr || 'Gagal menyimpan data siswa', 'error');
            },
            onFinish: () => {
                setIsSavingStudent(false);
            }
        });
    };

    const handleStudentDelete = (id, name) => {
        triggerConfirm('Hapus Siswa?', `Yakin ingin menghapus data "${name}" secara permanen?`, () => {
            router.delete(route('students.destroy', id), {
                onSuccess: () => showToast('Siswa berhasil dihapus')
            });
        });
    };

    const handleMultipleStudentsDelete = () => {
        triggerConfirm('Hapus Siswa Masal?', `Yakin ingin menghapus ${selectedStudents.length} siswa terpilih secara permanen?`, () => {
            router.post(route('students.destroy_multiple'), { ids: selectedStudents }, {
                onSuccess: () => {
                    setSelectedStudents([]);
                    showToast('Siswa terpilih berhasil dihapus');
                }
            });
        });
    };

    // CSV & Excel Importer Helpers
    const [selectedImportFileName, setSelectedImportFileName] = useState('');
    const [isConvertingExcel, setIsConvertingExcel] = useState(false);

    const downloadSiswaExcelTemplate = () => {
        try {
            const data = [
                ['NAMA SISWA', 'JENIS KELAMIN', 'NISN', 'AGAMA', 'TEMPAT LAHIR', 'TANGGAL LAHIR', 'ALAMAT', 'NAMA AYAH', 'NAMA IBU', 'HP ORTU'],
                ['Ahmad Fauzi', 'L', '0012345678', 'Islam', 'Jakarta', '2012-05-15', 'Jl. Merdeka No. 1', 'Budi Santoso', 'Siti Rahma', '08123456789'],
                ['Siti Aminah', 'P', '0012345679', 'Islam', 'Bandung', '2012-08-20', 'Jl. Mawar No. 5', 'Joko Widodo', 'Ani Maryani', '08198765432'],
                ['Budi Pratama', 'L', '0012345680', 'Kristen', 'Surabaya', '2012-03-10', 'Jl. Pemuda No. 12', 'Agus Pratama', 'Dewi Lestari', '08134567890']
            ];
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet(data);
            ws['!cols'] = [
                { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 12 },
                { wch: 18 }, { wch: 15 }, { wch: 30 }, { wch: 20 },
                { wch: 20 }, { wch: 16 }
            ];
            XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
            XLSX.writeFile(wb, `Form_Template_Import_Siswa_${activeClass?.name || 'Kelas'}.xlsx`);
            showToast('Form Template Excel (.xlsx) berhasil diunduh!');
        } catch (err) {
            console.error('Error generating excel template:', err);
            window.location.href = '/templates/Template_Import_Siswa.xlsx';
        }
    };

    const downloadSiswaCsvTemplate = () => {
        const link = document.createElement("a");
        link.setAttribute("href", "/templates/Template_Import_Siswa.csv");
        link.setAttribute("download", `Form_Template_Import_Siswa_${activeClass?.name || 'Kelas'}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Form Template CSV (.csv) berhasil diunduh!');
    };

    const handleStudentFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectedImportFileName(file.name);
        
        const fileNameLower = file.name.toLowerCase();
        if (fileNameLower.endsWith('.xlsx') || fileNameLower.endsWith('.xls')) {
            setIsConvertingExcel(true);
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data = new Uint8Array(evt.target.result);
                    const wb = XLSX.read(data, { type: 'array' });
                    const firstSheetName = wb.SheetNames[0];
                    const worksheet = wb.Sheets[firstSheetName];
                    const csvText = XLSX.utils.sheet_to_csv(worksheet, { FS: ';' });
                    
                    const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8;' });
                    const convertedFile = new File([blob], file.name.replace(/\.(xlsx|xls)$/i, '.csv'), { type: 'text/csv' });
                    csvForm.setData('csv_file', convertedFile);
                    setIsConvertingExcel(false);
                    showToast('File Excel siap diimpor');
                } catch (err) {
                    setIsConvertingExcel(false);
                    showToast('Gagal memproses file Excel, pastikan file tidak diproteksi', 'error');
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            csvForm.setData('csv_file', file);
        }
    };

    const handleCsvImport = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }

        if (!csvForm.data.csv_file) {
            showToast('Silakan pilih file CSV atau Excel terlebih dahulu', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('class_id', currentClassId);
        formData.append('csv_file', csvForm.data.csv_file);

        router.post(route('students.import_csv'), formData, {
            onSuccess: () => {
                toggleModal('importCsv', false);
                csvForm.reset();
                setSelectedImportFileName('');
                showToast('Import data siswa berhasil!');
            },
            onError: () => showToast('Gagal memproses file import', 'error')
        });
    };

    // Subjects Actions
    const handleAddMapel = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const nameVal = mapelForm.data.name || '';
        if (!nameVal || !nameVal.trim()) {
            showToast('Nama mata pelajaran tidak boleh kosong', 'error');
            return;
        }
        router.post(route('subjects.store'), {
            class_id: currentClassId,
            name: nameVal.trim()
        }, {
            onSuccess: () => {
                mapelForm.reset();
                showToast('Mata pelajaran berhasil ditambahkan');
            },
            onError: (err) => showToast(Object.values(err)[0] || 'Gagal menambahkan mata pelajaran', 'error')
        });
    };

    const handleDeleteMapel = (id, name) => {
        triggerConfirm('Hapus Mapel?', `Yakin ingin menghapus mata pelajaran "${name}"? Seluruh data nilai mapel ini juga akan terhapus.`, () => {
            router.delete(route('subjects.destroy', id), {
                onSuccess: () => showToast('Mata pelajaran dihapus')
            });
        });
    };

    // Grading Columns & Values
    const [selectedMapelId, setSelectedMapelId] = useState(null);
    const activeMapel = activeClass?.mapel.find(m => m.id === selectedMapelId) || activeClass?.mapel[0] || null;
    
    // Auto-update selected mapel
    useEffect(() => {
        if (activeClass?.mapel.length > 0 && !selectedMapelId) {
            setSelectedMapelId(activeClass.mapel[0].id);
        }
    }, [activeClass]);

    const handleAddGradingColumn = (e) => {
        e.preventDefault();
        if (!currentClassId || !selectedMapelId) {
            showToast('Pilih mata pelajaran terlebih dahulu', 'error');
            return;
        }
        const colNameVal = gradingColumnForm.data.name || '';
        if (!colNameVal || !colNameVal.trim()) {
            showToast('Nama kolom penilaian tidak boleh kosong', 'error');
            return;
        }
        
        const payload = {
            class_id: currentClassId,
            mapel_id: selectedMapelId,
            name: colNameVal.trim()
        };

        if (gradingColumnForm.data.id) {
            router.put(route('grading_columns.update', gradingColumnForm.data.id), payload, {
                onSuccess: () => {
                    gradingColumnForm.reset();
                    showToast('Kolom penilaian berhasil diperbarui');
                },
                onError: (err) => showToast(Object.values(err)[0] || 'Gagal memperbarui kolom', 'error')
            });
        } else {
            router.post(route('grading_columns.store'), payload, {
                onSuccess: () => {
                    gradingColumnForm.reset();
                    showToast('Kolom penilaian berhasil disimpan');
                },
                onError: (err) => showToast(Object.values(err)[0] || 'Gagal menyimpan kolom', 'error')
            });
        }
    };

    const handleDeleteGradingColumn = (colId, colName) => {
        const numericId = colId.replace('col_', '');
        triggerConfirm('Hapus Kolom?', `Yakin ingin menghapus kolom penilaian "${colName}" beserta seluruh isinya?`, () => {
            router.delete(route('grading_columns.destroy', numericId), {
                onSuccess: () => showToast('Kolom penilaian dihapus')
            });
        });
    };

    // Grades update local buffer & save
    const [gradesBuffer, setGradesBuffer] = useState({});
    
    useEffect(() => {
        if (activeClass && selectedMapelId) {
            const mapelNilai = activeClass.nilaiPerMapel?.[selectedMapelId] || activeClass.nilaiPerMapel?.[String(selectedMapelId)];
            if (mapelNilai) {
                setGradesBuffer(mapelNilai.nilaiData || {});
            } else {
                setGradesBuffer({});
            }
        }
    }, [activeClass, selectedMapelId]);

    const handleGradeChange = (siswaId, colId, value) => {
        setGradesBuffer(prev => ({
            ...prev,
            [siswaId]: {
                ...(prev[siswaId] || {}),
                [colId]: value
            }
        }));
    };

    const handleSaveGrades = () => {
        const gradesToSend = [];
        Object.keys(gradesBuffer).forEach(siswaId => {
            Object.keys(gradesBuffer[siswaId]).forEach(colId => {
                const numericColId = colId.replace('col_', '');
                gradesToSend.push({
                    siswa_id: siswaId,
                    grading_column_id: numericColId,
                    value: gradesBuffer[siswaId][colId]
                });
            });
        });

        router.post(route('grades.update'), { grades: gradesToSend }, {
            onSuccess: () => showToast('Nilai siswa berhasil disimpan')
        });
    };

    const handleGlobalSave = () => {
        let hasAction = false;
        
        if (gradesBuffer && Object.keys(gradesBuffer).length > 0) {
            handleSaveGrades();
            hasAction = true;
        }

        if (absenStatuses && Object.keys(absenStatuses).length > 0) {
            handleSaveAttendance();
            hasAction = true;
        }

        if (!hasAction) {
            showToast('Tidak ada data nilai atau absensi baru untuk disimpan', 'info');
        }
    };

    // Attendance records local state
    const [absenDate, setAbsenDate] = useState(new Date().toISOString().split('T')[0]);
    const [absenStatuses, setAbsenStatuses] = useState({});

    // Sync local attendance grid
    useEffect(() => {
        if (activeClass) {
            const statuses = {};
            activeClass.siswa.forEach(s => {
                const record = activeClass.absenSiswa.find(a => a.siswaId === s.id && a.tanggal === absenDate);
                statuses[s.id] = record ? record.status : '';
            });
            setAbsenStatuses(statuses);
        }
    }, [activeClass, absenDate]);

    const handleAbsenChange = (siswaId, status) => {
        setAbsenStatuses(prev => ({ ...prev, [siswaId]: status }));
    };

    const handleSaveAttendance = () => {
        const payload = Object.keys(absenStatuses).map(siswaId => ({
            siswa_id: siswaId,
            status: absenStatuses[siswaId] || 'hadir' // default to hadir if unselected
        }));

        router.post(route('attendance.update'), {
            class_id: currentClassId,
            tanggal: absenDate,
            attendances: payload
        }, {
            onSuccess: () => showToast('Absensi berhasil disimpan')
        });
    };

    const handleSetAllHadir = () => {
        if (!activeClass) return;
        const allHadir = {};
        activeClass.siswa.forEach(s => { allHadir[s.id] = 'hadir'; });
        setAbsenStatuses(allHadir);
        showToast('Semua diatur hadir. Klik simpan untuk menyimpan data.', 'success');
    };

    const handleResetAttendance = () => {
        triggerConfirm('Kosongkan Absen?', `Yakin ingin mengosongkan seluruh data absen di tanggal ${absenDate}?`, () => {
            router.post(route('attendance.reset'), {
                class_id: currentClassId,
                tanggal: absenDate
            }, {
                onSuccess: () => showToast('Absensi berhasil dikosongkan')
            });
        });
    };

    // Backup & Restore / Tarik Data Handlers
    const [jurnalSubTab, setJurnalSubTab] = useState('jurnal');

    const handleBackupRestoreSubmit = (e) => {
        e.preventDefault();
        if (!restoreFile) {
            showToast('Silakan pilih file backup JSON terlebih dahulu', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('class_id', currentClassId);
        formData.append('backup_file', restoreFile);
        formData.append('import_mode', restoreMode);

        setIsRestoring(true);
        router.post(route('classes.restore'), formData, {
            onSuccess: () => {
                setIsRestoring(false);
                setRestoreFile(null);
                showToast('Proses tarik / impor data semester berhasil!');
            },
            onError: () => {
                setIsRestoring(false);
                showToast('Gagal memproses file backup JSON', 'error');
            }
        });
    };

    const handleResetClassData = () => {
        triggerConfirm(
            'Reset Data Operasional Kelas?', 
            `Apakah Anda yakin ingin mereset seluruh data absensi, jurnal, jadwal, inventaris, dan nilai pada kelas "${activeClass?.name}"? Data siswa dan mata pelajaran akan tetap tersimpan.`, 
            () => {
                router.post(route('classes.reset_data'), { class_id: currentClassId }, {
                    onSuccess: () => showToast('Data operasional kelas berhasil direset'),
                    onError: () => showToast('Gagal mereset data kelas', 'error')
                });
            }
        );
    };

    // Journals actions
    const handleJournalSubmit = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const getJVal = (k) => journalForm.data?.[k] !== undefined ? journalForm.data[k] : journalForm[k];
        router.post(route('journals.store'), {
            id: getJVal('id'),
            class_id: currentClassId,
            tanggal: getJVal('tanggal'),
            mapel: getJVal('mapel'),
            materi: getJVal('materi'),
            link_rpp: getJVal('link_rpp')
        }, {
            onSuccess: () => {
                journalForm.reset();
                showToast(getJVal('id') ? 'Jurnal diperbarui' : 'Jurnal terposting');
            },
            onError: (err) => showToast(Object.values(err)[0] || 'Gagal memposting jurnal', 'error')
        });
    };

    const handleEditJournal = (j) => {
        journalForm.setData({
            id: j.id,
            class_id: currentClassId,
            tanggal: j.tanggal,
            mapel: j.mapel || '',
            materi: j.materi,
            link_rpp: j.link_rpp || ''
        });
        showToast(`Mode Edit: Mengedit jurnal tanggal ${j.tanggal}`);
        setTimeout(() => {
            const formElem = document.getElementById('formJurnal');
            if (formElem) {
                formElem.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 50);
    };

    const handleDeleteJournal = (id) => {
        triggerConfirm('Hapus Jurnal?', 'Yakin ingin menghapus postingan jurnal harian ini?', () => {
            router.delete(route('journals.destroy', id), {
                onSuccess: () => showToast('Jurnal berhasil dihapus')
            });
        });
    };

    // Schedule actions
    const scheduleCsvForm = useForm({ class_id: null, csv_file: null });
    
    const handleScheduleSubmit = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const getSVal = (k) => scheduleForm.data?.[k] !== undefined ? scheduleForm.data[k] : scheduleForm[k];
        router.post(route('schedules.store'), {
            id: getSVal('id'),
            class_id: currentClassId,
            hari: getSVal('hari'),
            mapel: getSVal('mapel'),
            jamMulai: getSVal('jamMulai'),
            jamSelesai: getSVal('jamSelesai')
        }, {
            onSuccess: () => {
                scheduleForm.reset();
                showToast('Jadwal pelajaran disimpan');
            },
            onError: (err) => showToast(Object.values(err)[0] || 'Gagal menyimpan jadwal', 'error')
        });
    };

    const handleDeleteSchedule = (id) => {
        triggerConfirm('Hapus Jadwal?', 'Yakin ingin menghapus jadwal pelajaran ini?', () => {
            router.delete(route('schedules.destroy', id), {
                onSuccess: () => showToast('Jadwal berhasil dihapus')
            });
        });
    };

    const handleScheduleCsvImport = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const formData = new FormData();
        formData.append('class_id', currentClassId);
        const csvVal = scheduleCsvForm.data.csv_file;
        if (csvVal) formData.append('csv_file', csvVal);

        router.post(route('schedules.import_csv'), formData, {
            onSuccess: () => {
                scheduleCsvForm.reset();
                showToast('Import jadwal dari CSV berhasil!');
            },
            onError: () => showToast('Gagal memproses file CSV jadwal', 'error')
        });
    };

    const downloadJadwalCsvTemplate = () => {
        const csvContent = "data:text/csv;charset=utf-8,Hari,Mata Pelajaran,Jam Mulai,Jam Selesai\nSenin,Matematika,07:30,08:40\nSenin,Pendidikan Agama,08:40,09:50\nSelasa,Bahasa Indonesia,07:30,08:40\nSelasa,IPAS,08:40,09:50\nRabu,Seni Budaya,07:30,08:40\nKamis,Bahasa Inggris,07:30,08:40\nJumat,PJOK,07:30,08:40\nSabtu,Pancasila,07:30,08:40";
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Template_Jadwal_Pelajaran_${activeClass?.name || 'Kelas'}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Piket Action & Auto Generator
    const handlePiketSave = (hari, studentIds) => {
        router.post(route('piket.save'), {
            class_id: currentClassId,
            hari,
            siswa_ids: studentIds
        }, {
            onSuccess: () => showToast(`Daftar Piket ${hari} berhasil disimpan`)
        });
    };

    const handleAutoPiketGenerator = () => {
        if (!activeClass || activeClass.siswa.length === 0) {
            showToast('Belum ada siswa terdaftar di kelas ini', 'error');
            return;
        }
        triggerConfirm('Bagi Rata Piket Otomatis?', 'Seluruh siswa di kelas ini akan dibagi secara merata untuk piket hari Senin sampai Sabtu. Lanjutkan?', () => {
            const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            const students = [...activeClass.siswa];
            for (let i = students.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [students[i], students[j]] = [students[j], students[i]];
            }
            
            const piketData = {};
            days.forEach((day, index) => {
                piketData[day] = students.filter((_, idx) => idx % days.length === index).map(s => s.id);
            });

            router.post(route('piket.save_all'), {
                class_id: currentClassId,
                piket_data: piketData
            }, {
                onSuccess: () => showToast('Jadwal piket berhasil dibagi rata secara otomatis!')
            });
        });
    };

    // Violations Actions
    const violationForm = useForm({ id: null, class_id: null, siswa_id: '', tanggal: '', kategori: 'Ringan', deskripsi: '', tindakan: '' });
    const handleViolationSubmit = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const getVVal = (k) => violationForm.data?.[k] !== undefined ? violationForm.data[k] : violationForm[k];
        router.post(route('violations.store'), {
            id: getVVal('id'),
            class_id: currentClassId,
            siswa_id: getVVal('siswa_id'),
            tanggal: getVVal('tanggal'),
            kategori: getVVal('kategori'),
            deskripsi: getVVal('deskripsi'),
            tindakan: getVVal('tindakan')
        }, {
            onSuccess: () => {
                violationForm.reset();
                showToast(getVVal('id') ? 'Catatan pelanggaran diperbarui' : 'Pelanggaran berhasil dicatat');
            },
            onError: (err) => showToast(Object.values(err)[0] || 'Gagal menyimpan pelanggaran', 'error')
        });
    };

    const handleDeleteViolation = (id) => {
        triggerConfirm('Hapus Catatan?', 'Yakin ingin menghapus catatan pelanggaran siswa ini?', () => {
            router.delete(route('violations.destroy', id), {
                onSuccess: () => showToast('Catatan pelanggaran dihapus')
            });
        });
    };

    // Inventory Actions
    const inventoryForm = useForm({ id: null, class_id: null, nama_barang: '', jumlah: 1, kondisi: 'Baik', keterangan: '' });
    const handleInventorySubmit = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const getIVal = (k) => inventoryForm.data?.[k] !== undefined ? inventoryForm.data[k] : inventoryForm[k];
        router.post(route('inventory.store'), {
            id: getIVal('id'),
            class_id: currentClassId,
            nama_barang: getIVal('nama_barang'),
            jumlah: getIVal('jumlah'),
            kondisi: getIVal('kondisi'),
            keterangan: getIVal('keterangan')
        }, {
            onSuccess: () => {
                inventoryForm.reset();
                showToast(getIVal('id') ? 'Data inventaris diperbarui' : 'Barang ditambahkan ke inventaris');
            },
            onError: (err) => showToast(Object.values(err)[0] || 'Gagal menyimpan inventaris', 'error')
        });
    };

    const handleDeleteInventory = (id) => {
        triggerConfirm('Hapus Barang?', 'Yakin menghapus barang ini dari daftar inventaris kelas?', () => {
            router.delete(route('inventory.destroy', id), {
                onSuccess: () => showToast('Barang inventaris dihapus')
            });
        });
    };

    // Book Loans Actions
    const loanForm = useForm({ id: null, class_id: null, siswa_id: '', tanggal_pinjam: '', tanggal_kembali: '', judul_buku: '', status: 'Dipinjam' });
    const handleLoanSubmit = (e) => {
        e.preventDefault();
        if (!currentClassId) {
            showToast('Pilih kelas terlebih dahulu', 'error');
            return;
        }
        const getLVal = (k) => loanForm.data?.[k] !== undefined ? loanForm.data[k] : loanForm[k];
        router.post(route('loans.store'), {
            id: getLVal('id'),
            class_id: currentClassId,
            siswa_id: getLVal('siswa_id'),
            tanggal_pinjam: getLVal('tanggal_pinjam'),
            tanggal_kembali: getLVal('tanggal_kembali'),
            judul_buku: getLVal('judul_buku'),
            status: getLVal('status')
        }, {
            onSuccess: () => {
                loanForm.reset();
                showToast(getLVal('id') ? 'Catatan pinjaman diperbarui' : 'Peminjaman berhasil dicatat');
            },
            onError: (err) => showToast(Object.values(err)[0] || 'Gagal menyimpan peminjaman', 'error')
        });
    };

    const handleDeleteLoan = (id) => {
        triggerConfirm('Hapus Catatan?', 'Yakin ingin menghapus riwayat peminjaman buku ini?', () => {
            router.delete(route('loans.destroy', id), {
                onSuccess: () => showToast('Catatan peminjaman dihapus')
            });
        });
    };

    // Logout action
    const handleLogout = () => {
        router.post(route('logout'));
    };

    // ----------------------------------------------------
    // PRINT & EXPORT DOCUMENT GENERATION
    // ----------------------------------------------------
    const handlePrintHtml = (htmlContent) => {
        const win = window.open('', '_blank');
        win.document.write(`
            <html>
                <head>
                    <title>Cetak Dokumen</title>
                    <style>
                        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; color: #333; }
                        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f5f5f5; }
                        .text-center { text-align: center; }
                        .font-bold { font-weight: bold; }
                        .kop-container { display: flex; align-items: center; border-bottom: 4px double #000; padding-bottom: 12px; margin-bottom: 20px; }
                        .kop-logo { width: 80px; height: 80px; flex-shrink: 0; }
                        .kop-text { text-align: center; flex-grow: 1; }
                        .kop-header { font-size: 13px; font-weight: bold; margin: 0; line-height: 1.2; letter-spacing: 0.5px; }
                        .kop-title { font-size: 18px; font-weight: 800; margin: 3px 0; }
                        .kop-subtitle { font-size: 11px; margin: 3px 0 0 0; opacity: 0.9; }
                        .signature-container { margin-top: 50px; display: flex; justify-content: space-between; font-size: 12px; page-break-inside: avoid; }
                        .signature-box { text-align: left; width: 250px; }
                    </style>
                </head>
                <body>
                    ${htmlContent}
                    <script>
                        window.onload = function() {
                            window.print();
                            setTimeout(function() { window.close(); }, 500);
                        }
                    </script>
                </body>
            </html>
        `);
        win.document.close();
    };

    const generateKopSurat = () => {
        const schoolName = initialProfile.namaSekolah || 'SEKOLAH DASAR NEGERI 007 LONG IKIS';
        const address = initialProfile.alamat || 'Jl.Teluk Adang RT.002 Desa Muara Adang Kecamatan Long Ikis Kode Pos : 76282';

        const logoKiriHtml = initialProfile.logoKiri 
            ? `<img class="kop-logo" src="${initialProfile.logoKiri}" alt="Logo Kiri" style="object-fit: contain;" />`
            : `<svg class="kop-logo" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <path d="M 15,10 C 35,10 50,5 50,5 C 50,5 65,10 85,10 L 85,55 C 85,75 50,95 50,95 C 50,95 15,75 15,55 Z" fill="#3a86c8" stroke="#ff9f00" stroke-width="2"/>
                    <path d="M 20,13 L 80,13 L 75,25 L 25,25 Z" fill="#ff9f00"/>
                    <text x="50" y="21" font-size="6.5" font-family="Arial, sans-serif" font-weight="bold" fill="#ffffff" text-anchor="middle">KABUPATEN PASER</text>
                    <path d="M 23,35 C 20,55 35,78 50,82 C 65,78 80,55 77,35" fill="none" stroke="#2ea23a" stroke-width="4" stroke-linecap="round"/>
                    <path d="M 27,38 C 24,55 35,74 50,78 C 65,74 76,55 73,38" fill="none" stroke="#ffcc00" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="50" cy="53" r="16" fill="#d9230f" stroke="#ffffff" stroke-width="1.5"/>
                    <polygon points="40,43 60,43 55,63 45,63" fill="#ffcc00" stroke="#000000" stroke-width="1"/>
                    <line x1="50" y1="43" x2="50" y2="63" stroke="#000000" stroke-width="1"/>
                    <line x1="43" y1="53" x2="57" y2="53" stroke="#000000" stroke-width="1"/>
                    <path d="M 25,82 Q 50,90 75,82 L 70,88 Q 50,94 30,88 Z" fill="#ffffff" stroke="#ff9f00" stroke-width="1"/>
                    <text x="50" y="87" font-size="5" font-family="Arial, sans-serif" font-weight="bold" fill="#000000" text-anchor="middle">GAYA TAKA</text>
                </svg>`;

        const logoKananHtml = initialProfile.logoKanan 
            ? `<img class="kop-logo" src="${initialProfile.logoKanan}" alt="Logo Kanan" style="object-fit: contain;" />`
            : `<svg class="kop-logo" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <path id="text-path" d="M 22,28 A 33,33 0 0,1 78,28" />
                    </defs>
                    <polygon points="50,5 92,35 76,85 24,85 8,35" fill="#00a2e8" stroke="#005b8a" stroke-width="1"/>
                    <polygon points="50,9 88,37 73,81 27,81 12,37" fill="none" stroke="#ffffff" stroke-width="2"/>
                    <path d="M 50,45 C 55,45 62,35 66,28 C 68,34 68,42 66,48 C 72,42 78,35 83,30 C 81,38 79,46 73,50 C 79,50 85,48 90,46 C 85,54 78,57 70,57 C 65,57 58,62 50,68 C 42,62 35,57 30,57 C 22,57 15,54 10,46 C 15,48 21,50 27,50 C 21,46 19,38 17,30 C 22,35 28,42 34,48 C 32,42 32,34 34,28 C 38,35 45,45 50,45 Z" fill="#ffffff"/>
                    <circle cx="50" cy="54" r="7" fill="#ffcc00"/>
                    <path d="M 50,38 C 52,43 55,47 50,54 C 45,47 48,43 50,38 Z" fill="#ff7f00"/>
                    <path d="M 28,74 C 38,71 47,75 50,78 C 53,75 62,71 72,74 L 72,66 C 62,63 53,67 50,70 C 47,67 38,63 28,66 Z" fill="#ffffff"/>
                    <text font-size="5" font-family="Arial, sans-serif" font-weight="bold" fill="#003550" text-anchor="middle">
                        <textPath href="#text-path" startOffset="50%">TUT WURI HANDAYANI</textPath>
                    </text>
                </svg>`;

        return `
            <div class="kop-container">
                ${logoKiriHtml}
                <div class="kop-text">
                    <h4 class="kop-header">PEMERINTAH KABUPATEN PASER</h4>
                    <h4 class="kop-header">DINAS PENDIDIKAN DAN KEBUDAYAAN</h4>
                    <h2 class="kop-title">${schoolName.toUpperCase()}</h2>
                    <p class="kop-subtitle">Alamat : ${address}</p>
                </div>
                ${logoKananHtml}
            </div>
        `;
    };

    const generateSignatureBlock = () => {
        const todayFormatted = new Date().toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        const guruName = profileForm.data.namaGuru || initialProfile.namaGuru || '-';
        const guruNip = profileForm.data.nip || initialProfile.nip || '-';
        const kepsekName = profileForm.data.namaKepsek || initialProfile.namaKepsek || '-';
        const kepsekNip = profileForm.data.nipKepsek || initialProfile.nipKepsek || '-';
        
        return `
            <div class="signature-container">
                <div class="signature-box">
                    <p style="margin-bottom: 60px;">Mengetahui,<br/><b>Kepala Sekolah</b></p>
                    <p style="margin: 0; text-decoration: underline; font-weight: bold;">${kepsekName}</p>
                    <p style="margin: 0;">NIP. ${kepsekNip}</p>
                </div>
                <div class="signature-box" style="text-align: right;">
                    <p style="margin-bottom: 60px;">Long Ikis, ${todayFormatted}<br/><b>Guru Kelas / Mapel</b></p>
                    <p style="margin: 0; text-decoration: underline; font-weight: bold;">${guruName}</p>
                    <p style="margin: 0;">NIP. ${guruNip}</p>
                </div>
            </div>
        `;
    };

    // Print actions triggers
    const handlePrintDailyAttendance = () => {
        if (!activeClass) return;
        let rows = '';
        activeClass.siswa.forEach((s, idx) => {
            const status = absenStatuses[s.id] || '-';
            rows += `
                <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td>${s.name}</td>
                    <td class="text-center">${s.jk}</td>
                    <td class="text-center font-bold">${status.toUpperCase()}</td>
                </tr>
            `;
        });

        const html = `
            ${generateKopSurat()}
            <h3 class="text-center">REKAP ABSENSI HARIAN SISWA</h3>
            <p><b>Kelas:</b> ${activeClass.name || activeClass.nama} | <b>Tanggal:</b> ${absenDate}</p>
            <table>
                <thead>
                    <tr>
                        <th style="width: 40px;" class="text-center">NO</th>
                        <th>NAMA SISWA</th>
                        <th style="width: 50px;" class="text-center">JK</th>
                        <th style="width: 100px;" class="text-center">STATUS</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
            ${generateSignatureBlock()}
        `;
        handlePrintHtml(html);
        toggleModal('cetakAbsenHarian', false);
    };

    const handlePrintDataSiswa = () => {
        if (!activeClass) return;
        let rows = '';
        activeClass.siswa.forEach((s, idx) => {
            rows += `
                <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td><b>${s.name}</b></td>
                    <td class="text-center">${s.jk}</td>
                    <td>${s.nisn || '-'}</td>
                    <td>${s.tempatLahir || '-'}, ${s.tanggalLahir || '-'}</td>
                    <td>${s.alamat || '-'}</td>
                </tr>
            `;
        });

        const html = `
            ${generateKopSurat()}
            <h3 class="text-center">DAFTAR INDUK DATA SISWA KELAS</h3>
            <p><b>Kelas:</b> ${activeClass.name || activeClass.nama} | <b>Tahun Pelajaran:</b> ${initialProfile.tahunPelajaran}</p>
            <table>
                <thead>
                    <tr>
                        <th style="width: 30px;" class="text-center">NO</th>
                        <th>NAMA LENGKAP</th>
                        <th style="width: 30px;" class="text-center">JK</th>
                        <th>NISN</th>
                        <th>TEMPAT, TGL LAHIR</th>
                        <th>ALAMAT</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
            ${generateSignatureBlock()}
        `;
        handlePrintHtml(html);
        toggleModal('cetakDataSiswa', false);
    };

    const handlePrintGrades = () => {
        if (!activeClass || !activeMapel) return;
        const mapelNilai = activeClass.nilaiPerMapel[selectedMapelId];
        if (!mapelNilai) return;

        let headers = '';
        mapelNilai.kolomNilai.forEach(col => {
            headers += `<th class="text-center">${col.nama}</th>`;
        });

        let rows = '';
        activeClass.siswa.forEach((s, idx) => {
            let gradeCols = '';
            let total = 0;
            let count = 0;
            
            mapelNilai.kolomNilai.forEach(col => {
                const val = gradesBuffer[s.id]?.[col.id] || null;
                if (val !== null) {
                    total += parseFloat(val);
                    count++;
                }
                gradeCols += `<td class="text-center">${val !== null ? val : '-'}</td>`;
            });

            const avg = count > 0 ? (total / count).toFixed(2) : '-';
            rows += `
                <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td><b>${s.name}</b></td>
                    ${gradeCols}
                    <td class="text-center font-bold" style="background-color: #f9f9f9;">${avg}</td>
                </tr>
            `;
        });

        const html = `
            ${generateKopSurat()}
            <h3 class="text-center">DAFTAR HASIL BELAJAR SISWA</h3>
            <p><b>Kelas:</b> ${activeClass.name || activeClass.nama} | <b>Mata Pelajaran:</b> ${activeMapel.name}</p>
            <table>
                <thead>
                    <tr>
                        <th style="width: 40px;" class="text-center">NO</th>
                        <th>NAMA LENGKAP</th>
                        ${headers}
                        <th style="width: 80px;" class="text-center">RATA-RATA</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
            ${generateSignatureBlock()}
        `;
        handlePrintHtml(html);
    };

    const handlePrintPelanggaran = () => {
        if (!activeClass) return;
        let rows = '';
        activeClass.pelanggaranSiswa.forEach((p, idx) => {
            const stName = activeClass.siswa.find(s => s.id === p.siswaId)?.name || 'Siswa';
            rows += `
                <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td>${p.tanggal}</td>
                    <td><b>${stName}</b></td>
                    <td>${p.kategori}</td>
                    <td>${p.deskripsi}</td>
                    <td>${p.tindakan}</td>
                </tr>
            `;
        });

        const html = `
            ${generateKopSurat()}
            <h3 class="text-center">LAPORAN PELANGGARAN KEDISIPLINAN SISWA</h3>
            <p><b>Kelas:</b> ${activeClass.name || activeClass.nama} | <b>Tahun Pelajaran:</b> ${initialProfile.tahunPelajaran}</p>
            <table>
                <thead>
                    <tr>
                        <th style="width: 40px;" class="text-center">NO</th>
                        <th style="width: 90px;">TANGGAL</th>
                        <th>NAMA SISWA</th>
                        <th style="width: 80px;">KATEGORI</th>
                        <th>DESKRIPSI KASUS</th>
                        <th>TINDAKAN / SANKSI</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows || '<tr><td colspan="6" class="text-center">Tidak ada riwayat pelanggaran tercatat.</td></tr>'}
                </tbody>
            </table>
            ${generateSignatureBlock()}
        `;
        handlePrintHtml(html);
        toggleModal('cetakPelanggaran', false);
    };

    const handlePrintInventaris = () => {
        if (!activeClass) return;
        let rows = '';
        activeClass.inventarisKelas.forEach((iv, idx) => {
            rows += `
                <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td><b>${iv.nama_barang}</b></td>
                    <td class="text-center">${iv.jumlah}</td>
                    <td class="text-center">${iv.kondisi}</td>
                    <td>${iv.keterangan || '-'}</td>
                </tr>
            `;
        });

        const html = `
            ${generateKopSurat()}
            <h3 class="text-center">DAFTAR INVENTARIS BARANG KELAS</h3>
            <p><b>Kelas:</b> ${activeClass.name || activeClass.nama} | <b>Tahun Pelajaran:</b> ${initialProfile.tahunPelajaran}</p>
            <table>
                <thead>
                    <tr>
                        <th style="width: 40px;" class="text-center">NO</th>
                        <th>NAMA BARANG / FASILITAS</th>
                        <th style="width: 80px;" class="text-center">JUMLAH</th>
                        <th style="width: 120px;" class="text-center">KONDISI</th>
                        <th>KETERANGAN TAMBAHAN</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows || '<tr><td colspan="5" class="text-center">Belum ada barang inventaris terdaftar.</td></tr>'}
                </tbody>
            </table>
            ${generateSignatureBlock()}
        `;
        handlePrintHtml(html);
        toggleModal('cetakInventaris', false);
    };

    // Sub-render helpers for tabs
    const renderActiveTabContent = () => {
        if (!activeClass) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[40vh] text-center opacity-70 p-6">
                    <i className="fas fa-graduation-cap text-5xl mb-4 text-blue-500"></i>
                    <h3 className="font-bold text-xl mb-2">Belum Ada Kelas Aktif</h3>
                    <p className="max-w-md text-sm mb-4">Silakan pilih kelas Anda atau buat ruang kelas baru di menu Workspace.</p>
                    <button 
                        onClick={() => toggleModal('classSelector', true)} 
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md transition"
                    >
                        <i className="fas fa-plus mr-2"></i>Pilih / Buat Kelas
                    </button>
                </div>
            );
        }

        switch (activeTab) {
            case 'dashboard':
                return (
                    <div className="space-y-6">
                        {/* Summary Cards */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-purple-600/70 to-indigo-500/50 text-white">
                                <i className="fas fa-users text-3xl mb-2 opacity-95"></i>
                                <div className="font-orbitron font-bold text-4xl">{activeClass.siswa.length}</div>
                                <div className="text-xs font-bold uppercase tracking-wider opacity-85 mt-1">Total Siswa</div>
                            </div>
                            <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-green-500/70 to-emerald-600/50 text-white">
                                <i className="fas fa-male text-3xl mb-2 opacity-95"></i>
                                <div className="font-orbitron font-bold text-4xl">{activeClass.siswa.filter(s => s.jk === 'L').length}</div>
                                <div className="text-xs font-bold uppercase tracking-wider opacity-85 mt-1">Laki-laki</div>
                            </div>
                            <div className="rounded-3xl p-5 text-center glass-card-vibrant bg-gradient-to-br from-pink-500/70 to-rose-600/50 text-white">
                                <i className="fas fa-female text-3xl mb-2 opacity-95"></i>
                                <div className="font-orbitron font-bold text-4xl">{activeClass.siswa.filter(s => s.jk === 'P').length}</div>
                                <div className="text-xs font-bold uppercase tracking-wider opacity-85 mt-1">Perempuan</div>
                            </div>
                        </div>

                        {/* Visi Misi */}
                        <div className="glass-item rounded-3xl p-6 shadow-sm border-l-4 border-teal-500 bg-white/5">
                            <h3 className="font-orbitron font-bold text-lg mb-4 flex items-center gap-2 text-teal-600 dark:text-teal-400">
                                <i className="fas fa-bullseye"></i> Visi & Misi {initialProfile.namaSekolah || 'Sekolah'}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <h4 className="font-bold text-xs uppercase tracking-widest text-teal-600 dark:text-teal-400 mb-2">Visi</h4>
                                    <p className="text-sm italic opacity-95 leading-relaxed bg-black/5 dark:bg-white/5 p-4 rounded-2xl min-h-[90px] border border-white/5 shadow-inner whitespace-pre-line">
                                        {initialProfile.visiSekolah || 'Belum ada visi sekolah yang diatur.'}
                                    </p>
                                </div>
                                <div>
                                    <h4 className="font-bold text-xs uppercase tracking-widest text-teal-600 dark:text-teal-400 mb-2">Misi</h4>
                                    <p className="text-sm italic opacity-95 leading-relaxed bg-black/5 dark:bg-white/5 p-4 rounded-2xl min-h-[90px] border border-white/5 shadow-inner whitespace-pre-line">
                                        {initialProfile.misiSekolah || 'Belum ada misi sekolah yang diatur.'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Info Row */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="rounded-3xl p-6 glass-item border-l-4 border-blue-500 flex flex-col justify-center shadow-sm">
                                <h3 className="font-orbitron font-bold text-lg mb-2"><i className="fas fa-info-circle text-blue-500 mr-2"></i>Tentang Aplikasi</h3>
                                <p className="opacity-80 mb-4 text-sm leading-relaxed">
                                    Selamat datang di sistem manajemen guru digital. Gunakan tabs navigasi di atas untuk mengelola data siswa, jadwal, inventaris, dan penilaian kelas secara efisien.
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    <button onClick={() => toggleModal('whatsNew', true)} className="py-3 rounded-xl font-bold text-white shadow-lg bg-indigo-600 hover:bg-indigo-700 text-xs transition flex justify-center items-center gap-2">
                                        <i className="fas fa-sparkles"></i>FITUR BARU
                                    </button>
                                    <button onClick={() => toggleModal('donasi', true)} className="py-3 rounded-xl font-bold text-white shadow-lg bg-emerald-500 hover:bg-emerald-600 text-xs transition flex justify-center items-center gap-2">
                                        <i className="fas fa-heart"></i>DONASI
                                    </button>
                                </div>
                            </div>
                            
                            {/* Piket & Schedules of Today */}
                            <div className="rounded-3xl p-6 glass-item border-l-4 border-yellow-500 shadow-sm flex flex-col">
                                <h3 className="font-orbitron font-bold text-lg mb-4 flex items-center gap-2"><i className="fas fa-trophy text-yellow-500"></i>Jadwal Hari Ini</h3>
                                <div className="space-y-2 flex-1">
                                    {activeClass.jadwalPelajaran.length === 0 ? (
                                        <p className="opacity-50 text-xs font-bold text-center py-6">Tidak ada jadwal pelajaran hari ini.</p>
                                    ) : (
                                        activeClass.jadwalPelajaran.map(jd => (
                                            <div key={jd.id} className="p-3 bg-black/5 dark:bg-white/5 rounded-xl border border-white/5 flex justify-between items-center text-sm font-bold">
                                                <span>{jd.mapel}</span>
                                                <span className="text-xs bg-yellow-500/20 text-yellow-600 px-2 py-0.5 rounded-lg border border-yellow-500/20">
                                                    {jd.jamMulai} - {jd.jamSelesai}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'absenHarian':
                return (
                    <div className="space-y-6">
                        <div className="rounded-3xl p-5 glass-item shadow-sm flex flex-col md:flex-row gap-3 items-end">
                            <div className="flex-1 w-full">
                                <label className="block text-xs font-semibold mb-1 opacity-80"><i className="fas fa-calendar-day text-blue-500 mr-1"></i>Tanggal Absen</label>
                                <input 
                                    type="date" 
                                    value={absenDate} 
                                    onChange={(e) => setAbsenDate(e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input font-bold" 
                                />
                            </div>
                            <div className="flex gap-2 w-full md:w-auto">
                                <button onClick={handleSetAllHadir} className="flex-1 md:flex-none px-5 py-3 rounded-xl font-bold text-white bg-green-600 flex items-center justify-center gap-2 shadow-sm transition hover:-translate-y-1">
                                    <i className="fas fa-check-double"></i>Hadir Semua
                                </button>
                                <button onClick={() => toggleModal('cetakAbsenHarian', true)} className="flex-1 md:flex-none px-5 py-3 rounded-xl font-bold text-white bg-blue-600 flex items-center justify-center gap-2 shadow-sm transition hover:-translate-y-1">
                                    <i className="fas fa-print"></i>Cetak
                                </button>
                                <button onClick={handleResetAttendance} className="flex-1 md:flex-none px-5 py-3 rounded-xl font-bold text-white bg-red-500 flex items-center justify-center gap-2 shadow-sm transition hover:-translate-y-1">
                                    <i className="fas fa-undo"></i>Kosongkan
                                </button>
                            </div>
                        </div>

                        {/* Student Grid for Attendance */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                            {activeClass.siswa.map(s => {
                                const currentStatus = absenStatuses[s.id] || '';
                                return (
                                    <div key={s.id} className="glass-item rounded-2xl p-4 flex flex-col items-center justify-between border border-white/10 text-center relative shadow-sm">
                                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-500/20 mb-2 flex items-center justify-center text-xl text-gray-500">
                                            {s.foto ? <img src={s.foto} className="w-full h-full object-cover" /> : <i className="fas fa-user" />}
                                        </div>
                                        <div className="font-bold text-sm truncate max-w-full mb-3">{s.name}</div>
                                        
                                        {/* Status Selectors */}
                                        <div className="grid grid-cols-4 gap-1 w-full mt-auto">
                                            <button 
                                                onClick={() => handleAbsenChange(s.id, 'hadir')} 
                                                className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${currentStatus === 'hadir' ? 'bg-green-500 text-white border-green-500' : 'bg-white/5 border-white/10 text-green-500 hover:bg-green-500/10'}`}
                                            >
                                                H
                                            </button>
                                            <button 
                                                onClick={() => handleAbsenChange(s.id, 'sakit')} 
                                                className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${currentStatus === 'sakit' ? 'bg-yellow-500 text-white border-yellow-500' : 'bg-white/5 border-white/10 text-yellow-500 hover:bg-yellow-500/10'}`}
                                            >
                                                S
                                            </button>
                                            <button 
                                                onClick={() => handleAbsenChange(s.id, 'izin')} 
                                                className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${currentStatus === 'izin' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white/5 border-white/10 text-orange-500 hover:bg-orange-500/10'}`}
                                            >
                                                I
                                            </button>
                                            <button 
                                                onClick={() => handleAbsenChange(s.id, 'alpa')} 
                                                className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${currentStatus === 'alpa' ? 'bg-red-500 text-white border-red-500' : 'bg-white/5 border-white/10 text-red-500 hover:bg-red-500/10'}`}
                                            >
                                                A
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        
                        <div className="flex justify-end pt-4">
                            <button 
                                onClick={handleSaveAttendance} 
                                className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-md transition flex items-center gap-2"
                            >
                                <i className="fas fa-save"></i> Simpan Presensi Harian
                            </button>
                        </div>
                    </div>
                );

            case 'profileGuru':
                return (
                    <form onSubmit={handleProfileSubmit} className="glass-item rounded-3xl p-6 space-y-6 shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Tahun Pelajaran</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.tahunPelajaran} 
                                    onChange={(e) => profileForm.setData('tahunPelajaran', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input font-bold" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Semester Aktif</label>
                                <select 
                                    value={profileForm.data.semesterAktif} 
                                    onChange={(e) => profileForm.setData('semesterAktif', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input font-bold"
                                >
                                    <option value="Ganjil">Semester Ganjil</option>
                                    <option value="Genap">Semester Genap</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Nama Guru</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.namaGuru} 
                                    onChange={(e) => profileForm.setData('namaGuru', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">NIP</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.nip} 
                                    onChange={(e) => profileForm.setData('nip', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Nama Sekolah</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.namaSekolah} 
                                    onChange={(e) => profileForm.setData('namaSekolah', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Jabatan</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.jabatan} 
                                    onChange={(e) => profileForm.setData('jabatan', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Email</label>
                                <input 
                                    type="email" 
                                    value={profileForm.data.email} 
                                    onChange={(e) => profileForm.setData('email', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">No HP</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.hp} 
                                    onChange={(e) => profileForm.setData('hp', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs font-semibold mb-1 opacity-80">Motto</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.motto} 
                                    onChange={(e) => profileForm.setData('motto', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs font-semibold mb-1 opacity-80">Alamat</label>
                                <textarea 
                                    value={profileForm.data.alamat} 
                                    onChange={(e) => profileForm.setData('alamat', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    rows="2"
                                />
                            </div>
                            <div className="md:col-span-2 border-t border-gray-500/20 pt-4">
                                <h3 className="font-bold text-sm mb-4 text-blue-500 uppercase"><i className="fas fa-bullseye"></i> Visi & Misi Sekolah</h3>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Visi Sekolah</label>
                                <textarea 
                                    value={profileForm.data.visiSekolah} 
                                    onChange={(e) => profileForm.setData('visiSekolah', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    rows="3"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Misi Sekolah</label>
                                <textarea 
                                    value={profileForm.data.misiSekolah} 
                                    onChange={(e) => profileForm.setData('misiSekolah', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    rows="3"
                                />
                            </div>
                            <div className="md:col-span-2 border-t border-gray-500/20 pt-4">
                                <h3 className="font-bold text-sm mb-4 text-blue-500 uppercase"><i className="fas fa-user-tie"></i> Data Kepala Sekolah (Tanda Tangan Dokumen)</h3>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Nama Kepala Sekolah</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.namaKepsek} 
                                    onChange={(e) => profileForm.setData('namaKepsek', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    placeholder="Nama Kepala Sekolah"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">NIP Kepala Sekolah</label>
                                <input 
                                    type="text" 
                                    value={profileForm.data.nipKepsek} 
                                    onChange={(e) => profileForm.setData('nipKepsek', e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    placeholder="NIP Kepala Sekolah"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs font-semibold mb-1 opacity-80">Foto Profil (Ubah)</label>
                                <input 
                                    type="file" 
                                    onChange={(e) => profileForm.setData('foto', e.target.files[0])} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    accept="image/*"
                                />
                                {initialProfile.foto && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <img src={initialProfile.foto} className="h-10 w-10 object-cover rounded-full border border-white/20" alt="Foto Profil saat ini" />
                                        <span className="text-[10px] opacity-75">Foto saat ini</span>
                                    </div>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Logo Kiri / Pemda (Kop Surat)</label>
                                <input 
                                    type="file" 
                                    onChange={(e) => profileForm.setData('logo_kiri', e.target.files[0])} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    accept="image/*"
                                />
                                {initialProfile.logoKiri && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <img src={initialProfile.logoKiri} className="h-10 w-10 object-contain rounded border border-white/20" alt="Logo Kiri saat ini" />
                                        <span className="text-[10px] opacity-75">Logo saat ini</span>
                                    </div>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Logo Kanan / Tut Wuri (Kop Surat)</label>
                                <input 
                                    type="file" 
                                    onChange={(e) => profileForm.setData('logo_kanan', e.target.files[0])} 
                                    className="w-full p-3 rounded-xl glass-input" 
                                    accept="image/*"
                                />
                                {initialProfile.logoKanan && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <img src={initialProfile.logoKanan} className="h-10 w-10 object-contain rounded border border-white/20" alt="Logo Kanan saat ini" />
                                        <span className="text-[10px] opacity-75">Logo saat ini</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-500/20">
                            <button 
                                type="submit" 
                                disabled={profileForm.processing}
                                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md flex items-center gap-2 transition"
                            >
                                <i className="fas fa-save"></i>Simpan Perubahan Profil
                            </button>
                        </div>
                    </form>
                );

            case 'mataPelajaran':
                return (
                    <div className="space-y-6">
                        <div className="rounded-3xl p-5 glass-item shadow-sm">
                            <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><i className="fas fa-plus text-blue-500"></i>Tambah Mata Pelajaran Baru</h3>
                            <form onSubmit={handleAddMapel} className="flex flex-col sm:flex-row gap-3 items-end">
                                <div className="flex-1 w-full">
                                    <label className="block text-xs font-semibold mb-1 opacity-80">Nama Mata Pelajaran</label>
                                    <input 
                                        type="text" 
                                        value={mapelForm.data.name} 
                                        onChange={(e) => mapelForm.setData('name', e.target.value)} 
                                        className="w-full p-3 rounded-xl glass-input font-bold" 
                                        placeholder="Cth: Pendidikan Agama Islam, IPA, dll"
                                    />
                                </div>
                                <button type="submit" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition flex items-center gap-2 w-full sm:w-auto justify-center">
                                    <i className="fas fa-plus-circle"></i> Tambah Mapel
                                </button>
                            </form>
                        </div>

                        {/* Mapel List */}
                        <div className="glass-item rounded-3xl p-6 shadow-sm">
                            <h3 className="font-orbitron font-bold text-lg mb-4 flex items-center gap-2"><i className="fas fa-book text-blue-500"></i>Mata Pelajaran Aktif</h3>
                            {activeClass.mapel.length === 0 ? (
                                <p className="opacity-50 text-center py-6 font-bold text-sm">Belum ada mata pelajaran yang ditambahkan.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {activeClass.mapel.map(m => (
                                        <div key={m.id} className="p-4 bg-black/5 dark:bg-white/5 rounded-2xl border border-white/10 flex justify-between items-center shadow-sm">
                                            <span className="font-bold">{m.name}</span>
                                            <button 
                                                onClick={() => handleDeleteMapel(m.id, m.name)} 
                                                className="w-8 h-8 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-600 hover:text-white transition"
                                                title="Hapus Mapel"
                                            >
                                                <i className="fas fa-trash text-sm"></i>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                );

            case 'dataSiswa':
                return (
                    <div className="space-y-6">
                        {/* Student Actions Bar */}
                        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between glass-item p-4 rounded-3xl shadow-sm">
                            <div className="flex gap-2 w-full sm:w-auto">
                                <button 
                                    onClick={() => {
                                        studentForm.reset();
                                        toggleModal('studentEdit', true);
                                    }} 
                                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2"
                                >
                                    <i className="fas fa-plus"></i>Tambah Siswa
                                </button>
                                <button 
                                    onClick={() => toggleModal('importCsv', true)} 
                                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2"
                                >
                                    <i className="fas fa-file-excel text-sm"></i>Import Excel / CSV
                                </button>
                                <button 
                                    onClick={() => toggleModal('cetakDataSiswa', true)} 
                                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2"
                                >
                                    <i className="fas fa-print"></i>Cetak
                                </button>
                            </div>
                            
                            {selectedStudents.length > 0 && (
                                <button 
                                    onClick={handleMultipleStudentsDelete} 
                                    className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 w-full sm:w-auto justify-center"
                                >
                                    <i className="fas fa-trash-alt"></i>Hapus Masal ({selectedStudents.length})
                                </button>
                            )}
                        </div>

                        {/* Student Grid Table */}
                        <div className="glass-item rounded-3xl overflow-hidden shadow-sm">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-gray-500/20 bg-black/10 dark:bg-white/5">
                                        <th className="p-4 text-center" style={{ width: '40px' }}>
                                            <input 
                                                type="checkbox" 
                                                className="w-4 h-4 rounded text-blue-600" 
                                                checked={selectedStudents.length === activeClass.siswa.length && activeClass.siswa.length > 0}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedStudents(activeClass.siswa.map(s => s.id));
                                                    } else {
                                                        setSelectedStudents([]);
                                                    }
                                                }}
                                            />
                                        </th>
                                        <th className="p-4">Nama Siswa</th>
                                        <th className="p-4 text-center">JK</th>
                                        <th className="p-4">NISN</th>
                                        <th className="p-4">Tempat, Tgl Lahir</th>
                                        <th className="p-4 text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeClass.siswa.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="p-6 text-center opacity-50 font-bold">Belum ada data siswa.</td>
                                        </tr>
                                    ) : (
                                        activeClass.siswa.map((s, idx) => (
                                            <tr key={s.id} className="border-b border-gray-500/10 hover:bg-white/5 transition">
                                                <td className="p-4 text-center">
                                                    <input 
                                                        type="checkbox" 
                                                        className="w-4 h-4 rounded text-blue-600" 
                                                        checked={selectedStudents.includes(s.id)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setSelectedStudents(prev => [...prev, s.id]);
                                                            } else {
                                                                setSelectedStudents(prev => prev.filter(id => id !== s.id));
                                                            }
                                                        }}
                                                    />
                                                </td>
                                                <td className="p-4 flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-500/20 flex-shrink-0 flex items-center justify-center text-gray-500 text-sm">
                                                        {s.foto ? <img src={s.foto} className="w-full h-full object-cover" /> : <i className="fas fa-user" />}
                                                    </div>
                                                    <span className="font-bold">{s.name}</span>
                                                </td>
                                                <td className="p-4 text-center font-bold text-xs">{s.jk}</td>
                                                <td className="p-4 font-mono text-xs">{s.nisn || '-'}</td>
                                                <td className="p-4 text-xs">{s.tempatLahir ? `${s.tempatLahir}, ${s.tanggalLahir}` : '-'}</td>
                                                <td className="p-4 text-center">
                                                    <div className="flex gap-1 justify-center">
                                                        <button 
                                                            onClick={() => {
                                                                studentForm.setData({
                                                                    id: s.id,
                                                                    class_id: currentClassId,
                                                                    name: s.nama,
                                                                    nisn: s.nisn || '',
                                                                    jk: s.jk,
                                                                    agama: s.agama || 'Islam',
                                                                    tempat_lahir: s.tempatLahir || '',
                                                                    tanggal_lahir: s.tanggalLahir || '',
                                                                    alamat: s.alamat || '',
                                                                    nama_ayah: s.namaAyah || '',
                                                                    nama_ibu: s.namaIbu || '',
                                                                    hp_ortu: s.hpOrtu || '',
                                                                    foto: null,
                                                                });
                                                                toggleModal('studentEdit', true);
                                                            }}
                                                            className="text-blue-500 hover:scale-110 p-2"
                                                        >
                                                            <i className="fas fa-pen"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => handleStudentDelete(s.id, s.nama)}
                                                            className="text-red-500 hover:scale-110 p-2"
                                                        >
                                                            <i className="fas fa-trash"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'nilaiSiswa':
                return (
                    <div className="space-y-6">
                        {/* Mapel & Grading Column Selectors */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end glass-item p-5 rounded-3xl shadow-sm">
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Mata Pelajaran Aktif</label>
                                <select 
                                    value={selectedMapelId || ''} 
                                    onChange={(e) => setSelectedMapelId(parseInt(e.target.value))} 
                                    className="w-full p-3 rounded-xl glass-input font-bold"
                                >
                                    <option value="" disabled>-- Pilih Mapel --</option>
                                    {activeClass.mapel.map(m => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>
                            
                            {selectedMapelId && (
                                <form onSubmit={handleAddGradingColumn} className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={gradingColumnForm.data.name} 
                                        onChange={(e) => gradingColumnForm.setData('name', e.target.value)} 
                                        className="flex-1 p-3 rounded-xl glass-input text-sm" 
                                        placeholder="Nama Kolom Nilai Baru (Cth: UH 1)"
                                    />
                                    <button type="submit" className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs whitespace-nowrap shadow-sm transition">
                                        + Tambah Kolom
                                    </button>
                                </form>
                            )}
                        </div>

                        {selectedMapelId && activeMapel && (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <h3 className="font-orbitron font-bold text-lg flex items-center gap-2"><i className="fas fa-star text-blue-500"></i>Lembar Nilai: {activeMapel.name}</h3>
                                    <button 
                                        onClick={handlePrintGrades} 
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition"
                                    >
                                        <i className="fas fa-print"></i> Cetak Nilai
                                    </button>
                                </div>

                                {/* Grade input grid */}
                                <div className="glass-item rounded-3xl overflow-x-auto shadow-sm">
                                    <table className="w-full text-left min-w-[600px]">
                                        <thead>
                                            <tr className="border-b border-gray-500/20 bg-black/10 dark:bg-white/5 text-xs uppercase font-black">
                                                <th className="p-4 text-center" style={{ width: '50px' }}>NO</th>
                                                <th className="p-4" style={{ width: '250px' }}>NAMA SISWA</th>
                                                {(activeClass.nilaiPerMapel?.[selectedMapelId]?.kolomNilai || activeClass.nilaiPerMapel?.[String(selectedMapelId)]?.kolomNilai || []).map(col => (
                                                    <th key={col.id} className="p-4 text-center group relative">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <span>{col.nama}</span>
                                                            <button 
                                                                onClick={() => handleDeleteGradingColumn(col.id, col.nama)} 
                                                                className="text-red-500 hover:scale-115 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                title="Hapus Kolom"
                                                            >
                                                                <i className="fas fa-times-circle"></i>
                                                            </button>
                                                        </div>
                                                    </th>
                                                ))}
                                                <th className="p-4 text-center" style={{ width: '100px' }}>RATA-RATA</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {activeClass.siswa.map((s, idx) => {
                                                const studentGrades = gradesBuffer[s.id] || {};
                                                const cols = activeClass.nilaiPerMapel?.[selectedMapelId]?.kolomNilai || activeClass.nilaiPerMapel?.[String(selectedMapelId)]?.kolomNilai || [];
                                                
                                                let total = 0;
                                                let count = 0;
                                                cols.forEach(col => {
                                                    const val = studentGrades[col.id];
                                                    if (val !== undefined && val !== null && val !== '') {
                                                        total += parseFloat(val);
                                                        count++;
                                                    }
                                                });
                                                
                                                const avg = count > 0 ? (total / count).toFixed(1) : '-';

                                                return (
                                                    <tr key={s.id} className="border-b border-gray-500/10 hover:bg-white/5 transition text-sm">
                                                        <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                        <td className="p-4 font-bold">{s.name}</td>
                                                        {cols.map(col => (
                                                            <td key={col.id} className="p-4 text-center">
                                                                <input 
                                                                    type="number" 
                                                                    min="0" 
                                                                    max="100" 
                                                                    value={studentGrades[col.id] || ''} 
                                                                    onChange={(e) => handleGradeChange(s.id, col.id, e.target.value)} 
                                                                    className="w-16 p-2 rounded-lg text-center font-bold glass-input border-none"
                                                                />
                                                            </td>
                                                        ))}
                                                        <td className="p-4 text-center font-black text-blue-600 dark:text-blue-400 bg-black/5 dark:bg-white/5">{avg}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex justify-end pt-4">
                                    <button 
                                        onClick={handleSaveGrades} 
                                        className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-md transition flex items-center gap-2"
                                    >
                                        <i className="fas fa-save"></i> Simpan Seluruh Nilai
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                );

            case 'absenSiswa':
                // Monthly attendance summary view
                return (
                    <div className="glass-item rounded-3xl p-6 shadow-sm space-y-4">
                        <h3 className="font-orbitron font-bold text-lg flex items-center gap-2"><i className="fas fa-clipboard-list text-blue-500"></i>Rekapitulasi Absensi Bulanan</h3>
                        <p className="text-sm opacity-80 leading-relaxed mb-4">
                            Berikut adalah rekapitulasi jumlah kehadiran (Hadir, Sakit, Izin, Alpa) seluruh siswa kelas aktif berdasarkan data presensi harian yang tersimpan.
                        </p>
                        
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[500px]">
                                <thead>
                                    <tr className="border-b border-gray-500/20 bg-black/10 dark:bg-white/5 text-xs uppercase font-black">
                                        <th className="p-4 text-center" style={{ width: '50px' }}>NO</th>
                                        <th className="p-4">NAMA SISWA</th>
                                        <th className="p-4 text-center">HADIR</th>
                                        <th className="p-4 text-center">SAKIT</th>
                                        <th className="p-4 text-center">IZIN</th>
                                        <th className="p-4 text-center">ALPA</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeClass.siswa.map((s, idx) => {
                                        const records = activeClass.absenSiswa.filter(a => a.siswaId === s.id);
                                        const h = records.filter(r => r.status === 'hadir').length;
                                        const sakit = records.filter(r => r.status === 'sakit').length;
                                        const iz = records.filter(r => r.status === 'izin').length;
                                        const a = records.filter(r => r.status === 'alpa').length;

                                        return (
                                            <tr key={s.id} className="border-b border-gray-500/10 hover:bg-white/5 transition text-sm">
                                                <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                <td className="p-4 font-bold">{s.name}</td>
                                                <td className="p-4 text-center font-bold text-green-500">{h}</td>
                                                <td className="p-4 text-center font-bold text-yellow-500">{sakit}</td>
                                                <td className="p-4 text-center font-bold text-orange-500">{iz}</td>
                                                <td className="p-4 text-center font-bold text-red-500">{a}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'cetakHasil':
                return (
                    <div className="glass-item rounded-3xl p-6 shadow-sm space-y-6">
                        <h3 className="font-orbitron font-bold text-lg flex items-center gap-2"><i className="fas fa-print text-blue-500"></i>Pusat Cetak Dokumen Administrasi</h3>
                        <p className="text-sm opacity-80 leading-relaxed mb-4">
                            Unduh, cetak, atau simpan dokumen laporan presensi harian, rekap nilai siswa, laporan pelanggaran, inventaris kelas, dan kartu kendali peminjaman buku dalam bentuk cetak fisik atau PDF.
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            <div className="p-5 bg-black/5 dark:bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-between shadow-sm">
                                <div>
                                    <h4 className="font-bold text-base mb-2 flex items-center gap-2"><i className="fas fa-calendar-check text-green-500"></i> Rekap Absensi Harian</h4>
                                    <p className="text-xs opacity-75 leading-relaxed">Cetak lembar rekapitulasi kehadiran harian siswa berdasarkan tanggal tertentu.</p>
                                </div>
                                <button onClick={() => toggleModal('cetakAbsenHarian', true)} className="mt-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs shadow-sm transition hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5">
                                    <i className="fas fa-print"></i> Setup & Cetak Absen
                                </button>
                            </div>
                            
                            <div className="p-5 bg-black/5 dark:bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-between shadow-sm">
                                <div>
                                    <h4 className="font-bold text-base mb-2 flex items-center gap-2"><i className="fas fa-user-graduate text-indigo-500"></i> Data Induk Siswa</h4>
                                    <p className="text-xs opacity-75 leading-relaxed">Cetak data biodata lengkap seluruh siswa yang terdaftar di kelas aktif.</p>
                                </div>
                                <button onClick={() => toggleModal('cetakDataSiswa', true)} className="mt-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5">
                                    <i className="fas fa-print"></i> Setup & Cetak Siswa
                                </button>
                            </div>
                            
                            <div className="p-5 bg-black/5 dark:bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-between shadow-sm">
                                <div>
                                    <h4 className="font-bold text-base mb-2 flex items-center gap-2"><i className="fas fa-exclamation-triangle text-orange-500"></i> Laporan Pelanggaran Kedisiplinan</h4>
                                    <p className="text-xs opacity-75 leading-relaxed">Cetak rekaman pelanggaran kedisiplinan dan hukuman pembinaan yang pernah dicatat.</p>
                                </div>
                                <button onClick={() => toggleModal('cetakPelanggaran', true)} className="mt-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-sm transition hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5">
                                    <i className="fas fa-print"></i> Setup & Cetak Pelanggaran
                                </button>
                            </div>
                            
                            <div className="p-5 bg-black/5 dark:bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-between shadow-sm">
                                <div>
                                    <h4 className="font-bold text-base mb-2 flex items-center gap-2"><i className="fas fa-box-open text-purple-500"></i> Daftar Inventaris Barang</h4>
                                    <p className="text-xs opacity-75 leading-relaxed">Cetak daftar status barang inventaris ruang kelas aktif.</p>
                                </div>
                                <button onClick={() => toggleModal('cetakInventaris', true)} className="mt-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm transition hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5">
                                    <i className="fas fa-print"></i> Setup & Cetak Inventaris
                                </button>
                            </div>
                        </div>
                    </div>
                );

            case 'rppModul':
                return (
                    <div className="glass-item rounded-3xl p-6 shadow-sm space-y-4">
                        <h3 className="font-orbitron font-bold text-lg flex items-center gap-2"><i className="fas fa-folder-open text-blue-500"></i>File Rencana Pelaksanaan Pembelajaran (RPP) / Modul Ajar</h3>
                        <p className="text-sm opacity-80 leading-relaxed mb-4">
                            Simpan tautan atau folder RPP / Modul Ajar kurikulum merdeka Anda untuk mempermudah akses langsung mengajar.
                        </p>
                        <div className="p-5 text-center opacity-50 font-bold text-sm glass-input rounded-2xl border border-dashed border-gray-500/30 w-full">
                            Belum ada file RPP / Modul Ajar yang diunggah atau ditautkan.
                        </div>
                    </div>
                );

            case 'jurnalGuru':
                return (
                    <div className="space-y-6">
                        {/* Subtabs Navigation for Jurnal, Jadwal Pelajaran, Jadwal Piket */}
                        <div className="grid grid-cols-3 gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                            <button 
                                onClick={() => setJurnalSubTab('jurnal')} 
                                className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${jurnalSubTab === 'jurnal' ? 'bg-blue-600 text-white shadow' : 'glass-btn text-blue-600 dark:text-blue-400 hover:bg-blue-600/10'}`}
                            >
                                <i className="fas fa-book-open"></i>
                                <span className="hidden sm:inline">Jurnal Mengajar</span>
                                <span className="sm:hidden">Jurnal</span>
                            </button>
                            <button 
                                onClick={() => setJurnalSubTab('jadwal')} 
                                className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${jurnalSubTab === 'jadwal' ? 'bg-indigo-600 text-white shadow' : 'glass-btn text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/10'}`}
                            >
                                <i className="fas fa-calendar-alt"></i>
                                <span className="hidden sm:inline">Jadwal Pelajaran</span>
                                <span className="sm:hidden">Jadwal</span>
                            </button>
                            <button 
                                onClick={() => setJurnalSubTab('piket')} 
                                className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${jurnalSubTab === 'piket' ? 'bg-teal-600 text-white shadow' : 'glass-btn text-teal-600 dark:text-teal-400 hover:bg-teal-600/10'}`}
                            >
                                <i className="fas fa-broom"></i>
                                <span className="hidden sm:inline">Jadwal Piket</span>
                                <span className="sm:hidden">Piket</span>
                            </button>
                        </div>

                        {/* SUBTAB 1: JURNAL MENGAJAR */}
                        {jurnalSubTab === 'jurnal' && (
                            <div className="space-y-6 animate-fadeIn">
                                {/* Form Jurnal */}
                                <form id="formJurnal" onSubmit={handleJournalSubmit} className="rounded-3xl p-5 glass-item shadow-sm space-y-4 border border-blue-500/30">
                                    <h3 className="font-bold text-base md:text-lg flex items-center gap-2 text-slate-800 dark:text-slate-100">
                                        <i className="fas fa-calendar-alt text-blue-500"></i>
                                        {journalForm.data.id ? 'Edit Catatan Jurnal Mengajar' : 'Catat Jurnal Mengajar Harian'}
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold mb-1 opacity-80">Tanggal Mengajar</label>
                                            <input 
                                                type="date" 
                                                value={journalForm.data.tanggal} 
                                                onChange={(e) => journalForm.setData('tanggal', e.target.value)} 
                                                className="w-full p-3 rounded-xl glass-input font-bold" 
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1 opacity-80">Mata Pelajaran</label>
                                            <select 
                                                value={journalForm.data.mapel} 
                                                onChange={(e) => journalForm.setData('mapel', e.target.value)} 
                                                className="w-full p-3 rounded-xl glass-input font-bold"
                                                required
                                            >
                                                <option value="">Pilih Mata Pelajaran</option>
                                                {activeClass.mapel.map(m => (
                                                    <option key={m.id} value={m.name}>{m.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-bold mb-1 opacity-80">Uraian / Ringkasan Materi Pembelajaran</label>
                                            <textarea 
                                                value={journalForm.data.materi} 
                                                onChange={(e) => journalForm.setData('materi', e.target.value)} 
                                                className="w-full p-3 rounded-xl glass-input font-medium" 
                                                rows="3"
                                                placeholder="Tulis ringkasan materi ajar hari ini..."
                                                required
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-bold mb-1 opacity-80 flex items-center justify-between">
                                                <span><i className="fas fa-link text-blue-500 mr-1"></i> Link Rencana Pembelajaran (RPP / Modul Ajar)</span>
                                                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold">(Opsional - Google Drive / Canva / Cloud)</span>
                                            </label>
                                            <input 
                                                type="url" 
                                                value={journalForm.data.link_rpp || ''} 
                                                onChange={(e) => journalForm.setData('link_rpp', e.target.value)} 
                                                className="w-full p-3 rounded-xl glass-input text-xs font-semibold" 
                                                placeholder="https://drive.google.com/file/d/... (Tempelkan tautan RPP/Modul Ajar di sini)"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        {journalForm.data.id && (
                                            <button 
                                                type="button" 
                                                onClick={() => journalForm.reset()} 
                                                className="px-5 py-3 rounded-xl font-bold bg-white/10 hover:bg-white/20 text-xs transition"
                                            >
                                                Batal
                                            </button>
                                        )}
                                        <button type="submit" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer">
                                            <i className="fas fa-paper-plane"></i> {journalForm.data.id ? 'Perbarui Jurnal' : 'Posting Jurnal'}
                                        </button>
                                    </div>
                                </form>

                                {/* Riwayat Jurnal */}
                                <div className="glass-item rounded-3xl p-5 md:p-6 shadow-sm">
                                    <h3 className="font-orbitron font-bold text-base md:text-lg mb-4 flex items-center gap-2"><i className="fas fa-history text-blue-500"></i>Riwayat Posting Jurnal</h3>
                                    {activeClass.jurnal.length === 0 ? (
                                        <p className="opacity-50 text-center py-6 font-bold text-sm">Belum ada jurnal terposting.</p>
                                    ) : (
                                        <div className="space-y-4">
                                            {activeClass.jurnal.map(j => (
                                                <div key={j.id} className="p-4 bg-black/5 dark:bg-white/5 border border-white/10 rounded-2xl flex flex-col md:flex-row gap-4 items-start md:items-center justify-between shadow-sm">
                                                    <div className="flex-1 space-y-2">
                                                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider opacity-85">
                                                            <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-lg shadow-sm">
                                                                <i className="fas fa-calendar mr-1"></i> {j.tanggal}
                                                            </span>
                                                            {j.mapel && (
                                                                <span className="bg-black/10 dark:bg-white/10 border border-white/10 px-2 py-0.5 rounded-lg">
                                                                    <i className="fas fa-book mr-1"></i> {j.mapel}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-sm font-semibold opacity-95">{j.materi}</p>
                                                        {j.link_rpp && (
                                                            <div>
                                                                <a 
                                                                    href={j.link_rpp} 
                                                                    target="_blank" 
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/15 text-blue-700 dark:text-blue-400 hover:bg-blue-600 hover:text-white border border-blue-500/30 rounded-xl text-xs font-bold transition shadow-sm"
                                                                    title="Buka Tautan RPP / Modul Ajar"
                                                                >
                                                                    <i className="fas fa-external-link-alt"></i> Buka Link RPP / Modul Ajar
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex gap-2 justify-end w-full md:w-auto mt-2 md:mt-0 shrink-0">
                                                        <button 
                                                            type="button"
                                                            onClick={() => handleEditJournal(j)}
                                                            className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-600 hover:text-white transition cursor-pointer"
                                                            title="Edit Catatan Jurnal Ini"
                                                        >
                                                            <i className="fas fa-pen text-xs"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteJournal(j.id)}
                                                            className="w-8 h-8 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-600 hover:text-white transition cursor-pointer"
                                                        >
                                                            <i className="fas fa-trash text-xs"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* SUBTAB 2: JADWAL PELAJARAN MINGGUAN */}
                        {jurnalSubTab === 'jadwal' && (
                            <div className="space-y-6 animate-fadeIn">
                                {/* CARD IMPORT CSV DARI KURIKULUM & MANUAL FORM */}
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                    {/* FORM MANUAL */}
                                    <form onSubmit={handleScheduleSubmit} className="lg:col-span-2 rounded-3xl p-5 glass-item shadow-sm space-y-4 border border-indigo-500/30">
                                        <h3 className="font-bold text-base flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                            <i className="fas fa-plus-circle"></i> Input Jadwal Pelajaran Manual
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
                                            <div>
                                                <label className="block mb-1 opacity-80">Hari</label>
                                                <select 
                                                    value={scheduleForm.data.hari} 
                                                    onChange={(e) => scheduleForm.setData('hari', e.target.value)} 
                                                    className="w-full p-2.5 rounded-xl glass-input font-bold"
                                                    required
                                                >
                                                    {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(h => (
                                                        <option key={h} value={h}>{h}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block mb-1 opacity-80">Mata Pelajaran</label>
                                                <select 
                                                    value={scheduleForm.data.mapel} 
                                                    onChange={(e) => scheduleForm.setData('mapel', e.target.value)} 
                                                    className="w-full p-2.5 rounded-xl glass-input font-bold"
                                                    required
                                                >
                                                    <option value="">Pilih Mapel</option>
                                                    {activeClass.mapel.map(m => (
                                                        <option key={m.id} value={m.name}>{m.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block mb-1 opacity-80">Jam Mulai</label>
                                                <input 
                                                    type="time" 
                                                    value={scheduleForm.data.jamMulai} 
                                                    onChange={(e) => scheduleForm.setData('jamMulai', e.target.value)} 
                                                    className="w-full p-2.5 rounded-xl glass-input font-bold" 
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="block mb-1 opacity-80">Jam Selesai</label>
                                                <input 
                                                    type="time" 
                                                    value={scheduleForm.data.jamSelesai} 
                                                    onChange={(e) => scheduleForm.setData('jamSelesai', e.target.value)} 
                                                    className="w-full p-2.5 rounded-xl glass-input font-bold" 
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-end">
                                            <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer">
                                                <i className="fas fa-plus"></i> Tambah ke Jadwal
                                            </button>
                                        </div>
                                    </form>

                                    {/* FORM IMPORT CSV DARI KURIKULUM */}
                                    <form onSubmit={handleScheduleCsvImport} className="rounded-3xl p-5 glass-item shadow-sm space-y-3 border border-blue-500/30 flex flex-col justify-between">
                                        <div>
                                            <h3 className="font-bold text-base flex items-center gap-2 text-blue-600 dark:text-blue-400">
                                                <i className="fas fa-file-csv text-blue-500"></i> Import CSV dari Kurikulum
                                            </h3>
                                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-1">
                                                Sudah punya jadwal dari Kurikulum? Upload file CSV untuk memasukkan jadwal sekaligus.
                                            </p>
                                        </div>

                                        <div className="space-y-2">
                                            <button 
                                                type="button" 
                                                onClick={downloadJadwalCsvTemplate}
                                                className="w-full py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold rounded-xl text-xs border border-blue-500/30 transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <i className="fas fa-file-download"></i> Unduh Format Template CSV
                                            </button>

                                            <div>
                                                <label className="block mb-1 text-[11px] font-bold opacity-80">Pilih File CSV (.csv)</label>
                                                <input 
                                                    type="file" 
                                                    accept=".csv,.txt"
                                                    onChange={(e) => scheduleCsvForm.setData('csv_file', e.target.files[0])}
                                                    className="w-full p-2 rounded-xl glass-input text-xs"
                                                    required
                                                />
                                            </div>

                                            <button 
                                                type="submit" 
                                                disabled={scheduleCsvForm.processing}
                                                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <i className="fas fa-cloud-upload-alt"></i> Upload & Import CSV
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                {/* Matriks Jadwal Mingguan */}
                                <div className="space-y-4">
                                    <h3 className="font-orbitron font-bold text-base md:text-lg flex items-center gap-2">
                                        <i className="fas fa-calendar-week text-indigo-500"></i> Jadwal Pelajaran Kelas {activeClass ? (activeClass.name || activeClass.nama) : ''}
                                    </h3>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(hari => {
                                            const daySchedules = (activeClass.jadwalPelajaran || activeClass.jadwal || []).filter(j => j.hari === hari);
                                            return (
                                                <div key={hari} className="glass-item rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 space-y-3">
                                                    <div className="font-extrabold text-sm uppercase tracking-wider text-indigo-600 dark:text-indigo-400 pb-2 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                                                        <span>{hari}</span>
                                                        <span className="text-[10px] bg-indigo-500/10 px-2 py-0.5 rounded-full font-bold">{daySchedules.length} Mapel</span>
                                                    </div>

                                                    {daySchedules.length === 0 ? (
                                                        <p className="text-xs opacity-50 italic py-4 text-center">Belum ada jadwal.</p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {daySchedules.map(sc => (
                                                                <div key={sc.id} className="p-2.5 bg-black/5 dark:bg-white/5 rounded-2xl flex items-center justify-between gap-2 text-xs">
                                                                    <div>
                                                                        <div className="font-bold text-slate-800 dark:text-slate-200">{sc.mapel}</div>
                                                                        <div className="text-[10px] opacity-75 text-indigo-500 font-bold">
                                                                            <i className="far fa-clock mr-1"></i>{sc.jamMulai} - {sc.jamSelesai}
                                                                        </div>
                                                                    </div>
                                                                    <button 
                                                                        onClick={() => handleDeleteSchedule(sc.id)} 
                                                                        className="w-7 h-7 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-600 hover:text-white transition cursor-pointer"
                                                                        title="Hapus"
                                                                    >
                                                                        <i className="fas fa-trash text-[10px]"></i>
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* SUBTAB 3: JADWAL PIKET KELAS */}
                        {jurnalSubTab === 'piket' && (
                            <div className="space-y-6 animate-fadeIn">
                                <div className="glass-item rounded-3xl p-5 md:p-6 space-y-4">
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-white/10">
                                        <div>
                                            <h3 className="font-orbitron font-bold text-base md:text-lg flex items-center gap-2 text-teal-600 dark:text-teal-400">
                                                <i className="fas fa-broom"></i> Kelola Jadwal Piket Kebersihan Kelas
                                            </h3>
                                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                                Centang nama siswa pada hari piket yang diinginkan, atau gunakan tombol pembagian otomatis.
                                            </p>
                                        </div>

                                        <button 
                                            type="button" 
                                            onClick={handleAutoPiketGenerator}
                                            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                        >
                                            <i className="fas fa-magic"></i> Bagi Rata Piket Otomatis
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                         {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(hari => {
                                            const currentPiketIds = (activeClass.jadwalPiket && activeClass.jadwalPiket[hari]) ? activeClass.jadwalPiket[hari].map(String) : [];
                                            return (
                                                <div key={hari} className="p-4 bg-slate-100/70 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 rounded-2xl space-y-3">
                                                    <div className="font-extrabold text-sm text-teal-600 dark:text-teal-400 pb-2 border-b border-slate-200 dark:border-white/10 flex justify-between items-center">
                                                        <span>Hari {hari}</span>
                                                        <span className="text-[10px] bg-teal-500/15 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded-full font-bold">{currentPiketIds.length} Siswa</span>
                                                    </div>

                                                    <div className="max-h-48 overflow-y-auto pr-1 hide-scrollbar space-y-1">
                                                        {activeClass.siswa.map(s => {
                                                            const sIdStr = String(s.id);
                                                            const isChecked = currentPiketIds.includes(sIdStr);
                                                            const studentDisplayName = s.nama || s.name || `Siswa #${s.id}`;
                                                            return (
                                                                <label key={s.id} className={`flex items-center gap-2.5 p-2 rounded-xl text-xs cursor-pointer transition ${isChecked ? 'bg-teal-500/20 border border-teal-500/30 text-teal-900 dark:text-teal-200 font-bold' : 'hover:bg-black/5 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 opacity-90'}`}>
                                                                    <input 
                                                                        type="checkbox" 
                                                                        checked={isChecked}
                                                                        onChange={(e) => {
                                                                            let updated;
                                                                            if (e.target.checked) {
                                                                                updated = [...currentPiketIds, sIdStr];
                                                                            } else {
                                                                                updated = currentPiketIds.filter(id => String(id) !== sIdStr);
                                                                            }
                                                                            handlePiketSave(hari, updated);
                                                                        }}
                                                                        className="rounded border-teal-500 text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer"
                                                                    />
                                                                    <span className="truncate">{studentDisplayName}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                );

            case 'adminKelas':
                // Detailed subtabs of class administrations
                return (
                    <div className="space-y-6">
                        <div className="grid grid-cols-3 gap-2 border-b border-gray-500/20 pb-3">
                            <button 
                                onClick={() => setActiveSubTab('violations')} 
                                className={`py-2 rounded-xl text-xs font-bold transition-all ${activeSubTab === 'violations' ? 'bg-orange-600 text-white shadow' : 'glass-btn text-orange-500 hover:bg-orange-600/10'}`}
                            >
                                <i className="fas fa-exclamation-triangle mr-1.5"></i>Pelanggaran
                            </button>
                            <button 
                                onClick={() => setActiveSubTab('inventory')} 
                                className={`py-2 rounded-xl text-xs font-bold transition-all ${activeSubTab === 'inventory' ? 'bg-purple-600 text-white shadow' : 'glass-btn text-purple-500 hover:bg-purple-600/10'}`}
                            >
                                <i className="fas fa-box-open mr-1.5"></i>Inventaris
                            </button>
                            <button 
                                onClick={() => setActiveSubTab('loans')} 
                                className={`py-2 rounded-xl text-xs font-bold transition-all ${activeSubTab === 'loans' ? 'bg-pink-600 text-white shadow' : 'glass-btn text-pink-500 hover:bg-pink-600/10'}`}
                            >
                                <i className="fas fa-book-reader mr-1.5"></i>Peminjaman Buku
                            </button>
                        </div>
                        
                        {renderActiveSubTabContent()}
                    </div>
                );

            case 'manajemen':
                return (
                    <div className="space-y-6">
                        {/* BACKUP & RESTORASI SEMESTER */}
                        <div className="glass-item rounded-3xl p-6 shadow-sm space-y-4 border border-blue-500/30">
                            <h3 className="font-orbitron font-extrabold text-lg flex items-center gap-2 text-blue-600 dark:text-blue-400">
                                <i className="fas fa-boxes text-blue-500"></i> Backup & Tarik Data Semester
                            </h3>
                            <p className="text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                                Fitur ini digunakan untuk <strong>pengarsipan pergantian semester & pemulihan data kelas</strong>. Anda dapat mengunduh backup file JSON data kelas saat ini, serta menarik data siswa & mapel dari semester sebelumnya untuk digunakan di semester/kelas baru!
                            </p>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                {/* CARD 1: UNDUH BACKUP */}
                                <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20 space-y-3 flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <div className="font-extrabold text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2">
                                                <i className="fas fa-download"></i> 1. Unduh Backup Data Semester
                                            </div>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                                                {userRole === 'guru_kelas' ? 'Guru Kelas' : 'Guru Mapel'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                                            {userRole === 'guru_kelas' 
                                                ? <span>Sebagai <strong>Guru Kelas</strong>, Anda dapat mengunduh backup lengkap seluruh data administrasi kelas binaan Anda (<strong>{activeClass?.name}</strong>).</span>
                                                : <span>Sebagai <strong>Guru Mapel</strong>, Anda dapat mengunduh backup 1 kelas maupun seluruh kelas yang Anda ajar sekaligus.</span>
                                            }
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <form 
                                            action={route('classes.backup')} 
                                            method="POST"
                                            onSubmit={(e) => {
                                                const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                                                if (token) e.currentTarget.querySelector('input[name="_token"]').value = token;
                                            }}
                                        >
                                            <input type="hidden" name="_token" value={document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''} />
                                            <input type="hidden" name="class_id" value={currentClassId} />
                                            <button 
                                                type="submit" 
                                                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                                            >
                                                <i className="fas fa-file-download"></i> Unduh Backup Kelas Ini ({activeClass?.name})
                                            </button>
                                        </form>

                                        {userRole !== 'guru_kelas' && (
                                            <form 
                                                action={route('classes.backup_all')} 
                                                method="POST"
                                                onSubmit={(e) => {
                                                    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                                                    if (token) e.currentTarget.querySelector('input[name="_token"]').value = token;
                                                }}
                                            >
                                                <input type="hidden" name="_token" value={document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''} />
                                                <button 
                                                    type="submit" 
                                                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                                                >
                                                    <i className="fas fa-database"></i> Unduh Backup SELURUH KELAS (Global)
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </div>

                                {/* CARD 2: TARIK / IMPOR DATA SEMESTER SEBELUMNYA */}
                                <form onSubmit={handleBackupRestoreSubmit} className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 space-y-3">
                                    <div>
                                        <div className="font-extrabold text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2 mb-1">
                                            <i className="fas fa-upload"></i> 2. Tarik / Impor Data Semester
                                        </div>
                                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-2 leading-relaxed">
                                            Upload file backup JSON untuk me-restore atau menarik data ke kelas aktif saat ini (<strong>{activeClass?.name}</strong>).
                                        </p>
                                    </div>

                                    <div className="space-y-2 text-xs">
                                        <div>
                                            <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">Pilih File Backup (.json)</label>
                                            <input 
                                                type="file" 
                                                accept=".json,.txt"
                                                onChange={(e) => setRestoreFile(e.target.files[0])}
                                                className="w-full p-2 rounded-xl glass-input text-xs"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block mb-1 font-bold text-slate-700 dark:text-slate-300">Modus Impor / Tarik Data</label>
                                            <select 
                                                value={restoreMode} 
                                                onChange={(e) => setRestoreMode(e.target.value)} 
                                                className="w-full p-2 rounded-xl glass-input text-xs font-bold"
                                            >
                                                <option value="full_restore">Restorasi Seluruh Data (Siswa, Absen, Jurnal, Nilai, Jadwal, dll)</option>
                                                <option value="students_only">Tarik Daftar Siswa & Mapel Saja (Pergantian Semester Baru)</option>
                                            </select>
                                        </div>
                                    </div>

                                    <button 
                                        type="submit" 
                                        disabled={isRestoring}
                                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                                    >
                                        <i className="fas fa-cloud-upload-alt"></i> {isRestoring ? 'Memproses Data...' : 'Proses Tarik / Impor Data'}
                                    </button>
                                </form>
                            </div>
                        </div>

                        {/* RESET OPERASIONAL DATA */}
                        <div className="glass-item rounded-3xl p-6 shadow-sm space-y-4 border border-amber-500/20">
                            <h3 className="font-orbitron font-bold text-lg flex items-center gap-2 text-amber-600 dark:text-amber-400">
                                <i className="fas fa-exclamation-triangle"></i> Pembersihan & Reset Data Operasional
                            </h3>
                            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                                Mereset data operasional harian (absensi, jurnal, jadwal, inventaris, nilai) pada kelas aktif tanpa menghapus daftar siswa & mata pelajaran.
                            </p>
                            
                            <div className="border-t border-slate-200 dark:border-gray-500/20 pt-4 flex flex-col sm:flex-row gap-3">
                                <button 
                                    onClick={handleResetClassData} 
                                    className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                                >
                                    <i className="fas fa-undo"></i> Reset Semua Data Operasional Kelas
                                </button>
                            </div>
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    // Subtab state & content for class administrations
    const [activeSubTab, setActiveSubTab] = useState('violations');
    
    const renderActiveSubTabContent = () => {
        switch (activeSubTab) {
            case 'violations':
                return (
                    <div className="space-y-6">
                        <form onSubmit={handleViolationSubmit} className="p-5 bg-black/5 border border-white/10 rounded-3xl space-y-4">
                            <h4 className="font-bold text-sm text-orange-500 uppercase"><i className="fas fa-plus mr-1"></i> Catat Kasus Baru</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
                                <div>
                                    <label className="block mb-1 opacity-80">Siswa Terlibat</label>
                                    <select 
                                        value={violationForm.data.siswa_id} 
                                        onChange={(e) => violationForm.setData('siswa_id', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                        required
                                    >
                                        <option value="">-- Pilih Siswa --</option>
                                        {activeClass.siswa.map(s => (
                                            <option key={s.id} value={s.id}>{s.nama || s.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Tanggal Kejadian</label>
                                    <input 
                                        type="date" 
                                        value={violationForm.data.tanggal} 
                                        onChange={(e) => violationForm.setData('tanggal', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Kategori Kasus</label>
                                    <select 
                                        value={violationForm.data.kategori} 
                                        onChange={(e) => violationForm.setData('kategori', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                    >
                                        <option value="Ringan">Ringan (Teguran)</option>
                                        <option value="Sedang">Sedang (Surat Peringatan)</option>
                                        <option value="Berat">Berat (Panggilan Ortut / Skors)</option>
                                    </select>
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">Rincian Deskripsi Kasus</label>
                                    <textarea 
                                        value={violationForm.data.deskripsi} 
                                        onChange={(e) => violationForm.setData('deskripsi', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                        rows="2"
                                        placeholder="Cth: Mengobrol terus saat pelajaran matematika dan menolak ditegur"
                                        required
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">Tindakan Pembinaan / Sanksi</label>
                                    <input 
                                        type="text" 
                                        value={violationForm.data.tindakan} 
                                        onChange={(e) => violationForm.setData('tindakan', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                        placeholder="Cth: Menghafalkan sila Pancasila di depan kelas"
                                        required
                                    />
                                </div>
                            </div>
                            
                            <div className="flex justify-end gap-2">
                                {violationForm.data.id && (
                                    <button type="button" onClick={() => violationForm.reset()} className="px-4 py-2 bg-white/10 rounded-xl text-xs font-bold">Batal</button>
                                )}
                                <button type="submit" className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5">
                                    <i className="fas fa-save"></i> {violationForm.data.id ? 'Perbarui Catatan' : 'Simpan Catatan'}
                                </button>
                            </div>
                        </form>

                        {/* Violation List */}
                        <div className="space-y-3">
                            {activeClass.pelanggaranSiswa.length === 0 ? (
                                <p className="opacity-50 text-center py-6 font-bold text-sm">Tidak ada riwayat pelanggaran tercatat.</p>
                            ) : (
                                activeClass.pelanggaranSiswa.map(p => {
                                    const stObj = activeClass.siswa.find(s => String(s.id) === String(p.siswaId));
                                    const stName = stObj ? (stObj.nama || stObj.name) : 'Siswa';
                                    return (
                                        <div key={p.id} className="p-4 bg-black/5 dark:bg-white/5 border-l-4 border-orange-500 rounded-2xl flex flex-col md:flex-row gap-4 items-start justify-between shadow-sm">
                                            <div className="flex-1">
                                                <div className="flex flex-wrap items-center gap-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider opacity-85">
                                                    <span className="bg-orange-500/10 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-lg border border-orange-500/20">{p.tanggal}</span>
                                                    <span className="bg-black/15 dark:bg-white/15 px-2 py-0.5 rounded-lg">{p.kategori}</span>
                                                </div>
                                                <div className="font-bold text-sm text-red-500 leading-tight mb-1">{stName}</div>
                                                <div className="text-xs opacity-90 leading-relaxed">{p.deskripsi}</div>
                                                <div className="text-xs opacity-75 mt-1.5 italic"><i className="fas fa-shield-alt mr-1"></i>Tindakan: {p.tindakan}</div>
                                            </div>
                                            
                                            <div className="flex gap-1 justify-end shrink-0 w-full md:w-auto border-t border-gray-500/10 md:border-none pt-2 md:pt-0">
                                                <button 
                                                    onClick={() => {
                                                        violationForm.setData({
                                                            id: p.id,
                                                            class_id: currentClassId,
                                                            siswa_id: p.siswaId,
                                                            tanggal: p.tanggal,
                                                            kategori: p.kategori,
                                                            deskripsi: p.deskripsi,
                                                            tindakan: p.tindakan
                                                        });
                                                    }}
                                                    className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-600 hover:text-white transition"
                                                >
                                                    <i className="fas fa-pen text-xs"></i>
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteViolation(p.id)}
                                                    className="w-8 h-8 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-600 hover:text-white transition"
                                                >
                                                    <i className="fas fa-trash text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                );

            case 'inventory':
                return (
                    <div className="space-y-6">
                        <form onSubmit={handleInventorySubmit} className="p-5 bg-black/5 border border-white/10 rounded-3xl space-y-4">
                            <h4 className="font-bold text-sm text-purple-500 uppercase"><i className="fas fa-plus mr-1"></i> Catat Inventaris Ruang Kelas</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold">
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">Nama Barang / Fasilitas</label>
                                    <input 
                                        type="text" 
                                        value={inventoryForm.data.nama_barang} 
                                        onChange={(e) => inventoryForm.setData('nama_barang', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                        placeholder="Cth: Kursi Kayu Siswa, Lemari Arsip"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Jumlah Unit</label>
                                    <input 
                                        type="number" 
                                        min="1" 
                                        value={inventoryForm.data.jumlah} 
                                        onChange={(e) => inventoryForm.setData('jumlah', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Kondisi Fisik</label>
                                    <select 
                                        value={inventoryForm.data.kondisi} 
                                        onChange={(e) => inventoryForm.setData('kondisi', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                    >
                                        <option value="Baik">Baik & Berfungsi</option>
                                        <option value="Rusak Ringan">Rusak Ringan</option>
                                        <option value="Rusak Berat">Rusak Berat</option>
                                    </select>
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">Keterangan Tambahan</label>
                                    <input 
                                        type="text" 
                                        value={inventoryForm.data.keterangan || ''} 
                                        onChange={(e) => inventoryForm.setData('keterangan', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                        placeholder="Cth: 1 unit kipas angin dinding, sumbangan komite"
                                    />
                                </div>
                            </div>
                            
                            <div className="flex justify-end gap-2">
                                {inventoryForm.data.id && (
                                    <button type="button" onClick={() => inventoryForm.reset()} className="px-4 py-2 bg-white/10 rounded-xl text-xs font-bold">Batal</button>
                                )}
                                <button type="submit" className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5">
                                    <i className="fas fa-save"></i> {inventoryForm.data.id ? 'Perbarui Barang' : 'Simpan Barang'}
                                </button>
                            </div>
                        </form>

                        {/* Inventory Table */}
                        <div className="glass-item rounded-3xl overflow-hidden shadow-sm">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-gray-500/20 bg-black/10 dark:bg-white/5 text-xs font-black">
                                        <th className="p-4 text-center" style={{ width: '40px' }}>NO</th>
                                        <th className="p-4">Nama Barang</th>
                                        <th className="p-4 text-center">Jumlah</th>
                                        <th className="p-4 text-center">Kondisi</th>
                                        <th className="p-4">Keterangan</th>
                                        <th className="p-4 text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeClass.inventarisKelas.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="p-6 text-center opacity-50 font-bold">Belum ada barang inventaris terdaftar.</td>
                                        </tr>
                                    ) : (
                                        activeClass.inventarisKelas.map((iv, idx) => (
                                            <tr key={iv.id} className="border-b border-gray-500/10 hover:bg-white/5 transition text-sm">
                                                <td className="p-4 text-center font-bold">{idx + 1}</td>
                                                <td className="p-4 font-bold">{iv.nama_barang}</td>
                                                <td className="p-4 text-center font-bold text-purple-500">{iv.jumlah}</td>
                                                <td className="p-4 text-center">
                                                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${iv.kondisi === 'Baik' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                                        {iv.kondisi}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-xs max-w-[200px] truncate">{iv.keterangan || '-'}</td>
                                                <td className="p-4 text-center">
                                                    <div className="flex gap-1 justify-center">
                                                        <button 
                                                            onClick={() => {
                                                                inventoryForm.setData({
                                                                    id: iv.id,
                                                                    class_id: currentClassId,
                                                                    nama_barang: iv.nama_barang,
                                                                    jumlah: iv.jumlah,
                                                                    kondisi: iv.kondisi,
                                                                    keterangan: iv.keterangan || ''
                                                                });
                                                            }}
                                                            className="text-blue-500 hover:scale-110 p-2"
                                                        >
                                                            <i className="fas fa-pen"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteInventory(iv.id)}
                                                            className="text-red-500 hover:scale-110 p-2"
                                                        >
                                                            <i className="fas fa-trash"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );

            case 'loans':
                return (
                    <div className="space-y-6">
                        <form onSubmit={handleLoanSubmit} className="p-5 bg-black/5 border border-white/10 rounded-3xl space-y-4">
                            <h4 className="font-bold text-sm text-pink-500 uppercase"><i className="fas fa-plus mr-1"></i> Catat Peminjaman Buku Paket</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
                                <div>
                                    <label className="block mb-1 opacity-80">Siswa Peminjam</label>
                                    <select 
                                        value={loanForm.data.siswa_id} 
                                        onChange={(e) => loanForm.setData('siswa_id', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                        required
                                    >
                                        <option value="">-- Pilih Siswa --</option>
                                        {activeClass.siswa.map(s => (
                                            <option key={s.id} value={s.id}>{s.nama || s.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Judul Buku / Serial</label>
                                    <input 
                                        type="text" 
                                        value={loanForm.data.judul_buku} 
                                        onChange={(e) => loanForm.setData('judul_buku', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                        placeholder="Cth: Buku Siswa Matematika Vol. 1"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Tanggal Pinjam</label>
                                    <input 
                                        type="date" 
                                        value={loanForm.data.tanggal_pinjam} 
                                        onChange={(e) => loanForm.setData('tanggal_pinjam', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Tanggal Pengembalian</label>
                                    <input 
                                        type="date" 
                                        value={loanForm.data.tanggal_kembali || ''} 
                                        onChange={(e) => loanForm.setData('tanggal_kembali', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Status Peminjaman</label>
                                    <select 
                                        value={loanForm.data.status} 
                                        onChange={(e) => loanForm.setData('status', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input"
                                    >
                                        <option value="Dipinjam">Dipinjam (Belum Kembali)</option>
                                        <option value="Dikembalikan">Dikembalikan (Lengkap)</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div className="flex justify-end gap-2">
                                {loanForm.data.id && (
                                    <button type="button" onClick={() => loanForm.reset()} className="px-4 py-2 bg-white/10 rounded-xl text-xs font-bold">Batal</button>
                                )}
                                <button type="submit" className="px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5">
                                    <i className="fas fa-save"></i> {loanForm.data.id ? 'Perbarui Pinjaman' : 'Simpan Pinjaman'}
                                </button>
                            </div>
                        </form>

                        {/* Loans list */}
                        <div className="space-y-3">
                            {activeClass.peminjamanBuku.length === 0 ? (
                                <p className="opacity-50 text-center py-6 font-bold text-sm">Tidak ada riwayat peminjaman buku.</p>
                            ) : (
                                activeClass.peminjamanBuku.map(l => {
                                    const stObj = activeClass.siswa.find(s => String(s.id) === String(l.siswaId));
                                    const stName = stObj ? (stObj.nama || stObj.name) : 'Siswa';
                                    return (
                                        <div key={l.id} className="p-4 bg-black/5 dark:bg-white/5 border-l-4 border-pink-500 rounded-2xl flex flex-col md:flex-row gap-4 items-start justify-between shadow-sm">
                                            <div className="flex-1 text-sm font-semibold">
                                                <div className="font-black text-pink-600 dark:text-pink-400 mb-1">{stName}</div>
                                                <div className="opacity-90">{l.judul_buku}</div>
                                                <div className="text-[10px] opacity-75 mt-1.5">
                                                    Pinjam: {l.tanggal_pinjam} {l.tanggal_kembali && `| Kembali: ${l.tanggal_kembali}`}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${l.status === 'Dikembalikan' ? 'bg-green-500/10 text-green-500' : 'bg-pink-500/10 text-pink-500'}`}>
                                                    {l.status}
                                                </span>
                                                <button 
                                                    onClick={() => {
                                                        loanForm.setData({
                                                            id: l.id,
                                                            class_id: currentClassId,
                                                            siswa_id: l.siswaId,
                                                            tanggal_pinjam: l.tanggal_pinjam,
                                                            tanggal_kembali: l.tanggal_kembali || '',
                                                            judul_buku: l.judul_buku,
                                                            status: l.status
                                                        });
                                                    }}
                                                    className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-600 hover:text-white transition"
                                                >
                                                    <i className="fas fa-pen text-xs"></i>
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteLoan(l.id)}
                                                    className="w-8 h-8 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-600 hover:text-white transition"
                                                >
                                                    <i className="fas fa-trash text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    // ----------------------------------------------------
    // COMPONENT RENDERING
    // ----------------------------------------------------
    return (
        <div className="h-full min-h-screen text-slate-900 dark:text-slate-100 flex flex-col relative">
            <Head title="Administrasi Guru Digital" />
            
            {/* Background elements */}
            <AmbientBackground />
            <div id="bgOverlay" className="transition-all duration-300" style={{ backgroundColor: isDarkTheme ? '#000000d0' : '#f5f5f7c0', zIndex: 1 }}></div>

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
                        <div className="profile-frame w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 flex-shrink-0 shadow-lg cursor-pointer border-2 border-white dark:border-slate-700" onClick={() => toggleModal('profilePhoto', true)}>
                            {initialProfile.foto ? (
                                <img src={initialProfile.foto} alt="Foto Profil" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-3xl text-slate-500 dark:text-gray-400 bg-slate-200/50 dark:bg-white/20"><i className="fas fa-user"></i></div>
                            )}
                            <div className="upload-overlay"><i className="fas fa-camera text-white text-xl"></i></div>
                        </div>
                        <div className="flex-1 text-left">
                            <h1 className="font-orbitron font-bold text-lg md:text-2xl lg:text-3xl rainbow-text mb-1 drop-shadow-md">
                                {initialProfile.namaAplikasi?.toUpperCase() || 'ADMINISTRASI DIGITAL GURU'}
                            </h1>
                            <div className="text-xs md:text-sm flex flex-wrap items-center gap-2 font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                <span>{initialProfile.namaSekolah || 'Sekolah'}</span> • <span>{initialProfile.namaGuru} ({userRole === 'guru_kelas' ? 'Guru Kelas' : 'Guru Mapel'})</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="digital-clock"><i className="far fa-clock text-xs mr-1"></i> {currentTime} <span className="opacity-50 mx-1.5">|</span> <span className="text-xs font-sans font-medium tracking-normal">{currentDate}</span></div>
                                <div>
                                    <span className="bg-blue-500/15 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-xl text-xs font-bold border border-blue-500/30 whitespace-nowrap shadow-sm">
                                        <i className="fas fa-bookmark mr-1"></i> Sem. {activeSemester} • {initialProfile.tahunPelajaran}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex flex-col items-start md:items-end gap-3 w-full md:w-auto">
                        <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto justify-start md:justify-end">
                            {/* Class active selector */}
                            <button onClick={() => toggleModal('classSelector', true)} className="px-4 py-2.5 rounded-2xl text-xs md:text-sm font-bold flex items-center gap-2 glass-btn shadow-sm">
                                <i className="fas fa-graduation-cap text-blue-500"></i> 
                                <span className="max-w-[120px] truncate">{activeClass ? (activeClass.name || activeClass.nama) : 'Pilih Kelas'}</span> 
                                <i className="fas fa-chevron-down text-xs ml-1 opacity-70"></i>
                            </button>
                            
                            {/* Tombol Simpan Data Atas Header (Samping Mode Terang / Malam) */}
                            <button 
                                onClick={handleGlobalSave}
                                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl text-xs md:text-sm font-bold flex items-center gap-2 shadow-md transition transform hover:scale-105 active:scale-95 cursor-pointer"
                                title="Simpan Seluruh Data Nilai & Absensi"
                            >
                                <i className="fas fa-save text-sm"></i>
                                <span>Simpan Data</span>
                            </button>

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
                            <span>MENU NAVIGASI</span>
                            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-500 hover:text-red-500 p-1">
                                <i className="fas fa-times text-base"></i>
                            </button>
                            <i className="fas fa-compass text-blue-500 hidden md:inline"></i>
                        </div>
                        <div className="flex flex-col gap-1.5 max-h-[calc(100vh-260px)] overflow-y-auto pr-1 hide-scrollbar">
                            {[
                                { id: 'dashboard', label: 'DASHBOARD', icon: 'fa-layer-group' },
                                { id: 'absenHarian', label: 'ABSEN HARIAN', icon: 'fa-calendar-check' },
                                { id: 'profileGuru', label: 'PROFIL GURU', icon: 'fa-user-circle' },
                                { id: 'mataPelajaran', label: 'MAPEL', icon: 'fa-book-open' },
                                { id: 'dataSiswa', label: 'DATA SISWA', icon: 'fa-user-graduate' },
                                { id: 'nilaiSiswa', label: 'NILAI SISWA', icon: 'fa-star' },
                                { id: 'absenSiswa', label: 'REKAP ABSEN', icon: 'fa-clipboard-list' },
                                { id: 'cetakHasil', label: 'CETAK', icon: 'fa-print' },
                                { id: 'jurnalGuru', label: 'JURNAL & JADWAL', icon: 'fa-calendar-alt' },
                                { id: 'adminKelas', label: 'ADMINISTRASI KELAS', icon: 'fa-clipboard-check' },
                                { id: 'manajemen', label: 'PENGATURAN', icon: 'fa-cog' },
                            ].map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setActiveTab(item.id);
                                        setIsSidebarOpen(false);
                                    }}
                                    className={`menu-item font-bold text-xs md:text-sm glass-btn flex items-center px-4 py-3 rounded-2xl transition-all duration-200 cursor-pointer select-none text-left w-full justify-start ${activeTab === item.id ? 'bg-blue-600 text-white border-blue-600 shadow-md transform translate-x-1' : 'hover:bg-slate-200/60 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'}`}
                                >
                                    <i className={`fas ${item.icon} w-6 text-center text-sm ${activeTab === item.id ? 'text-white' : 'text-blue-500'}`}></i>
                                    <span className="ml-2.5 truncate">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </aside>

                    {/* CONTENT AREA */}
                    <main id="contentArea" className="w-full flex-1 rounded-3xl p-5 md:p-6 min-h-[65vh] glass-panel shadow-2xl relative border border-slate-200/80 dark:border-white/20">
                        {renderActiveTabContent()}
                    </main>
                </div>

                {/* BOTTOMBAR / FOOTER */}
                <footer id="bottomBar" className="rounded-2xl p-4 glass-panel border border-slate-200/80 dark:border-white/20 text-center flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 font-semibold shadow-sm mt-2">
                    <div className="flex items-center gap-2">
                        <i className="fas fa-shield-alt text-blue-500"></i>
                        <span>© 2026 Aplikasi Administrasi Guru Digital. Hak Cipta Dilindungi.</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 text-[11px]">
                        <span>Tahun Pembuatan: <strong>2026</strong></span>
                        <span>•</span>
                        <span>Dibuat Oleh: <strong className="text-slate-800 dark:text-slate-200">Tim Pengembang Administrasi Guru</strong></span>
                    </div>
                </footer>
            </div>

            {/* ----------------------------------------------------
                MODALS CODE BLOCKS
               ---------------------------------------------------- */}
            
            {/* Modal: Class Selector */}
            {modals.classSelector && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <div className="flex justify-between items-center mb-5 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-xl flex items-center gap-2"><i className="fas fa-th-large text-blue-500"></i>Ruang Kerja</h3>
                            <button onClick={() => toggleModal('classSelector', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="space-y-2 mb-5 max-h-[40vh] overflow-y-auto pr-2">
                            {classes.length === 0 ? (
                                <p className="text-center opacity-65 text-sm py-4">Belum ada ruang kelas</p>
                            ) : (
                                classes.map(c => (
                                    <div key={c.id} className="flex gap-2 w-full">
                                        <button 
                                            onClick={() => {
                                                setCurrentClassId(c.id);
                                                toggleModal('classSelector', false);
                                            }} 
                                            className={`flex-1 p-3 rounded-xl font-bold text-sm text-left border flex items-center justify-between ${currentClassId === c.id ? 'bg-blue-600/10 border-blue-500 text-blue-600' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                                        >
                                            <span>{c.name || c.nama}</span>
                                            <span className="text-xs opacity-70">({c.siswa ? c.siswa.length : 0} Siswa)</span>
                                        </button>
                                        <button 
                                            onClick={() => {
                                                classForm.setData({ name: c.name || c.nama, id: c.id });
                                                toggleModal('classSelector', false);
                                                toggleModal('classEdit', true);
                                            }}
                                            className="p-3 bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white rounded-xl transition"
                                        >
                                            <i className="fas fa-pen"></i>
                                        </button>
                                        <button 
                                            onClick={() => {
                                                toggleModal('classSelector', false);
                                                handleClassDelete(c.id, c.name || c.nama);
                                            }}
                                            className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition"
                                        >
                                            <i className="fas fa-trash"></i>
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                        <button 
                            onClick={() => {
                                toggleModal('classSelector', false);
                                toggleModal('classCreate', true);
                            }} 
                            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-2 shadow"
                        >
                            <i className="fas fa-plus"></i>Buka Kelas Baru
                        </button>
                    </div>
                </div>
            )}

            {/* Modal: Class Create */}
            {modals.classCreate && (
                <div className="modal active">
                    <form onSubmit={handleClassCreate} className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <h3 className="font-bold text-xl mb-4 flex items-center gap-2"><i className="fas fa-chalkboard text-green-500"></i>Kelas Baru</h3>
                        <input 
                            type="text" 
                            value={classForm.data.name} 
                            onChange={(e) => classForm.setData('name', e.target.value)} 
                            className="w-full p-3.5 glass-input rounded-xl mb-5 font-bold text-sm" 
                            placeholder="Contoh: VI A, VII B"
                            required 
                        />
                        <div className="flex justify-end gap-3">
                            <button type="button" onClick={() => toggleModal('classCreate', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button type="submit" className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2">
                                <i className="fas fa-save"></i>Buat Kelas
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal: Class Edit */}
            {modals.classEdit && (
                <div className="modal active">
                    <form onSubmit={handleClassUpdate} className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <h3 className="font-bold text-xl mb-4 flex items-center gap-2"><i className="fas fa-edit text-blue-500"></i>Ubah Nama Kelas</h3>
                        <input 
                            type="text" 
                            value={classForm.data.name} 
                            onChange={(e) => classForm.setData('name', e.target.value)} 
                            className="w-full p-3.5 glass-input rounded-xl mb-5 font-bold text-sm" 
                            required 
                        />
                        <div className="flex justify-end gap-3">
                            <button type="button" onClick={() => toggleModal('classEdit', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button type="submit" className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2">
                                <i className="fas fa-save"></i>Simpan
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal: Student Edit */}
            {modals.studentEdit && (
                <div className="modal active">
                    <form onSubmit={handleStudentSubmit} className="glass-panel rounded-3xl p-6 md:p-8 max-w-lg w-full modal-content shadow-2xl flex flex-col border border-white/25 max-h-[85vh]">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-xl flex items-center gap-2 text-blue-500"><i className="fas fa-user-edit"></i>{studentForm.data.id ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}</h3>
                            <button type="button" onClick={() => toggleModal('studentEdit', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <div className="overflow-y-auto pr-1 flex-1 space-y-4 text-xs font-semibold">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                                <div>
                                    <label className="block mb-1 opacity-80">Nama Lengkap *</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.name} 
                                        onChange={(e) => studentForm.setData('name', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold" 
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">NISN</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.nisn} 
                                        onChange={(e) => studentForm.setData('nisn', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Jenis Kelamin *</label>
                                    <select 
                                        value={studentForm.data.jk} 
                                        onChange={(e) => studentForm.setData('jk', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold"
                                    >
                                        <option value="L">Laki-laki</option>
                                        <option value="P">Perempuan</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Agama</label>
                                    <select 
                                        value={studentForm.data.agama} 
                                        onChange={(e) => studentForm.setData('agama', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold"
                                    >
                                        <option value="Islam">Islam</option>
                                        <option value="Kristen">Kristen</option>
                                        <option value="Katolik">Katolik</option>
                                        <option value="Hindu">Hindu</option>
                                        <option value="Buddha">Buddha</option>
                                        <option value="Konghucu">Konghucu</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Tempat Lahir</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.tempat_lahir} 
                                        onChange={(e) => studentForm.setData('tempat_lahir', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Tanggal Lahir</label>
                                    <input 
                                        type="date" 
                                        value={studentForm.data.tanggal_lahir} 
                                        onChange={(e) => studentForm.setData('tanggal_lahir', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input font-bold" 
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">Alamat Lengkap</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.alamat} 
                                        onChange={(e) => studentForm.setData('alamat', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                    />
                                </div>
                                <div className="sm:col-span-2 border-t border-gray-500/20 pt-3 mt-1">
                                    <h4 className="font-bold text-xs uppercase text-blue-500 tracking-wider"><i className="fas fa-users mr-1"></i> Data Orang Tua</h4>
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Nama Ayah</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.nama_ayah} 
                                        onChange={(e) => studentForm.setData('nama_ayah', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                    />
                                </div>
                                <div>
                                    <label className="block mb-1 opacity-80">Nama Ibu</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.nama_ibu} 
                                        onChange={(e) => studentForm.setData('nama_ibu', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">No HP Orang Tua</label>
                                    <input 
                                        type="text" 
                                        value={studentForm.data.hp_ortu} 
                                        onChange={(e) => studentForm.setData('hp_ortu', e.target.value)} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block mb-1 opacity-80">Foto Siswa</label>
                                    <input 
                                        type="file" 
                                        onChange={(e) => studentForm.setData('foto', e.target.files[0])} 
                                        className="w-full p-2.5 rounded-xl glass-input" 
                                        accept="image/*"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-3 border-t border-gray-500/20 shrink-0">
                            <button type="button" onClick={() => toggleModal('studentEdit', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button 
                                type="submit" 
                                onClick={handleStudentSubmit}
                                disabled={isSavingStudent} 
                                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2 disabled:opacity-50"
                            >
                                <i className={isSavingStudent ? "fas fa-spinner fa-spin" : "fas fa-save"}></i>
                                {isSavingStudent ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal: Import CSV & Excel */}
            {modals.importCsv && (
                <div className="modal active">
                    <form onSubmit={handleCsvImport} className="glass-panel rounded-3xl p-6 md:p-8 max-w-lg w-full modal-content shadow-2xl border border-white/25 space-y-5">
                        <div className="flex justify-between items-center border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-xl flex items-center gap-2 text-emerald-500">
                                <i className="fas fa-file-excel"></i> Import Data Siswa (Excel / CSV)
                            </h3>
                            <button type="button" onClick={() => toggleModal('importCsv', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Step 1: Download Form Template Excel */}
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-2.5">
                            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                <i className="fas fa-download text-sm"></i>
                                <span>1. Unduh Form Template (Format Excel / CSV)</span>
                            </div>
                            <p className="text-[11px] opacity-85 leading-relaxed">
                                Gunakan format template berikut agar data siswa dapat diimpor secara otomatis tanpa error:
                            </p>
                            <div className="flex flex-wrap gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={downloadSiswaExcelTemplate}
                                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-2 cursor-pointer"
                                >
                                    <i className="fas fa-file-excel text-sm"></i> Form Template Excel (.xlsx)
                                </button>
                                <button
                                    type="button"
                                    onClick={downloadSiswaCsvTemplate}
                                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-2 cursor-pointer"
                                >
                                    <i className="fas fa-file-csv text-sm"></i> Form Template CSV (.csv)
                                </button>
                            </div>
                        </div>

                        {/* Guide Information */}
                        <div className="p-4 bg-black/5 dark:bg-white/5 border border-gray-500/15 rounded-2xl text-xs space-y-2">
                            <div className="font-bold flex items-center gap-1.5 opacity-90">
                                <i className="fas fa-info-circle text-blue-500"></i> Ketentuan Header Kolom Excel:
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                <div>• <b className="text-emerald-600">NAMA SISWA</b> (Wajib)</div>
                                <div>• <b className="text-emerald-600">JENIS KELAMIN</b> (L/P Wajib)</div>
                                <div>• <b>NISN</b> (Opsional)</div>
                                <div>• <b>AGAMA</b> (Opsional)</div>
                                <div>• <b>TEMPAT LAHIR</b> (Opsional)</div>
                                <div>• <b>TANGGAL LAHIR</b> (YYYY-MM-DD)</div>
                                <div>• <b>ALAMAT</b> (Opsional)</div>
                                <div>• <b>NAMA AYAH / IBU</b> (Opsional)</div>
                            </div>
                        </div>
                        
                        {/* Step 2: File Selector */}
                        <div className="space-y-2">
                            <label className="block text-xs font-bold opacity-90">
                                2. Pilih File Excel / CSV Hasil Pengisian:
                            </label>
                            <input 
                                type="file" 
                                accept=".csv, .xlsx, .xls, .txt" 
                                onChange={handleStudentFileSelect} 
                                className="w-full p-3 glass-input rounded-xl text-xs font-semibold cursor-pointer" 
                                required
                            />
                            {selectedImportFileName && (
                                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mt-1">
                                    <i className="fas fa-check-circle"></i> File terpilih: {selectedImportFileName}
                                </div>
                            )}
                            {isConvertingExcel && (
                                <div className="text-[11px] font-bold text-blue-500 animate-pulse flex items-center gap-1.5">
                                    <i className="fas fa-spinner fa-spin"></i> Mengkonversi file Excel...
                                </div>
                            )}
                        </div>
                        
                        <div className="flex justify-end gap-3 pt-3 border-t border-gray-500/20">
                            <button type="button" onClick={() => toggleModal('importCsv', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button 
                                type="submit" 
                                disabled={csvForm.processing || isConvertingExcel} 
                                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2 disabled:opacity-50"
                            >
                                <i className={(csvForm.processing || isConvertingExcel) ? "fas fa-spinner fa-spin" : "fas fa-upload"}></i>
                                {(csvForm.processing || isConvertingExcel) ? 'Memproses...' : 'Mulai Import Data'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal: Setup Cetak Absen Harian */}
            {modals.cetakAbsenHarian && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-lg flex items-center gap-2"><i className="fas fa-print text-blue-500"></i>Cetak Absensi Harian</h3>
                            <button onClick={() => toggleModal('cetakAbsenHarian', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="space-y-4 mb-6">
                            <div>
                                <label className="block text-xs font-semibold mb-1 opacity-80">Tanggal Absen</label>
                                <input 
                                    type="date" 
                                    value={absenDate} 
                                    onChange={(e) => setAbsenDate(e.target.value)} 
                                    className="w-full p-3 rounded-xl glass-input font-bold" 
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 border-t border-gray-500/20 pt-4">
                            <button onClick={() => toggleModal('cetakAbsenHarian', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button onClick={handlePrintDailyAttendance} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2">
                                <i className="fas fa-print"></i>Cetak Dokumen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Setup Cetak Data Siswa */}
            {modals.cetakDataSiswa && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-lg flex items-center gap-2"><i className="fas fa-print text-indigo-500"></i>Cetak Data Induk Siswa</h3>
                            <button onClick={() => toggleModal('cetakDataSiswa', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <p className="text-xs opacity-75 mb-6">Cetak seluruh daftar biodata siswa aktif kelas "{activeClass?.name}" untuk keperluan berkas administrasi.</p>
                        <div className="flex justify-end gap-3 border-t border-gray-500/20 pt-4">
                            <button onClick={() => toggleModal('cetakDataSiswa', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button onClick={handlePrintDataSiswa} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2">
                                <i className="fas fa-print"></i>Cetak Dokumen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Setup Cetak Pelanggaran */}
            {modals.cetakPelanggaran && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-lg flex items-center gap-2"><i className="fas fa-print text-orange-500"></i>Cetak Pelanggaran</h3>
                            <button onClick={() => toggleModal('cetakPelanggaran', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <p className="text-xs opacity-75 mb-6">Cetak seluruh rekaman riwayat pelanggaran kedisiplinan siswa aktif kelas "{activeClass?.name}" untuk keperluan laporan pembinaan.</p>
                        <div className="flex justify-end gap-3 border-t border-gray-500/20 pt-4">
                            <button onClick={() => toggleModal('cetakPelanggaran', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button onClick={handlePrintPelanggaran} className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2">
                                <i className="fas fa-print"></i>Cetak Dokumen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Setup Cetak Inventaris */}
            {modals.cetakInventaris && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content shadow-2xl border border-white/25">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-lg flex items-center gap-2"><i className="fas fa-print text-purple-500"></i>Cetak Inventaris Kelas</h3>
                            <button onClick={() => toggleModal('cetakInventaris', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <p className="text-xs opacity-75 mb-6">Cetak lembar daftar inventarisasi barang dan sarana prasarana kelas "{activeClass?.name}".</p>
                        <div className="flex justify-end gap-3 border-t border-gray-500/20 pt-4">
                            <button onClick={() => toggleModal('cetakInventaris', false)} className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-bold transition">Batal</button>
                            <button onClick={handlePrintInventaris} className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2">
                                <i className="fas fa-print"></i>Cetak Dokumen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Confirm */}
            {modals.confirm && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-xs sm:max-w-sm w-full modal-content text-center shadow-2xl border border-white/25">
                        <div className="w-16 h-16 rounded-full bg-yellow-500/20 text-yellow-500 flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse">
                            <i className="fas fa-exclamation-triangle"></i>
                        </div>
                        <h3 className="font-bold text-lg mb-2">{confirmConfig.title}</h3>
                        <p className="opacity-80 mb-6 text-xs leading-relaxed">{confirmConfig.message}</p>
                        <div className="flex gap-2">
                            <button onClick={() => toggleModal('confirm', false)} className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold transition">Batal</button>
                            <button 
                                onClick={() => {
                                    toggleModal('confirm', false);
                                    confirmConfig.onConfirm();
                                }} 
                                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md transition"
                            >
                                Ya, Lanjut
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Whats New */}
            {modals.whatsNew && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-md w-full modal-content shadow-2xl border border-white/25">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-500/20 pb-3">
                            <h3 className="font-bold text-lg text-indigo-500 flex items-center gap-2"><i className="fas fa-sparkles"></i>Fitur Baru</h3>
                            <button onClick={() => toggleModal('whatsNew', false)} className="w-8 h-8 rounded-full glass-btn text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="space-y-3 text-xs leading-relaxed font-semibold mb-6">
                            <div className="p-3 bg-black/5 dark:bg-white/5 border-l-4 border-indigo-500 rounded-xl">
                                <b>1. INTEGRASI DUA PERAN UTAMA GURU</b>
                                <p className="opacity-80 mt-1">Sistem saat ini dapat digunakan bersama oleh Guru Kelas & Guru Mapel dengan database terpisah yang aman.</p>
                            </div>
                            <div className="p-3 bg-black/5 dark:bg-white/5 border-l-4 border-emerald-500 rounded-xl">
                                <b>2. PENILAIAN DYNAMIC & EXPORT DOKUMEN</b>
                                <p className="opacity-80 mt-1">Tambahkan kolom penilaian secara fleksibel per mapel, hitung rata-rata otomatis, dan cetak laporan langsung.</p>
                            </div>
                        </div>
                        <button onClick={() => toggleModal('whatsNew', false)} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition">
                            Tutup
                        </button>
                    </div>
                </div>
            )}

            {/* Modal: Donasi */}
            {modals.donasi && (
                <div className="modal active">
                    <div className="glass-panel rounded-3xl p-6 max-w-sm w-full modal-content text-center shadow-2xl border border-white/25">
                        <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse">
                            <i className="fas fa-heart"></i>
                        </div>
                        <h3 className="font-bold text-lg mb-2 text-emerald-500">Dukungan Anda Sangat Berarti</h3>
                        <p className="opacity-80 mb-5 text-xs leading-relaxed">Terima kasih atas apresiasi Bapak/Ibu guru. Donasi Anda membantu keberlanjutan pengembangan aplikasi ini.</p>
                        
                        <div className="bg-black/5 dark:bg-white/5 border border-emerald-500/30 rounded-2xl p-4 text-left text-xs mb-6 space-y-2">
                            <div>
                                <span className="opacity-75 uppercase block text-[10px]">Bank Penerima</span>
                                <b className="text-sm">Bank Pembangunan Daerah (BPD) Kalbar</b>
                            </div>
                            <div>
                                <span className="opacity-75 uppercase block text-[10px]">Nomor Rekening</span>
                                <b className="text-base tracking-wider font-mono text-emerald-600 dark:text-emerald-400">1152566294</b>
                            </div>
                            <div>
                                <span className="opacity-75 uppercase block text-[10px]">Atas Nama</span>
                                <b className="text-sm">ANDI ABDI HADI</b>
                            </div>
                        </div>
                        
                        <button onClick={() => toggleModal('donasi', false)} className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm transition">
                            Selesai
                        </button>
                    </div>
                </div>
            )}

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
