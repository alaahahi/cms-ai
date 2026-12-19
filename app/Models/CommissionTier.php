<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommissionTier extends Model
{
    use HasFactory;

    protected $fillable = [
        'commission_plan_id',
        'sort_order',
        'max_cards',
        'amount_per_card',
    ];

    protected $casts = [
        'amount_per_card' => 'decimal:2',
    ];

    public function plan()
    {
        return $this->belongsTo(CommissionPlan::class, 'commission_plan_id');
    }

    public function isOpenEnded(): bool
    {
        return $this->max_cards === null;
    }
}
