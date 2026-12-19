<?php

namespace Database\Seeders;

use App\Models\Card;
use App\Services\Subscription\LegacySubscriptionSyncService;
use Illuminate\Database\Seeder;

class FamilySubscriptionTypeSeeder extends Seeder
{
    public function run()
    {
        $card = Card::query()
            ->where('name_ar', 'عائلي')
            ->orWhere('name_en', 'Family')
            ->first();

        if (! $card) {
            $card = Card::create([
                'name_ar' => 'عائلي',
                'name_en' => 'Family',
                'day' => 365,
                'price' => 0,
                'currency' => 'IQD',
                'expir_date' => now()->addYears(10)->toDateString(),
                'show_on_app' => true,
                'description_ar' => 'اشتراك عائلي افتراضي',
                'description_en' => 'Default family subscription',
            ]);
        } else {
            $card->update([
                'name_ar' => 'عائلي',
                'name_en' => 'Family',
                'expir_date' => $card->expir_date && $card->expir_date->isFuture()
                    ? $card->expir_date
                    : now()->addYears(10)->toDateString(),
                'show_on_app' => true,
            ]);
        }

        app(LegacySubscriptionSyncService::class)->syncCard($card);
    }
}
