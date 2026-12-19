<?php

namespace App\Models;
use App\Models\User;
use Illuminate\Database\Eloquent\Casts\Attribute;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Appointment extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'appointment';
    protected $fillable = [
        'id',
        'card_id',
        'user_id',
        'start',
        'end',
        'note',
        'is_come',
        'cancelled_at',
        'guest_name',
        'guest_phone',
        'service_provider_id',
        'created_at',
        'source',
        'updated_at'
    ];
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function serviceProvider()
    {
        return $this->belongsTo(CardService::class, 'service_provider_id');
    }
    public function profile()
    {
        return $this->belongsTo(Profile::class,'card_id','card_number');
    }

  }
