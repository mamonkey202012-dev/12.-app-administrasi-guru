<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\TeacherController;
use App\Http\Controllers\KepsekController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
});

Route::get('/dashboard', function () {
    $role = auth()->user()->role;
    if ($role === 'kepsek') {
        return redirect()->route('kepsek.dashboard');
    }
    return redirect()->route('teacher.dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware(['auth', 'verified', 'role:guru_kelas,guru_mapel'])->group(function () {
    Route::get('/teacher/dashboard', [TeacherController::class, 'index'])->name('teacher.dashboard');
    Route::post('/teacher/profile', [TeacherController::class, 'updateProfile'])->name('teacher.profile.update');
    
    // Classes
    Route::post('/classes', [TeacherController::class, 'storeClass'])->name('classes.store');
    Route::put('/classes/{class}', [TeacherController::class, 'updateClass'])->name('classes.update');
    Route::delete('/classes/{class}', [TeacherController::class, 'destroyClass'])->name('classes.destroy');
    
    // Students
    Route::post('/students', [TeacherController::class, 'storeSiswa'])->name('students.store');
    Route::post('/students/{siswa}', [TeacherController::class, 'updateSiswa'])->name('students.update'); // POST due to upload support in Laravel PUT requests
    Route::delete('/students/{siswa}', [TeacherController::class, 'destroySiswa'])->name('students.destroy');
    Route::post('/students/delete-multiple', [TeacherController::class, 'destroyMultipleSiswa'])->name('students.destroy_multiple');
    Route::post('/students/import-csv', [TeacherController::class, 'importSiswaCSV'])->name('students.import_csv');
    
    // Subjects (Mapels)
    Route::post('/subjects', [TeacherController::class, 'storeMapel'])->name('subjects.store');
    Route::delete('/subjects/{mapel}', [TeacherController::class, 'destroyMapel'])->name('subjects.destroy');
    
    // Grading Columns
    Route::post('/grading-columns', [TeacherController::class, 'storeGradingColumn'])->name('grading_columns.store');
    Route::put('/grading-columns/{column}', [TeacherController::class, 'updateGradingColumn'])->name('grading_columns.update');
    Route::delete('/grading-columns/{column}', [TeacherController::class, 'destroyGradingColumn'])->name('grading_columns.destroy');
    
    // Grades (Nilai)
    Route::post('/grades', [TeacherController::class, 'updateGrades'])->name('grades.update');
    
    // Attendance (Absen)
    Route::post('/attendance', [TeacherController::class, 'updateAttendance'])->name('attendance.update');
    Route::post('/attendance/reset', [TeacherController::class, 'resetAttendance'])->name('attendance.reset');
    
    // Journals
    Route::post('/journals', [TeacherController::class, 'storeJurnal'])->name('journals.store');
    Route::delete('/journals/{jurnal}', [TeacherController::class, 'destroyJurnal'])->name('journals.destroy');
    
    // Schedules
    Route::post('/schedules', [TeacherController::class, 'storeJadwal'])->name('schedules.store');
    Route::delete('/schedules/{jadwal}', [TeacherController::class, 'destroyJadwal'])->name('schedules.destroy');
    Route::post('/schedules/import-csv', [TeacherController::class, 'importJadwalCSV'])->name('schedules.import_csv');
    
    // Piket
    Route::post('/piket', [TeacherController::class, 'savePiket'])->name('piket.save');
    Route::post('/piket/all', [TeacherController::class, 'savePiketAll'])->name('piket.save_all');
    
    // Violations (Pelanggaran)
    Route::post('/violations', [TeacherController::class, 'storeViolation'])->name('violations.store');
    Route::delete('/violations/{violation}', [TeacherController::class, 'destroyViolation'])->name('violations.destroy');
    
    // Inventory (Inventaris)
    Route::post('/inventory', [TeacherController::class, 'storeInventory'])->name('inventory.store');
    Route::delete('/inventory/{inventory}', [TeacherController::class, 'destroyInventory'])->name('inventory.destroy');
    
    // Book Loans (Peminjaman)
    Route::post('/loans', [TeacherController::class, 'storeLoan'])->name('loans.store');
    Route::delete('/loans/{loan}', [TeacherController::class, 'destroyLoan'])->name('loans.destroy');
    
    // Reset Data & Backup Restore
    Route::post('/classes/reset-data', [TeacherController::class, 'resetClassData'])->name('classes.reset_data');
    Route::post('/classes/backup', [TeacherController::class, 'exportClassBackup'])->name('classes.backup');
    Route::post('/classes/backup-all', [TeacherController::class, 'exportAllBackup'])->name('classes.backup_all');
    Route::post('/classes/restore', [TeacherController::class, 'importClassBackup'])->name('classes.restore');
});

Route::middleware(['auth', 'verified', 'role:kepsek'])->group(function () {
    Route::get('/kepsek/dashboard', [KepsekController::class, 'index'])->name('kepsek.dashboard');
    Route::post('/kepsek/teachers/{teacher}/approve', [KepsekController::class, 'approveTeacher'])->name('kepsek.teachers.approve');
    Route::delete('/kepsek/teachers/{teacher}', [KepsekController::class, 'destroyTeacher'])->name('kepsek.teachers.destroy');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
