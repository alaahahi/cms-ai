<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppointmentRequest extends Model
{
    protected $fillable = ['name', 'phone', 'card_number', 'doctor_name', 'date', 'slot', 'status', 'appointment_id'];

    protected $casts = ['date' => 'date:Y-m-d'];
}
