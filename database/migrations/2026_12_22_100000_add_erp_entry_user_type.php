<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** نوع مستخدم لإدخال البطاقات والمواعيد فقط */
    public function up(): void
    {
        // التثبيت الجديد يأخذ الأنواع من UserTypeSeeder بترتيبه؛ هنا للتثبيتات الموجودة فقط
        if (Schema::hasTable('user_type') && DB::table('user_type')->exists() && ! DB::table('user_type')->where('name', 'erp_entry')->exists()) {
            DB::table('user_type')->insert(['name' => 'erp_entry', 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        DB::table('user_type')->where('name', 'erp_entry')->delete();
    }
};
