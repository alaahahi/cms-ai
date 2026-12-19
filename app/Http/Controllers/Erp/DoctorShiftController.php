<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\DoctorShift;
use App\Services\Appointment\ErpAppointmentService;
use App\Support\Phone;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class DoctorShiftController extends Controller
{
    public function index()
    {
        return Inertia::render('Erp/Assistant/Shifts', [
            'doctors' => DoctorShift::doctors(true),
            'slots' => ErpAppointmentService::timeSlots(),
        ]);
    }

    public function update(Request $request)
    {
        if ($request->exists('slots') && ! $request->filled('slots')) {
            $request->merge(['slots' => []]);
        }
        if ($request->filled('phone')) {
            $request->merge(['phone' => Phone::normalize($request->input('phone'))]);
        }

        $data = $request->validate([
            'doctor_name' => ['required', Rule::in(array_column(config('erp_doctors', []), 'name'))],
            'slots' => 'sometimes|array',
            'slots.*' => [Rule::in(ErpAppointmentService::timeSlots())],
            'phone' => ['sometimes', 'nullable', 'regex:'.Phone::REGEX],
        ], ['phone.regex' => Phone::MESSAGE]);

        $shift = DoctorShift::firstOrNew(['doctor_name' => $data['doctor_name']], ['slots' => ErpAppointmentService::timeSlots()]);
        if (array_key_exists('slots', $data)) {
            $shift->slots = array_values(array_intersect(ErpAppointmentService::timeSlots(), $data['slots']));
        }
        if (array_key_exists('phone', $data)) {
            $shift->phone = $data['phone'];
        }
        $shift->save();

        return back()->with('success', 'تم الحفظ');
    }
}
