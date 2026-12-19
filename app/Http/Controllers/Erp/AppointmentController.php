<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\AppointmentReportRequest;
use App\Http\Requests\Erp\StoreErpAppointmentRequest;
use App\Services\Appointment\ErpAppointmentReportService;
use App\Services\Appointment\ErpAppointmentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class AppointmentController extends Controller
{
    public function __construct(
        private ErpAppointmentService $appointments,
        private ErpAppointmentReportService $reports
    ) {
    }

    public function index(AppointmentReportRequest $request)
    {
        $data = $this->reports->report(
            $request->fromDate(),
            $request->toDate(),
            $request->sourceFilter(),
            $request->hideCompleted(),
            $request->trashed()
        );

        return Inertia::render('Erp/Appointments/Index', [
            'rows' => $data['rows'],
            'summary' => $data['summary'],
            'filters' => $data['filters'],
            'pendingRequests' => \App\Models\AppointmentRequest::where('status', 'pending')->orderBy('date')->orderBy('id')->get(),
            'doctors' => config('erp_doctors', []),
            'slots' => ErpAppointmentService::timeSlots(),
        ]);
    }

    /** مواعيد الثلاثين يوماً القادمة، الأقرب أولاً */
    public function upcoming()
    {
        $data = $this->reports->report(today()->toDateString(), today()->addDays(30)->toDateString(), null, true);

        return Inertia::render('Erp/Appointments/Upcoming', [
            'rows' => $data['rows']->sortBy('start')->values(),
            'pending' => \App\Models\AppointmentRequest::where('status', 'pending')->count(),
            'doctors' => config('erp_doctors', []),
        ]);
    }

    public function create(Request $request)
    {
        return Inertia::render('Erp/Appointments/Book', [
            'doctors' => config('erp_doctors', []),
            'slots' => ErpAppointmentService::timeSlots(),
            'prefill' => [
                'card_number' => $request->get('card_number'),
            ],
        ]);
    }

    public function store(StoreErpAppointmentRequest $request)
    {
        $appointment = $this->appointments->book(
            $request->validated(),
            (int) $request->user()->id
        );
        $wa = app(\App\Services\WhatsApp\WhatsAppService::class)->appointment($appointment, $request->input('doctor_name'), $request->validated());

        return redirect()
            ->route('erp.appointments.index')
            ->with('success', 'تم حجز الموعد بنجاح'.($wa ? ' — '.$wa : ''));
    }

    public function attendance(Request $request, int $id)
    {
        $data = $request->validate(['attended' => 'required|boolean']);

        // Same values the legacy hospital screen writes: 2 = came, 0 = waiting.
        \App\Models\Appointment::whereNull('cancelled_at')->findOrFail($id)->update(['is_come' => $data['attended'] ? 2 : 0]);

        return back()->with('success', $data['attended'] ? 'تم تأكيد الحضور' : 'أُعيد الموعد إلى الانتظار');
    }

    public function cancel(Request $request, int $id)
    {
        $data = $request->validate(['cancelled' => 'required|boolean']);

        \App\Models\Appointment::findOrFail($id)->update([
            'cancelled_at' => $data['cancelled'] ? now() : null,
            'is_come' => 0,
        ]);

        return back()->with('success', $data['cancelled'] ? 'تم إلغاء الموعد' : 'أُعيد تفعيل الموعد');
    }

    public function destroy(int $id)
    {
        $appointment = \App\Models\Appointment::findOrFail($id);
        $appointment->delete();

        Log::info('Appointment soft deleted', [
            'appointment_id' => $appointment->id,
            'deleted_by' => auth()->id(),
        ]);

        return back()->with('success', 'تم حذف الحجز ونقله إلى المحذوفات');
    }

    public function restore(int $id)
    {
        $appointment = \App\Models\Appointment::onlyTrashed()->findOrFail($id);
        $appointment->restore();

        Log::info('Appointment restored', [
            'appointment_id' => $appointment->id,
            'restored_by' => auth()->id(),
        ]);

        return back()->with('success', 'تمت استعادة الحجز');
    }
}
