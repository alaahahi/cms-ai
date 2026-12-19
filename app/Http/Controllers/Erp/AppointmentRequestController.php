<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\AppointmentRequest;
use App\Services\WhatsApp\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** طلبات الحجز المعلّقة الواردة من المساعد */
class AppointmentRequestController extends Controller
{
    public function approve(Request $request, int $id, WhatsAppService $whatsapp)
    {
        $data = $request->validate([
            'send_wa' => 'nullable|boolean', 'wa_message' => 'nullable|string|max:2000',
            'send_doctor' => 'nullable|boolean', 'doctor_message' => 'nullable|string|max:2000',
        ]);

        [$appointment, $doctor] = DB::transaction(function () use ($request, $id) {
            $pending = AppointmentRequest::where('status', 'pending')->lockForUpdate()->findOrFail($id);
            [$from, $to] = explode('-', $pending->slot, 2);
            $day = $pending->date->format('Y-m-d');

            $appointment = Appointment::create([
                'card_id' => $pending->card_number,
                'guest_name' => $pending->name,
                'guest_phone' => $pending->phone,
                'user_id' => $request->user()->id,
                'start' => Carbon::parse("$day $from"),
                'end' => Carbon::parse("$day $to"),
                'note' => 'الطبيب: '.$pending->doctor_name,
                'source' => 'assistant',
                'is_come' => 0,
            ]);

            $pending->update(['status' => 'approved', 'appointment_id' => $appointment->id]);

            return [$appointment, $pending->doctor_name];
        });

        // بعد الحفظ، حتى لا يُرسل شيء لموعد لم يُثبَّت
        $wa = $whatsapp->appointment($appointment, $doctor, $data);

        return back()->with('success', 'تم تأكيد الموعد'.($wa ? ' — '.$wa : ''));
    }

    public function reject(int $id)
    {
        AppointmentRequest::where('status', 'pending')->findOrFail($id)->update(['status' => 'rejected']);

        return back()->with('success', 'تم رفض الطلب');
    }
}
