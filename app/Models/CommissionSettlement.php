<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommissionSettlement extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';
    public const STATUS_PAID = 'paid';

    protected $fillable = [
        'sales_rep_id',
        'year',
        'month',
        'cards_sold',
        'sales_total',
        'commission_total',
        'status',
        'paid_at',
        'paid_by',
    ];

    protected $casts = [
        'sales_total' => 'decimal:2',
        'commission_total' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function salesRep()
    {
        return $this->belongsTo(SalesRep::class);
    }

    public function paidBy()
    {
        return $this->belongsTo(User::class, 'paid_by');
    }

    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }
}
