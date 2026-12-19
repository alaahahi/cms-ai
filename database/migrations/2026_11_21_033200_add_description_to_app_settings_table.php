<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        if (! Schema::hasColumn('app_settings', 'description')) {
            Schema::table('app_settings', function (Blueprint $table) {
                $table->text('description')->nullable()->after('type');
            });
        }
    }

    public function down()
    {
        if (Schema::hasColumn('app_settings', 'description')) {
            Schema::table('app_settings', function (Blueprint $table) {
                $table->dropColumn('description');
            });
        }
    }
};
