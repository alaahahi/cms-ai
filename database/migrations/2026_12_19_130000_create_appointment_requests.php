<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        // طلبات الحجز من المساعد؛ تصبح موعداً بعد قبولها
        Schema::create('appointment_requests', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('phone', 20);
            $table->string('card_number')->nullable();
            $table->string('doctor_name');
            $table->date('date');
            $table->string('slot', 20);
            $table->string('status', 10)->default('pending')->index();
            $table->unsignedBigInteger('appointment_id')->nullable();
            $table->timestamps();
        });

        // أوقات دوام كل طبيب؛ من ليس له سطر تظهر له كل الأوقات
        Schema::create('doctor_shifts', function (Blueprint $table) {
            $table->id();
            $table->string('doctor_name')->unique();
            $table->json('slots');
            $table->timestamps();
        });

        Schema::table('appointment', function (Blueprint $table) {
            $table->string('guest_name')->nullable();
            $table->string('guest_phone', 20)->nullable();
        });

        DB::table('assistant_nodes')->insert([
            'kind' => 'booking', 'label' => 'حجز موعد', 'sort_order' => 2, 'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function down()
    {
        DB::table('assistant_nodes')->where('kind', 'booking')->delete();
        Schema::table('appointment', fn (Blueprint $table) => $table->dropColumn(['guest_name', 'guest_phone']));
        Schema::dropIfExists('doctor_shifts');
        Schema::dropIfExists('appointment_requests');
    }
};
