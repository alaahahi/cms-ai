<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('wa_settings', function (Blueprint $table) {
            $table->id();
            $table->boolean('enabled')->default(false);
            $table->string('url')->nullable();
            $table->text('token')->nullable();
            $table->string('country_code', 5)->default('964');
            $table->text('card_template');
            $table->text('booking_template');
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('wa_settings');
    }
};
