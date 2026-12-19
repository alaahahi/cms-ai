<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\SubscriptionReportRequest;
use App\Models\Subscription;
use App\Services\Subscription\SubscriptionReportService;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SubscriptionReportController extends Controller
{
    public function __construct(private SubscriptionReportService $reports)
    {
    }

    public function index(SubscriptionReportRequest $request)
    {
        $data = $this->reports->report(
            $request->year(),
            $request->month(),
            $request->statusFilter()
        );

        return Inertia::render('Erp/Reports/Subscriptions', [
            'rows' => $data['rows'],
            'summary' => $data['summary'],
            'filters' => $data['filters'],
            'statusOptions' => [
                Subscription::STATUS_PENDING,
                Subscription::STATUS_ACTIVE,
                Subscription::STATUS_EXPIRED,
                Subscription::STATUS_CANCELLED,
            ],
        ]);
    }

    public function export(SubscriptionReportRequest $request): StreamedResponse
    {
        return $this->reports->export(
            $request->year(),
            $request->month(),
            $request->statusFilter()
        );
    }
}
