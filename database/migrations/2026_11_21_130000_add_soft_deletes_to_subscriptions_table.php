<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            if (! Schema::hasColumn('subscriptions', 'deleted_at')) {
                $table->softDeletes();
            }
        });

        // Soft-deleted rows must not reserve subscription_number.
        // Uniqueness is enforced in Form Requests among non-deleted rows.
        $this->dropSubscriptionNumberUnique();
        $this->ensureSubscriptionNumberIndex();
    }

    public function down()
    {
        try {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->dropIndex('subscriptions_subscription_number_index');
            });
        } catch (\Throwable $e) {
            // Index may not exist under this name.
        }

        try {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->unique('subscription_number');
            });
        } catch (\Throwable $e) {
            // Unique may already exist.
        }

        Schema::table('subscriptions', function (Blueprint $table) {
            if (Schema::hasColumn('subscriptions', 'deleted_at')) {
                $table->dropSoftDeletes();
            }
        });
    }

    private function dropSubscriptionNumberUnique(): void
    {
        try {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->dropUnique(['subscription_number']);
            });

            return;
        } catch (\Throwable $e) {
            // Fall through to named / raw variants.
        }

        try {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->dropUnique('subscriptions_subscription_number_unique');
            });

            return;
        } catch (\Throwable $e) {
            // Fall through to raw SQL (MySQL / MariaDB on cPanel).
        }

        try {
            DB::statement('ALTER TABLE `subscriptions` DROP INDEX `subscriptions_subscription_number_unique`');
        } catch (\Throwable $e) {
            // Already dropped or never existed.
        }
    }

    private function ensureSubscriptionNumberIndex(): void
    {
        try {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->index('subscription_number', 'subscriptions_subscription_number_index');
            });
        } catch (\Throwable $e) {
            // Non-unique index may already exist.
        }
    }
};
