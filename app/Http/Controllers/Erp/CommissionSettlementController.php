<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Services\Sales\SalesService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CommissionSettlementController extends Controller
{
    public function __construct(private SalesService $sales)
    {
    }

    public function index(Request $request)
    {
        $year = (int) $request->get('year', now()->year);
        $month = (int) $request->get('month', now()->month);

        return Inertia::render('Erp/Settlements/Index', [
            'rows' => $this->sales->monthlySettlementRows($year, $month),
            'filters' => [
                'year' => $year,
                'month' => $month,
            ],
        ]);
    }

    public function pay(Request $request)
    {
        $data = $request->validate([
            'sales_rep_id' => 'required|integer|exists:sales_reps,id',
            'year' => 'required|integer|min:2020|max:2100',
            'month' => 'required|integer|min:1|max:12',
        ]);

        $this->sales->markSettlementPaid(
            (int) $data['sales_rep_id'],
            (int) $data['year'],
            (int) $data['month'],
            $request->user()?->id
        );

        return back()->with('success', 'تم تعليم التسوية كمدفوعة');
    }
}
