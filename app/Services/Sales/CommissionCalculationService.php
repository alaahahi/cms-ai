<?php

namespace App\Services\Sales;

use App\Models\Commission;
use App\Models\CommissionLine;
use App\Models\CommissionPlan;
use App\Models\CommissionTier;
use App\Models\Sale;
use App\Models\SalesRep;
use App\Services\BaseService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

class CommissionCalculationService extends BaseService
{
    public function calculateForSale(Sale $sale, ?SalesRep $rep = null): Commission
    {
        $rep = $rep ?: $sale->salesRep;
        $cardsCount = max(1, (int) ($sale->cards_count ?: 1));

        $plan = $this->resolvePlan($sale->card_id);
        $tiers = $plan ? $plan->tiers()->orderBy('sort_order')->get() : collect();

        if ($tiers->isNotEmpty()) {
            $priorCount = $this->monthToDateCards(
                (int) $sale->sales_rep_id,
                $sale->card_id ? (int) $sale->card_id : null,
                $sale->sale_date?->toDateString() ?? now()->toDateString(),
                $sale->id
            );

            $allocation = $this->allocateAcrossTiers($priorCount, $cardsCount, $tiers);
            $total = collect($allocation)->sum('line_total');

            $commission = Commission::updateOrCreate(
                ['sale_id' => $sale->id],
                [
                    'sales_rep_id' => $sale->sales_rep_id,
                    'rate' => 0,
                    'amount' => round($total, 2),
                    'status' => Commission::STATUS_PENDING,
                ]
            );

            $this->syncLines($commission, $allocation);

            return $commission->fresh('lines');
        }

        // Legacy fallback: percentage of sale amount
        $rate = (float) ($rep?->commission_rate ?? 0);
        $amount = round(((float) $sale->amount) * ($rate / 100), 2);

        $commission = Commission::updateOrCreate(
            ['sale_id' => $sale->id],
            [
                'sales_rep_id' => $sale->sales_rep_id,
                'rate' => $rate,
                'amount' => $amount,
                'status' => Commission::STATUS_PENDING,
            ]
        );

        if (Schema::hasTable('commission_lines')) {
            CommissionLine::where('commission_id', $commission->id)->delete();
        }

        return $commission;
    }

    public function monthToDateCards(int $salesRepId, ?int $cardId, string $saleDate, ?int $excludeSaleId = null): int
    {
        $query = Sale::query()
            ->completed()
            ->where('sales_rep_id', $salesRepId)
            ->whereYear('sale_date', (int) date('Y', strtotime($saleDate)))
            ->whereMonth('sale_date', (int) date('n', strtotime($saleDate)))
            ->whereDate('sale_date', '<=', $saleDate);

        if ($cardId) {
            $query->where('card_id', $cardId);
        }

        if ($excludeSaleId) {
            $query->where('id', '!=', $excludeSaleId);
        }

        return (int) $query->sum('cards_count');
    }

    /**
     * @return array<int, array{commission_tier_id:int|null,cards_count:int,amount_per_card:float,line_total:float}>
     */
    public function allocateAcrossTiers(int $priorCount, int $newCards, Collection $tiers): array
    {
        $buckets = [];

        for ($i = 0; $i < $newCards; $i++) {
            $tier = $this->tierForPosition($priorCount + $i, $tiers);
            $tierId = $tier?->id;
            $key = $tierId ?? 'none';
            $amount = (float) ($tier?->amount_per_card ?? 0);

            if (! isset($buckets[$key])) {
                $buckets[$key] = [
                    'commission_tier_id' => $tierId,
                    'cards_count' => 0,
                    'amount_per_card' => $amount,
                    'line_total' => 0.0,
                ];
            }

            $buckets[$key]['cards_count']++;
            $buckets[$key]['line_total'] = round(
                $buckets[$key]['cards_count'] * $buckets[$key]['amount_per_card'],
                2
            );
        }

        return array_values($buckets);
    }

    public function tierForPosition(int $zeroBasedIndex, Collection $tiers): ?CommissionTier
    {
        $offset = 0;

        foreach ($tiers as $tier) {
            /** @var CommissionTier $tier */
            if ($tier->max_cards === null) {
                return $tier;
            }

            $size = (int) $tier->max_cards;
            if ($zeroBasedIndex < $offset + $size) {
                return $tier;
            }

            $offset += $size;
        }

        return $tiers->last();
    }

    public function resolvePlan(?int $cardId): ?CommissionPlan
    {
        if (! Schema::hasTable('commission_plans')) {
            return null;
        }

        if ($cardId) {
            $plan = CommissionPlan::query()
                ->active()
                ->forCard($cardId)
                ->where('period', CommissionPlan::PERIOD_MONTHLY)
                ->with('tiers')
                ->first();

            if ($plan) {
                return $plan;
            }
        }

        return CommissionPlan::query()
            ->active()
            ->where('period', CommissionPlan::PERIOD_MONTHLY)
            ->whereNull('card_id')
            ->with('tiers')
            ->first();
    }

    public function markPaid(Commission $commission): Commission
    {
        $commission->update([
            'status' => Commission::STATUS_PAID,
            'paid_at' => now(),
        ]);

        return $commission->fresh();
    }

    public function pendingTotalForRep(int $salesRepId): float
    {
        return (float) Commission::pending()->where('sales_rep_id', $salesRepId)->sum('amount');
    }

    protected function syncLines(Commission $commission, array $allocation): void
    {
        if (! Schema::hasTable('commission_lines')) {
            return;
        }

        CommissionLine::where('commission_id', $commission->id)->delete();

        foreach ($allocation as $line) {
            CommissionLine::create([
                'commission_id' => $commission->id,
                'commission_tier_id' => $line['commission_tier_id'],
                'cards_count' => $line['cards_count'],
                'amount_per_card' => $line['amount_per_card'],
                'line_total' => $line['line_total'],
            ]);
        }
    }
}
