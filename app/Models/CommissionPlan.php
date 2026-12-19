<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommissionPlan extends Model
{
    use HasFactory;

    public const PERIOD_MONTHLY = 'monthly';

    protected $fillable = [
        'card_id',
        'name',
        'period',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function card()
    {
        return $this->belongsTo(Card::class, 'card_id');
    }

    public function tiers()
    {
        return $this->hasMany(CommissionTier::class)->orderBy('sort_order');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForCard($query, ?int $cardId)
    {
        return $query->where('card_id', $cardId);
    }
}
