<?php

use App\Models\WaSetting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('doctor_shifts', fn (Blueprint $table) => $table->string('phone', 20)->nullable());
        Schema::table('wa_settings', fn (Blueprint $table) => $table->text('doctor_template')->nullable());
        DB::table('wa_settings')->update(['doctor_template' => WaSetting::DOCTOR_TEMPLATE]);
    }

    public function down()
    {
        Schema::table('doctor_shifts', fn (Blueprint $table) => $table->dropColumn('phone'));
        Schema::table('wa_settings', fn (Blueprint $table) => $table->dropColumn('doctor_template'));
    }
};
