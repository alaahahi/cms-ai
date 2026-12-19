<?php

namespace App\Models;

use App\Services\Appointment\ErpAppointmentService;
use Illuminate\Database\Eloquent\Model;

class DoctorShift extends Model
{
    protected $fillable = ['doctor_name', 'slots', 'phone'];

    protected $casts = ['slots' => 'array'];

    /** الأطباء مع اختصاصاتهم وأوقات دوامهم؛ الهاتف للوحة فقط ولا يخرج للموقع العام */
    public static function doctors(bool $withPhone = false): array
    {
        $shifts = static::all()->keyBy('doctor_name');

        return array_map(fn (array $doctor) => [
            'name' => $doctor['name'],
            'specialty' => $doctor['specialty'] ?? '',
            'slots' => $shifts->get($doctor['name'])?->slots ?? ErpAppointmentService::timeSlots(),
        ] + ($withPhone ? ['phone' => $shifts->get($doctor['name'])?->phone] : []), config('erp_doctors', []));
    }
}
