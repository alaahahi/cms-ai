<?php

namespace Database\Seeders;

use App\Models\Card;
use App\Services\Sales\SalesService;
use Illuminate\Database\Seeder;

class HayatCommissionPlanSeeder extends Seeder
{
    public function run()
    {
        $card = Card::query()
            ->where('name_ar', 'like', '%الحياة%')
            ->orWhere('name_en', 'like', '%Hayat%')
            ->first();

        if (! $card) {
            $card = Card::query()
                ->where('name_ar', 'عائلي')
                ->orWhere('name_en', 'Family')
                ->first();
        }

        if (! $card) {
            $card = Card::create([
                'name_ar' => 'بطاقة الحياة',
                'name_en' => 'Hayat Card',
                'day' => 365,
                'price' => 0,
                'currency' => 'IQD',
                'expir_date' => now()->addYears(10)->toDateString(),
                'show_on_app' => true,
                'description_ar' => 'بطاقة الحياة — عمولة المندوبين',
                'description_en' => 'Hayat card — sales rep commissions',
            ]);
        } else {
            if (! str_contains((string) $card->name_ar, 'الحياة')) {
                $card->update([
                    'name_ar' => 'بطاقة الحياة',
                    'name_en' => $card->name_en ?: 'Hayat Card',
                ]);
            }
        }

        $sales = app(SalesService::class);
        $plan = $sales->getOrCreateHayatPlan($card);

        if ($plan->tiers()->count() === 0) {
            $sales->savePlanTiers($plan, [
                ['max_cards' => 2, 'amount_per_card' => 15000],
                ['max_cards' => null, 'amount_per_card' => 20000],
            ]);
        }
    }
}
