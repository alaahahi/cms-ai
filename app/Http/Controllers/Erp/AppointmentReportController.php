<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\AppointmentReportRequest;
use App\Services\Appointment\ErpAppointmentReportService;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AppointmentReportController extends Controller
{
    public function __construct(private ErpAppointmentReportService $reports)
    {
    }

    public function index(AppointmentReportRequest $request)
    {
        // Unified appointments page (list + book) lives at erp.appointments.index
        return redirect()->route('erp.appointments.index', $request->only([
            'from', 'to', 'source', 'hide_completed', 'trashed',
        ]));
    }

    public function export(AppointmentReportRequest $request): StreamedResponse
    {
        return $this->reports->export(
            $request->fromDate(),
            $request->toDate(),
            $request->sourceFilter(),
            $request->hideCompleted()
        );
    }
}
