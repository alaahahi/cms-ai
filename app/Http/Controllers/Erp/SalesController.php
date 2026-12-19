<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\StoreSaleRequest;
use App\Models\AppSettings;
use App\Models\Card;
use App\Services\Sales\SalesService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SalesController extends Controller
{
    public function __construct(private SalesService $sales)
    {
    }

    public function index(Request $request)
    {
        $defaultCard = $this->sales->defaultHayatCard();
        $perPage = min(max((int) $request->get('per_page', 15), 5), 50);

        return Inertia::render('Erp/Sales/Index', [
            'reps' => $this->sales->listReps(true),
            'sales' => $this->sales->listSales(
                $request->filled('sales_rep_id') ? (int) $request->sales_rep_id : null,
                $request->get('from'),
                $request->get('to'),
                $perPage
            ),
            'cards' => Card::query()->orderBy('name_ar')->get(['id', 'name_ar', 'name_en', 'price']),
            'defaultCardId' => $defaultCard?->id,
            'cardPrice' => AppSettings::cardPrice(),
            'filters' => [
                'sales_rep_id' => $request->get('sales_rep_id'),
                'from' => $request->get('from'),
                'to' => $request->get('to'),
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreSaleRequest $request)
    {
        $data = $request->validated();
        if (empty($data['card_id'])) {
            $data['card_id'] = $this->sales->defaultHayatCard()?->id;
        }

        $this->sales->recordSale($data);

        return redirect()
            ->route('erp.sales.index')
            ->with('success', 'تم تسجيل البيع اليومي');
    }
}
