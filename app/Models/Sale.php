<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    use HasFactory;

    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'sales_rep_id',
        'subscription_id',
        'legacy_profile_id',
        'subscription_type_id',
        'card_id',
        'amount',
        'unit_price',
        'cards_count',
        'sale_date',
        'status',
        'notes',
        'legacy_transaction_id',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'unit_price' => 'decimal:2',
        'sale_date' => 'date:Y-m-d',
    ];

    public function salesRep()
    {
        return $this->belongsTo(SalesRep::class);
    }

    public function subscription()
    {
        return $this->belongsTo(Subscription::class);
    }

    public function subscriptionType()
    {
        return $this->belongsTo(SubscriptionType::class);
    }

    public function card()
    {
        return $this->belongsTo(Card::class, 'card_id');
    }

    public function commission()
    {
        return $this->hasOne(Commission::class);
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', self::STATUS_COMPLETED);
    }
}
