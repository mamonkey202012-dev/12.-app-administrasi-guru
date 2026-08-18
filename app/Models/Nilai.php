<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Nilai extends Model
{
    protected $table = 'nilais';
    protected $fillable = ['siswa_id', 'grading_column_id', 'value'];

    public function siswa(): BelongsTo
    {
        return $this->belongsTo(Siswa::class, 'siswa_id');
    }

    public function gradingColumn(): BelongsTo
    {
        return $this->belongsTo(GradingColumn::class, 'grading_column_id');
    }
}
