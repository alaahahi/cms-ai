<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommissionLine extends Model
{
    use HasFactory;

    protected $fillable = [
        'commission_id',
        'commission_tier_id',
        'cards_count',
        'amount_per_card',
        'line_total',
    ];

    protected $casts = [
        'amount_per_card' => 'decimal:2',
        'line_total' => 'decimal:2',
    ];

    public function commission()
    {
        return $this->belongsTo(Commission::class);
    }

    public function tier()
    {
        return $this->belongsTo(CommissionTier::class, 'commission_tier_id');
    }
}
