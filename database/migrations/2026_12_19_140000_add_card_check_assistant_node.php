<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up()
    {
        DB::table('assistant_nodes')->insert([
            'kind' => 'card_check', 'label' => 'تحقق من بطاقتي', 'sort_order' => 0, 'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function down()
    {
        DB::table('assistant_nodes')->where('kind', 'card_check')->delete();
    }
};
