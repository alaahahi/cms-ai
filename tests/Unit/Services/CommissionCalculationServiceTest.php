<?php

namespace Tests\Unit\Services;

use App\Models\Card;
use App\Models\Commission;
use App\Models\CommissionPlan;
use App\Models\Sale;
use App\Models\SalesRep;
use App\Services\Sales\CommissionCalculationService;
use App\Services\Sales\SalesService;
use Tests\BaselineTestCase;

class CommissionCalculationServiceTest extends BaselineTestCase
{
    protected function seedHayatTiers(Card $card): CommissionPlan
    {
        $sales = app(SalesService::class);
        $plan = $sales->getOrCreateHayatPlan($card);
        $sales->savePlanTiers($plan, [
            ['max_cards' => 2, 'amount_per_card' => 15000],
            ['max_cards' => null, 'amount_per_card' => 20000],
        ]);

        return $plan->fresh('tiers');
    }

    public function test_tiered_commission_splits_across_bands()
    {
        $card = Card::factory()->create(['name_ar' => 'بطاقة الحياة', 'name_en' => 'Hayat']);
        $this->seedHayatTiers($card);

        $rep = SalesRep::factory()->create(['commission_rate' => 0]);

        $sale = app(SalesService::class)->recordSale([
            'sales_rep_id' => $rep->id,
            'card_id' => $card->id,
            'unit_price' => 100000,
            'amount' => 300000,
            'cards_count' => 3,
            'sale_date' => now()->toDateString(),
        ]);

        // 2 x 15000 + 1 x 20000 = 50000
        $this->assertEquals(50000, (float) $sale->commission->amount);
        $this->assertCount(2, $sale->commission->lines);
        $this->assertEquals(Commission::STATUS_PENDING, $sale->commission->status);
    }

    public function test_month_to_date_continues_into_higher_tier()
    {
        $card = Card::factory()->create(['name_ar' => 'بطاقة الحياة', 'name_en' => 'Hayat']);
        $this->seedHayatTiers($card);
        $rep = SalesRep::factory()->create();

        app(SalesService::class)->recordSale([
            'sales_rep_id' => $rep->id,
            'card_id' => $card->id,
            'unit_price' => 100000,
            'cards_count' => 2,
            'sale_date' => now()->toDateString(),
        ]);

        $second = app(SalesService::class)->recordSale([
            'sales_rep_id' => $rep->id,
            'card_id' => $card->id,
            'unit_price' => 100000,
            'cards_count' => 1,
            'sale_date' => now()->toDateString(),
        ]);

        $this->assertEquals(20000, (float) $second->commission->amount);
    }

    public function test_legacy_percentage_fallback_without_plan()
    {
        $rep = SalesRep::factory()->create(['commission_rate' => 10]);
        $sale = Sale::factory()->create([
            'sales_rep_id' => $rep->id,
            'amount' => 1000000,
            'card_id' => null,
        ]);

        $commission = app(CommissionCalculationService::class)->calculateForSale($sale->fresh('salesRep'), $rep);

        $this->assertEquals(10, (float) $commission->rate);
        $this->assertEquals(100000, (float) $commission->amount);
    }
}
