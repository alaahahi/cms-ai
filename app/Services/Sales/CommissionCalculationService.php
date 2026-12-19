<?php

namespace App\Services\Sales;

use App\Models\Commission;
use App\Models\CommissionLine;
use App\Models\Sale;
use App\Models\SalesRep;
use App\Services\BaseService;

/**
 * عمولة المندوب: مبلغ ثابت لكل بطاقة حسب مراحله الخاصة، والعدّ يبدأ من جديد كل شهر.
 */
class CommissionCalculationService extends BaseService
{
    public function calculateForSale(Sale $sale, ?SalesRep $rep = null): Commission
    {
        $rep = $rep ?: $sale->salesRep;
        $lines = $this->allocate(
            $this->cardsBefore($sale),
            max(1, (int) ($sale->cards_count ?: 1)),
            $rep?->commission_tiers ?: []
        );

        $commission = Commission::updateOrCreate(
            ['sale_id' => $sale->id],
            [
                'sales_rep_id' => $sale->sales_rep_id,
                'rate' => 0,
                'amount' => round(array_sum(array_column($lines, 'line_total')), 2),
            ]
        );

        CommissionLine::where('commission_id', $commission->id)->delete();
        foreach ($lines as $line) {
            CommissionLine::create(['commission_id' => $commission->id] + $line);
        }

        return $commission->fresh('lines');
    }

    /** بطاقات المندوب المسجلة قبل هذا البيع في نفس الشهر (بترتيب التسجيل) */
    public function cardsBefore(Sale $sale): int
    {
        $date = $sale->sale_date ?? now();

        return (int) Sale::query()
            ->completed()
            ->where('sales_rep_id', $sale->sales_rep_id)
            ->whereYear('sale_date', $date->year)
            ->whereMonth('sale_date', $date->month)
            ->where('id', '<', $sale->id)
            ->sum('cards_count');
    }

    /**
     * كل بطاقة تأخذ سعر المرحلة التي تقع فيها؛ المرحلة الأخيرة تغطي كل ما بعدها.
     *
     * @param  array<int, array{cards:?int, amount:float|int}>  $tiers
     * @return array<int, array{cards_count:int, amount_per_card:float, line_total:float}>
     */
    public function allocate(int $priorCards, int $newCards, array $tiers): array
    {
        $lines = [];
        $start = 0;
        $end = $priorCards + $newCards;
        $tiers = array_values($tiers);

        foreach ($tiers as $index => $tier) {
            $isLast = $index === count($tiers) - 1;
            $stop = $isLast ? $end : $start + (int) $tier['cards'];
            $count = min($stop, $end) - max($start, $priorCards);

            if ($count > 0) {
                $lines[] = [
                    'cards_count' => $count,
                    'amount_per_card' => (float) $tier['amount'],
                    'line_total' => round($count * (float) $tier['amount'], 2),
                ];
            }
            $start = $stop;
        }

        return $lines;
    }

    /** يعيد حساب العمولات غير المدفوعة للمندوب بعد تعديل مراحله */
    public function recalculatePending(SalesRep $rep, bool $allMonths): void
    {
        Sale::query()
            ->completed()
            ->where('sales_rep_id', $rep->id)
            ->when(! $allMonths, fn ($q) => $q->whereDate('sale_date', '>=', now()->startOfMonth()->toDateString()))
            ->whereDoesntHave('commission', fn ($q) => $q->where('status', Commission::STATUS_PAID))
            ->orderBy('id')
            ->get()
            ->each(fn (Sale $sale) => $this->calculateForSale($sale, $rep));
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
}
