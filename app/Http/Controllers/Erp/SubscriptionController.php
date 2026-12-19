<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\StoreSubscriptionRequest;
use App\Http\Requests\Erp\UpdateSubscriptionRequest;
use App\Models\Profile;
use App\Models\Subscription;
use App\Services\Appointment\ErpAppointmentService;
use App\Services\Subscription\SubscriptionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class SubscriptionController extends Controller
{
    public function __construct(private SubscriptionService $subscriptions)
    {
    }

    public function index(Request $request)
    {
        $trashed = $request->boolean('trashed');

        return Inertia::render('Erp/Subscriptions/Index', [
            'subscriptions' => $this->subscriptions->listAll(
                $request->get('status'),
                $request->get('q'),
                200,
                $trashed
            ),
            'types' => $this->subscriptions->listActiveTypes(),
            'filters' => [
                'status' => $request->get('status'),
                'q' => $request->get('q'),
                'trashed' => $trashed,
            ],
            'statusOptions' => [
                Subscription::STATUS_PENDING,
                Subscription::STATUS_ACTIVE,
                Subscription::STATUS_EXPIRED,
                Subscription::STATUS_CANCELLED,
            ],
            'bookingDoctors' => config('erp_doctors', []),
            'bookingSlots' => ErpAppointmentService::timeSlots(),
        ]);
    }

    public function checkCardNumber(Request $request)
    {
        $cardNumber = trim((string) $request->query('card_number', ''));
        $excludeId = $request->query('exclude_id');

        if ($cardNumber === '') {
            return response()->json([
                'available' => false,
                'message' => 'رقم البطاقة مطلوب',
            ]);
        }

        if (mb_strlen($cardNumber) > 100) {
            return response()->json([
                'available' => false,
                'message' => 'رقم البطاقة طويل جداً',
            ]);
        }

        if (! preg_match('/^[A-Za-z0-9\-_]+$/', $cardNumber)) {
            return response()->json([
                'available' => false,
                'message' => 'رقم البطاقة يجب أن يحتوي على أرقام أو حروف إنجليزية فقط',
            ]);
        }

        // Uniqueness only against non-cancelled subscriptions / active profiles.
        $profileQuery = Profile::query()
            ->where('card_number', $cardNumber)
            ->where(function ($q) {
                $q->whereNull('results')->orWhere('results', '!=', 2);
            });

        $subQuery = Subscription::query()
            ->where('subscription_number', $cardNumber)
            ->where('status', '!=', Subscription::STATUS_CANCELLED);

        if ($excludeId) {
            $subscription = Subscription::find($excludeId);
            if ($subscription?->legacy_profile_id) {
                $profileQuery->where('id', '!=', $subscription->legacy_profile_id);
            }
            $subQuery->where('id', '!=', $excludeId);
        }

        $exists = $profileQuery->exists() || $subQuery->exists();

        return response()->json([
            'available' => ! $exists,
            'message' => $exists ? 'رقم البطاقة مستخدم مسبقاً' : null,
        ]);
    }

    public function store(StoreSubscriptionRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['results'] = 1;
        $data['created'] = now()->format('Y-m-d');
        $data['source'] = $data['source'] ?? 'erp';
        // Always use family type; UI field is hidden
        $data['card_id'] = $this->subscriptions->defaultFamilyCardId();

        $profile = $this->subscriptions->createFromLegacyPayload($data);
        $subscription = $this->subscriptions->findByCardNumber($profile->card_number);

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم إنشاء الاشتراك #'.($subscription->subscription_number ?? $profile->card_number));
    }

    public function update(UpdateSubscriptionRequest $request, int $id)
    {
        $subscription = $this->subscriptions->find($id);
        abort_unless($subscription instanceof Subscription, 404);

        $this->subscriptions->updateFromPayload($subscription, $request->validated());

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم تحديث الاشتراك');
    }

    public function show(int $id)
    {
        // Details are shown in a modal on the index page; keep route for deep links.
        return redirect()->route('erp.subscriptions.index', ['highlight' => $id]);
    }

    public function destroy(Request $request, int $id)
    {
        $subscription = Subscription::query()->findOrFail($id);
        $this->subscriptions->softDelete($subscription, $request->user()?->id);

        Log::info('ERP subscription deleted', [
            'subscription_id' => $id,
            'subscription_number' => $subscription->subscription_number,
            'deleted_by' => $request->user()?->id,
        ]);

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم حذف الاشتراك');
    }

    public function restore(int $id)
    {
        $subscription = Subscription::onlyTrashed()->findOrFail($id);
        $this->subscriptions->restore($subscription);

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم استعادة الاشتراك');
    }
}
