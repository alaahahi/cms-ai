<?php

namespace Database\Seeders;

use App\Models\AppSettings;
use Illuminate\Database\Seeder;

class CardPriceSettingSeeder extends Seeder
{
    public function run()
    {
        AppSettings::updateOrCreate(
            ['key' => AppSettings::KEY_CARD_PRICE],
            [
                'value' => '75',
                'type' => 'number',
                'description' => 'سعر بطاقة الحياة (IQD)',
            ]
        );
    }
}
