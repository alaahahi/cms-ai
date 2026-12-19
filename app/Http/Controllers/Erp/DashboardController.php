<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Commission;
use App\Models\Sale;
use App\Models\Subscription;
use App\Services\Appointment\ErpAppointmentReportService;
use Carbon\Carbon;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(ErpAppointmentReportService $appointments)
    {
        return Inertia::render('Erp/Dashboard', [
            'stats' => $this->stats(),
            'week' => $this->week(),
            'cards' => $this->latestCards(),
            'today' => $appointments->report(today()->toDateString(), today()->toDateString())['rows']->where('cancelled', false)->sortBy('start')->values()->take(6),
            'actions' => [
                [
                    'key' => 'card_registration',
                    'tone' => 'teal',
                    'badge' => '1',
                    'title' => 'تسجيل البطاقة',
                    'description' => 'إدخال بطاقة جديدة وبيانات المشترك',
                    'route' => 'erp.subscriptions.index',
                ],
                [
                    'key' => 'appointment_booking',
                    'tone' => 'sky',
                    'badge' => '2',
                    'title' => 'المواعيد',
                    'description' => 'عرض الحجوزات وحجز موعد جديد',
                    'route' => 'erp.appointments.index',
                ],
                [
                    'key' => 'sales_reps',
                    'tone' => 'amber',
                    'badge' => '3',
                    'title' => 'المندوبين',
                    'description' => 'تسجيل مندوب مبيعات وإدارة الحساب',
                    'route' => 'erp.sales-reps.index',
                ],
                [
                    'key' => 'daily_sales',
                    'tone' => 'rose',
                    'badge' => '4',
                    'title' => 'المبيعات اليومية',
                    'description' => 'تسجيل بيع يومي والتسوية الشهرية',
                    'route' => 'erp.sales.index',
                ],
            ],
        ]);
    }

    private function stats(): array
    {
        $monthSales = Sale::query()->completed()->whereDate('sale_date', '>=', now()->startOfMonth()->toDateString());

        return [
            'subscriptions_today' => Subscription::query()->whereDate('created_at', today())->count(),
            'subscriptions_active' => Subscription::query()->active()->count(),
            'appointments_today' => Appointment::query()->whereNull('cancelled_at')->whereDate('start', today())->count(),
            'month_cards' => (int) (clone $monthSales)->sum('cards_count'),
            'month_sales' => (float) (clone $monthSales)->sum('amount'),
            'commissions_due' => (float) Commission::query()->pending()->sum('amount'),
        ];
    }

    /** آخر البطاقات المدخلة، لعرضها بشكل البطاقة */
    private function latestCards(): array
    {
        return Subscription::query()
            ->with(['members', 'legacyProfile'])
            ->active()
            ->latest('id')
            ->limit(6)
            ->get()
            ->map(fn (Subscription $s) => [
                'number' => (string) ($s->legacyProfile?->card_number ?: $s->subscription_number),
                'name' => $s->members->firstWhere('relation', 'self')?->name ?: $s->legacyProfile?->name,
                'phone' => $s->phone_number ?: $s->legacyProfile?->phone_number,
                'address' => $s->address ?: $s->legacyProfile?->address,
                'validUntil' => $s->end_date?->toDateString(),
                'status' => $s->status,
                'family' => $s->members->where('relation', '!=', 'self')->pluck('name')->filter()->values()->all(),
            ])
            ->all();
    }

    /** Cards sold on each of the last 7 days, oldest first. */
    private function week(): array
    {
        $sold = Sale::query()
            ->completed()
            ->whereDate('sale_date', '>=', today()->subDays(6)->toDateString())
            ->get(['sale_date', 'cards_count'])
            ->groupBy(fn (Sale $sale) => $sale->sale_date->toDateString());

        return collect(range(6, 0))->map(function (int $back) use ($sold) {
            $date = Carbon::today()->subDays($back)->toDateString();

            return ['date' => $date, 'cards' => (int) ($sold->get($date)?->sum('cards_count') ?? 0)];
        })->all();
    }
}
