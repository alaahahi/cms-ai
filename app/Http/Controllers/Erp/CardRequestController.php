<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\PendingRequest;
use Inertia\Inertia;

class CardRequestController extends Controller
{
    public function index()
    {
        return Inertia::render('Erp/Assistant/Requests', [
            'requests' => PendingRequest::orderByDesc('id')->paginate(25),
        ]);
    }

    public function destroy(int $id)
    {
        PendingRequest::findOrFail($id)->delete();

        return back()->with('success', 'تم حذف الطلب');
    }
}
