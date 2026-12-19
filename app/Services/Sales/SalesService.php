<?php

namespace App\Services\Sales;

use App\Models\AppSettings;
use App\Models\Card;
use App\Models\Commission;
use App\Models\CommissionPlan;
use App\Models\CommissionSettlement;
use App\Models\CommissionTier;
use App\Models\Sale;
use App\Models\SalesRep;
use App\Models\Subscription;
use App\Models\Target;
use App\Models\User;
use App\Models\UserType;
use App\Services\BaseService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class SalesService extends BaseService
{
    public function __construct(
        private LegacySalesSyncService $sync,
        private CommissionCalculationService $commissions
    ) {
    }

    public function listReps(bool $activeOnly = true): Collection
    {
        $query = SalesRep::with('user')->orderBy('id');

        if ($activeOnly) {
            $query->active();
        }

        $reps = $query->get();
        if ($reps->isNotEmpty()) {
            return $reps;
        }

        $this->sync->syncAll();

        $query = SalesRep::with('user')->orderBy('id');
        if ($activeOnly) {
            $query->active();
        }

        return $query->get();
    }

    public function findRep(int $id): ?SalesRep
    {
        return SalesRep::with(['user', 'targets', 'commissions'])->find($id);
    }

    public function createRep(array $data): SalesRep
    {
        return $this->transaction(function () use ($data) {
            $typeId = UserType::query()->where('name', 'seles')->value('id')
                ?? UserType::query()->where('name', 'sales_rep')->value('id');

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone_number' => $data['phone_number'] ?? null,
                'password' => Hash::make($data['password']),
                'type_id' => $typeId,
                'percentage' => 0,
            ]);

            return SalesRep::create([
                'user_id' => $user->id,
                'code' => $data['code'] ?? ('SR-'.$user->id),
                'commission_rate' => 0,
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
            ])->load('user');
        });
    }

    public function updateRep(SalesRep $rep, array $data): SalesRep
    {
        return $this->transaction(function () use ($rep, $data) {
            $userData = [];
            if (isset($data['name'])) {
                $userData['name'] = $data['name'];
            }
            if (isset($data['email'])) {
                $userData['email'] = $data['email'];
            }
            if (array_key_exists('phone_number', $data)) {
                $userData['phone_number'] = $data['phone_number'];
            }
            if (! empty($data['password'])) {
                $userData['password'] = Hash::make($data['password']);
            }
            if ($userData) {
                $rep->user->update($userData);
            }

            $rep->update([
                'code' => $data['code'] ?? $rep->code,
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $rep->is_active,
            ]);

            return $rep->fresh('user');
        });
    }

    public function recordSale(array $data): Sale
    {
        return $this->transaction(function () use ($data) {
            $rep = SalesRep::findOrFail($data['sales_rep_id']);
            $cardsCount = max(1, (int) ($data['cards_count'] ?? 1));
            $unitPrice = AppSettings::cardPrice();
            $amount = round($unitPrice * $cardsCount, 2);

            $sale = Sale::create([
                'sales_rep_id' => $rep->id,
                'subscription_id' => $data['subscription_id'] ?? null,
                'legacy_profile_id' => $data['legacy_profile_id'] ?? null,
                'subscription_type_id' => $data['subscription_type_id'] ?? null,
                'card_id' => $data['card_id'] ?? null,
                'amount' => $amount,
                'unit_price' => $unitPrice,
                'cards_count' => $cardsCount,
                'sale_date' => $data['sale_date'] ?? now()->toDateString(),
                'status' => Sale::STATUS_COMPLETED,
                'notes' => $data['notes'] ?? null,
            ]);

            $this->commissions->calculateForSale($sale->fresh(['salesRep', 'card']), $rep);
            $this->sync->bumpTarget($rep, $sale);

            return $sale->fresh(['salesRep.user', 'commission.lines', 'card']);
        });
    }

    public function ensureRepForUser(User $user): SalesRep
    {
        return $this->sync->syncSalesRep($user);
    }

    /**
     * @return Collection|LengthAwarePaginator
     */
    public function listSales(?int $salesRepId = null, ?string $from = null, ?string $to = null, ?int $perPage = null)
    {
        $query = Sale::with(['salesRep.user', 'commission.lines', 'card'])->orderByDesc('sale_date')->orderByDesc('id');

        if ($salesRepId) {
            $query->where('sales_rep_id', $salesRepId);
        }
        if ($from) {
            $query->whereDate('sale_date', '>=', $from);
        }
        if ($to) {
            $query->whereDate('sale_date', '<=', $to);
        }

        if ($perPage !== null && $perPage > 0) {
            return $query->paginate($perPage)->withQueryString();
        }

        return $query->get();
    }

    public function setTarget(int $salesRepId, int $year, int $month, float $targetAmount, int $targetCards = 0): Target
    {
        return Target::updateOrCreate(
            [
                'sales_rep_id' => $salesRepId,
                'year' => $year,
                'month' => $month,
            ],
            [
                'target_amount' => $targetAmount,
                'target_cards' => $targetCards,
            ]
        );
    }

    public function linkSubscriptionSale(Subscription $subscription, int $salesRepUserId, float $amount = 0): Sale
    {
        $rep = $this->ensureRepForUser(User::findOrFail($salesRepUserId));

        return $this->recordSale([
            'sales_rep_id' => $rep->id,
            'subscription_id' => $subscription->id,
            'legacy_profile_id' => $subscription->legacy_profile_id,
            'subscription_type_id' => $subscription->subscription_type_id,
            'amount' => $amount,
            'cards_count' => 1,
            'sale_date' => optional($subscription->start_date)->toDateString() ?? now()->toDateString(),
            'notes' => 'Linked to subscription #'.$subscription->id,
        ]);
    }

    public function defaultHayatCard(): ?Card
    {
        return Card::query()
            ->where(function ($q) {
                $q->where('name_ar', 'like', '%الحياة%')
                    ->orWhere('name_en', 'like', '%Hayat%')
                    ->orWhere('name_ar', 'عائلي')
                    ->orWhere('name_en', 'Family');
            })
            ->orderBy('id')
            ->first();
    }

    public function getOrCreateHayatPlan(?Card $card = null): CommissionPlan
    {
        $card = $card ?: $this->defaultHayatCard();

        $plan = CommissionPlan::query()
            ->when($card, fn ($q) => $q->where('card_id', $card->id))
            ->where('period', CommissionPlan::PERIOD_MONTHLY)
            ->first();

        if ($plan) {
            return $plan->load('tiers');
        }

        return CommissionPlan::create([
            'card_id' => $card?->id,
            'name' => 'عمولة بطاقة الحياة',
            'period' => CommissionPlan::PERIOD_MONTHLY,
            'is_active' => true,
        ])->load('tiers');
    }

    /**
     * @param  array<int, array{max_cards:?int,amount_per_card:float|int}>  $tiers
     */
    public function savePlanTiers(CommissionPlan $plan, array $tiers): CommissionPlan
    {
        return $this->transaction(function () use ($plan, $tiers) {
            if (count($tiers) < 1) {
                throw ValidationException::withMessages([
                    'tiers' => 'يجب إضافة شريحة واحدة على الأقل',
                ]);
            }

            foreach ($tiers as $index => $tier) {
                $isLast = $index === count($tiers) - 1;
                $max = $tier['max_cards'] ?? null;

                if (! $isLast && ($max === null || (int) $max < 1)) {
                    throw ValidationException::withMessages([
                        'tiers' => 'كل الشرائح ما عدا الأخيرة يجب أن تحدد عدد بطاقات أكبر من صفر',
                    ]);
                }

                if ((float) ($tier['amount_per_card'] ?? 0) <= 0) {
                    throw ValidationException::withMessages([
                        'tiers' => 'مبلغ العمولة لكل بطاقة يجب أن يكون أكبر من صفر',
                    ]);
                }
            }

            CommissionTier::where('commission_plan_id', $plan->id)->delete();

            foreach (array_values($tiers) as $i => $tier) {
                CommissionTier::create([
                    'commission_plan_id' => $plan->id,
                    'sort_order' => $i + 1,
                    'max_cards' => isset($tier['max_cards']) && $tier['max_cards'] !== '' && $tier['max_cards'] !== null
                        ? (int) $tier['max_cards']
                        : null,
                    'amount_per_card' => (float) $tier['amount_per_card'],
                ]);
            }

            $plan->update(['is_active' => true]);

            return $plan->fresh('tiers');
        });
    }

    public function monthlySettlementRows(int $year, int $month): Collection
    {
        $reps = SalesRep::with('user')->orderBy('id')->get();

        return $reps->map(function (SalesRep $rep) use ($year, $month) {
            $salesQuery = Sale::query()
                ->completed()
                ->where('sales_rep_id', $rep->id)
                ->whereYear('sale_date', $year)
                ->whereMonth('sale_date', $month);

            $cardsSold = (int) (clone $salesQuery)->sum('cards_count');
            $salesTotal = (float) (clone $salesQuery)->sum('amount');

            $saleIds = (clone $salesQuery)->pluck('id');
            $commissionTotal = (float) Commission::query()
                ->where('sales_rep_id', $rep->id)
                ->whereIn('sale_id', $saleIds)
                ->sum('amount');

            $settlement = CommissionSettlement::query()
                ->where('sales_rep_id', $rep->id)
                ->where('year', $year)
                ->where('month', $month)
                ->first();

            return [
                'sales_rep_id' => $rep->id,
                'rep_name' => $rep->user?->name,
                'rep_code' => $rep->code,
                'cards_sold' => $cardsSold,
                'sales_total' => $salesTotal,
                'commission_total' => $commissionTotal,
                'status' => $settlement?->status ?? CommissionSettlement::STATUS_PENDING,
                'paid_at' => $settlement?->paid_at,
                'settlement_id' => $settlement?->id,
            ];
        })->values();
    }

    public function markSettlementPaid(int $salesRepId, int $year, int $month, ?int $paidBy = null): CommissionSettlement
    {
        return $this->transaction(function () use ($salesRepId, $year, $month, $paidBy) {
            $rows = $this->monthlySettlementRows($year, $month);
            $row = $rows->firstWhere('sales_rep_id', $salesRepId);

            $settlement = CommissionSettlement::updateOrCreate(
                [
                    'sales_rep_id' => $salesRepId,
                    'year' => $year,
                    'month' => $month,
                ],
                [
                    'cards_sold' => (int) ($row['cards_sold'] ?? 0),
                    'sales_total' => (float) ($row['sales_total'] ?? 0),
                    'commission_total' => (float) ($row['commission_total'] ?? 0),
                    'status' => CommissionSettlement::STATUS_PAID,
                    'paid_at' => now(),
                    'paid_by' => $paidBy,
                ]
            );

            $saleIds = Sale::query()
                ->completed()
                ->where('sales_rep_id', $salesRepId)
                ->whereYear('sale_date', $year)
                ->whereMonth('sale_date', $month)
                ->pluck('id');

            Commission::query()
                ->where('sales_rep_id', $salesRepId)
                ->whereIn('sale_id', $saleIds)
                ->where('status', Commission::STATUS_PENDING)
                ->update([
                    'status' => Commission::STATUS_PAID,
                    'paid_at' => now(),
                ]);

            return $settlement->fresh('salesRep.user');
        });
    }
}
