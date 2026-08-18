<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Kelas extends Model
{
    protected $table = 'classes';
    protected $fillable = ['name', 'user_id'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function siswas(): HasMany
    {
        return $this->hasMany(Siswa::class, 'class_id');
    }

    public function mapels(): HasMany
    {
        return $this->hasMany(Mapel::class, 'class_id');
    }

    public function jurnals(): HasMany
    {
        return $this->hasMany(Jurnal::class, 'class_id');
    }

    public function jadwals(): HasMany
    {
        return $this->hasMany(Jadwal::class, 'class_id');
    }

    public function pikets(): HasMany
    {
        return $this->hasMany(JadwalPiket::class, 'class_id');
    }

    public function pelanggarans(): HasMany
    {
        return $this->hasMany(Pelanggaran::class, 'class_id');
    }

    public function inventaris(): HasMany
    {
        return $this->hasMany(Inventaris::class, 'class_id');
    }

    public function peminjamans(): HasMany
    {
        return $this->hasMany(Peminjaman::class, 'class_id');
    }
}
