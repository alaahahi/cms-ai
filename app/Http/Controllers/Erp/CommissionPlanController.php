<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\UpdateCommissionTiersRequest;
use App\Services\Sales\SalesService;
use Inertia\Inertia;

class CommissionPlanController extends Controller
{
    public function __construct(private SalesService $sales)
    {
    }

    public function edit()
    {
        $card = $this->sales->defaultHayatCard();
        $plan = $this->sales->getOrCreateHayatPlan($card);

        return Inertia::render('Erp/CommissionTiers/Index', [
            'plan' => $plan->load('tiers', 'card'),
            'card' => $card,
        ]);
    }

    public function update(UpdateCommissionTiersRequest $request)
    {
        $card = $this->sales->defaultHayatCard();
        $plan = $this->sales->getOrCreateHayatPlan($card);
        $this->sales->savePlanTiers($plan, $request->validated('tiers'));

        return back()->with('success', 'تم حفظ شرائح العمولة');
    }
}
