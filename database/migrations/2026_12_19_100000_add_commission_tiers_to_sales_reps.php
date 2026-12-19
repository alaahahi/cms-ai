<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        // مراحل عمولة المندوب: [{cards: 3, amount: 10000}, {cards: null, amount: 5000}]
        Schema::table('sales_reps', function (Blueprint $table) {
            $table->json('commission_tiers')->nullable();
        });
    }

    public function down()
    {
        Schema::table('sales_reps', function (Blueprint $table) {
            $table->dropColumn('commission_tiers');
        });
    }
};
