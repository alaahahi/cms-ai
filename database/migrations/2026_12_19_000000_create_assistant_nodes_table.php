<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('assistant_nodes', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('parent_id')->nullable()->index();
            $table->string('kind', 20)->default('answer');
            $table->string('label');
            $table->text('body')->nullable();
            $table->string('url')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('pending_requests', function (Blueprint $table) {
            $table->string('location')->nullable();
        });

        // قائمة البداية؛ تُعدّل من «أسئلة المساعد» في اللوحة
        $now = now();
        $rows = [
            ['kind' => 'request_card', 'label' => 'أريد بطاقة', 'body' => null, 'is_active' => true],
            ['kind' => 'doctors', 'label' => 'الأطباء', 'body' => null, 'is_active' => true],
            ['kind' => 'answer', 'label' => 'العنوان', 'body' => 'الموصل · حي الضباط · شارع الكورنيش', 'is_active' => true],
            ['kind' => 'category', 'label' => 'أسئلة شائعة', 'body' => null, 'is_active' => false],
        ];
        foreach ($rows as $i => $row) {
            DB::table('assistant_nodes')->insert($row + ['sort_order' => $i + 1, 'created_at' => $now, 'updated_at' => $now]);
        }
    }

    public function down()
    {
        Schema::dropIfExists('assistant_nodes');
        Schema::table('pending_requests', function (Blueprint $table) {
            $table->dropColumn('location');
        });
    }
};
