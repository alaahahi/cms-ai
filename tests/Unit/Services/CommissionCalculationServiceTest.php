<?php

namespace Tests\Unit\Services;

use App\Models\Commission;
use App\Models\SalesRep;
use App\Services\Sales\SalesService;
use Tests\BaselineTestCase;

class CommissionCalculationServiceTest extends BaselineTestCase
{
    private const TIERS = [['cards' => 3, 'amount' => 10000], ['cards' => null, 'amount' => 5000]];

    private function sell(SalesRep $rep, int $cards, ?string $date = null)
    {
        return app(SalesService::class)->recordSale([
            'sales_rep_id' => $rep->id,
            'cards_count' => $cards,
            'sale_date' => $date ?? now()->toDateString(),
        ]);
    }

    public function test_fixed_amounts_split_across_the_reps_own_tiers()
    {
        $rep = SalesRep::factory()->create(['commission_tiers' => self::TIERS]);

        $first = $this->sell($rep, 2);
        $second = $this->sell($rep, 3);

        $this->assertEquals(20000, (float) $first->commission->amount);
        // الثالثة 10000 ثم اثنتان × 5000
        $this->assertEquals(20000, (float) $second->commission->amount);
        $this->assertCount(2, $second->commission->lines);
    }

    public function test_count_restarts_each_month_and_each_rep_differs()
    {
        $rep = SalesRep::factory()->create(['commission_tiers' => self::TIERS]);
        $other = SalesRep::factory()->create(['commission_tiers' => [['cards' => null, 'amount' => 15000]]]);

        $this->sell($rep, 5, now()->subMonthNoOverflow()->toDateString());

        $this->assertEquals(30000, (float) $this->sell($rep, 3)->commission->amount);
        $this->assertEquals(60000, (float) $this->sell($other, 4)->commission->amount);
    }

    public function test_changing_tiers_recalculates_unpaid_commissions_only()
    {
        $rep = SalesRep::factory()->create(['commission_tiers' => null]);
        $paid = $this->sell($rep, 1);
        $paid->commission->update(['status' => Commission::STATUS_PAID]);
        $pending = $this->sell($rep, 1);
        $this->assertEquals(0, (float) $pending->commission->amount);

        app(SalesService::class)->updateRep($rep, ['commission_tiers' => self::TIERS]);

        $this->assertEquals(10000, (float) $pending->commission->fresh()->amount);
        $this->assertEquals(0, (float) $paid->commission->fresh()->amount);
    }
}
