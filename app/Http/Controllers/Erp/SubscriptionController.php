<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\StoreSubscriptionRequest;
use App\Http\Requests\Erp\UpdateSubscriptionRequest;
use App\Models\Profile;
use App\Models\Subscription;
use App\Services\WhatsApp\WhatsAppService;
use App\Models\AppSettings;
use App\Support\CardNumber;
use App\Services\Appointment\ErpAppointmentService;
use App\Services\Subscription\ContractService;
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
            'cardExpiry' => AppSettings::cardExpiry(),
            'recentAddresses' => $this->subscriptions->recentAddresses(),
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
        $cardNumber = CardNumber::normalize($request->query('card_number', ''));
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

        if (! preg_match('/^[0-9]+$/', $cardNumber) && ! ($excludeId && Subscription::whereKey($excludeId)->where('subscription_number', $cardNumber)->exists())) {
            return response()->json([
                'available' => false,
                'message' => 'رقم البطاقة أرقام فقط',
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

        $profile = $profileQuery->first();
        $taken = $subQuery->with('members')->first();
        $exists = $profile || $taken;

        return response()->json([
            'available' => ! $exists,
            'message' => $exists ? 'رقم البطاقة مستخدم مسبقاً' : null,
            'holder' => $exists ? [
                'name' => $profile?->name ?: $taken?->members->firstWhere('relation', 'self')?->name,
                'phone' => $profile?->phone_number ?: $taken?->phone_number,
                'address' => $profile?->address ?: $taken?->address,
                'date' => $taken?->start_date?->format('Y-m-d') ?? $profile?->created_at?->format('Y-m-d'),
            ] : null,
        ]);
    }

    public function store(StoreSubscriptionRequest $request)
    {
        $data = $request->validated();
        unset($data['contract']);
        $data['user_id'] = $request->user()->id;
        $data['results'] = 1;
        $data['created'] = $data['card_date'] ?? today()->toDateString();
        $data['source'] = $data['source'] ?? 'erp';
        // Always use family type; UI field is hidden
        $data['card_id'] = $this->subscriptions->defaultFamilyCardId();

        $profile = $this->subscriptions->createFromLegacyPayload($data);
        $subscription = $this->subscriptions->findByCardNumber($profile->card_number);
        // تاريخ البطاقة هو تاريخ الشراء، والصلاحية موحّدة من الإعدادات
        $subscription?->update(['purchase_date' => $data['card_date'] ?? today()->toDateString(), 'end_date' => AppSettings::cardExpiry()]);

        if ($subscription && $request->hasFile('contract')) {
            app(ContractService::class)->attach($subscription, $request->file('contract'), $request->user()->id);
        }

        $number = $subscription->subscription_number ?? $profile->card_number;
        $wa = $request->boolean('send_wa')
            ? app(WhatsAppService::class)->send('card', $profile->phone_number, ['name' => $profile->name, 'card' => $number], $request->input('wa_message'), 'hayat-card-'.$profile->id)
            : null;

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم إدخال البطاقة #'.$number.($wa ? ' — '.$wa : ''));
    }

    public function update(UpdateSubscriptionRequest $request, int $id)
    {
        $subscription = $this->subscriptions->find($id);
        abort_unless($subscription instanceof Subscription, 404);

        $data = $request->validated();
        unset($data['contract']);
        $this->subscriptions->updateFromPayload($subscription, $data);
        if (! empty($data['card_date'])) {
            $subscription->refresh()->update(['purchase_date' => $data['card_date']]);
        }

        if ($request->hasFile('contract')) {
            app(ContractService::class)->attach($subscription, $request->file('contract'), $request->user()->id);
        }

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم تحديث البطاقة');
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
            ->with('success', 'تم حذف البطاقة');
    }

    public function restore(int $id)
    {
        $subscription = Subscription::onlyTrashed()->findOrFail($id);
        $this->subscriptions->restore($subscription);

        return redirect()
            ->route('erp.subscriptions.index')
            ->with('success', 'تم استعادة البطاقة');
    }
}
