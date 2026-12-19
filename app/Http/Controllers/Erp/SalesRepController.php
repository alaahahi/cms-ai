<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\Concerns\CommissionTierRules;
use App\Http\Requests\Erp\StoreSalesRepRequest;
use App\Services\Sales\SalesService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SalesRepController extends Controller
{
    public function __construct(private SalesService $sales)
    {
    }

    public function index()
    {
        return Inertia::render('Erp/SalesReps/Index', [
            // User hides email by default; this screen lists and edits it.
            'reps' => $this->sales->listReps(false)->each(fn ($rep) => $rep->user?->makeVisible('email')),
        ]);
    }

    public function store(StoreSalesRepRequest $request)
    {
        $data = $request->validated();
        $data['commission_tiers'] = CommissionTierRules::normalize($data['commission_tiers']);
        $this->sales->createRep($data);

        return redirect()
            ->route('erp.sales-reps.index')
            ->with('success', 'تم تسجيل المندوب');
    }

    public function update(Request $request, int $id)
    {
        $rep = $this->sales->findRep($id);
        abort_unless($rep, 404);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email,'.$rep->user_id,
            'phone_number' => 'nullable|string|max:30',
            'password' => 'nullable|string|min:6|max:100',
            'code' => 'nullable|string|max:50|unique:sales_reps,code,'.$rep->id,
            'is_active' => 'nullable|boolean',
        ] + CommissionTierRules::rules());
        $data['commission_tiers'] = CommissionTierRules::normalize($data['commission_tiers']);

        $this->sales->updateRep($rep, $data);

        return back()->with('success', 'تم تحديث المندوب');
    }
}
