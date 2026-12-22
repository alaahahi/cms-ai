<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Services\Subscription\ContractService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SubscriptionContractController extends Controller
{
    public function __construct(private ContractService $contracts)
    {
    }

    /** رفع عقد لبطاقة موجودة (أو استبداله) */
    public function store(Request $request, int $id)
    {
        $subscription = Subscription::findOrFail($id);
        $request->validate(
            ['contract' => ['required', 'file', 'mimes:'.ContractService::MIMES, 'max:'.ContractService::MAX_KB]],
            self::messages(),
            ['contract' => 'العقد']
        );
        $this->contracts->attach($subscription, $request->file('contract'), $request->user()->id);

        return back()->with('success', 'تم رفع عقد البطاقة');
    }

    /** عرض الملف للمستخدمين المسجّلين فقط */
    public function show(int $id)
    {
        $document = Subscription::withTrashed()->findOrFail($id)->contract;
        abort_unless($document && Storage::disk(ContractService::DISK)->exists($document->path), 404);

        return response()->file(Storage::disk(ContractService::DISK)->path($document->path), [
            'Content-Type' => $document->mime ?: 'application/octet-stream',
            'Content-Disposition' => 'inline; filename="contract.'.pathinfo($document->path, PATHINFO_EXTENSION).'"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function destroy(int $id)
    {
        $removed = $this->contracts->remove(Subscription::withTrashed()->findOrFail($id));

        return back()->with('success', $removed ? 'تم حذف العقد' : 'لا يوجد عقد لهذه البطاقة');
    }

    public static function messages(): array
    {
        return [
            'contract.mimes' => 'العقد يجب أن يكون PDF أو صورة (JPG / PNG)',
            'contract.max' => 'حجم العقد أكبر من 10 ميغابايت',
            'contract.uploaded' => 'تعذر رفع الملف، ربما حجمه أكبر من المسموح في الخادم',
            'contract.required' => 'اختر ملف العقد',
        ];
    }
}
