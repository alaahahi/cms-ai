<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        if (! Schema::hasTable('commission_plans')) {
            Schema::create('commission_plans', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('card_id')->nullable()->index();
                $table->string('name');
                $table->string('period')->default('monthly');
                $table->boolean('is_active')->default(true)->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('commission_tiers')) {
            Schema::create('commission_tiers', function (Blueprint $table) {
                $table->id();
                $table->foreignId('commission_plan_id')->constrained('commission_plans')->cascadeOnDelete();
                $table->unsignedInteger('sort_order')->default(1);
                $table->unsignedInteger('max_cards')->nullable();
                $table->decimal('amount_per_card', 12, 2)->default(0);
                $table->timestamps();
                $table->index(['commission_plan_id', 'sort_order']);
            });
        }

        if (! Schema::hasTable('commission_lines')) {
            Schema::create('commission_lines', function (Blueprint $table) {
                $table->id();
                $table->foreignId('commission_id')->constrained('commissions')->cascadeOnDelete();
                $table->foreignId('commission_tier_id')->nullable()->constrained('commission_tiers')->nullOnDelete();
                $table->unsignedInteger('cards_count')->default(0);
                $table->decimal('amount_per_card', 12, 2)->default(0);
                $table->decimal('line_total', 12, 2)->default(0);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('commission_settlements')) {
            Schema::create('commission_settlements', function (Blueprint $table) {
                $table->id();
                $table->foreignId('sales_rep_id')->constrained('sales_reps')->cascadeOnDelete();
                $table->unsignedSmallInteger('year');
                $table->unsignedTinyInteger('month');
                $table->unsignedInteger('cards_sold')->default(0);
                $table->decimal('sales_total', 14, 2)->default(0);
                $table->decimal('commission_total', 14, 2)->default(0);
                $table->string('status')->default('pending')->index();
                $table->timestamp('paid_at')->nullable();
                $table->unsignedBigInteger('paid_by')->nullable();
                $table->timestamps();
                $table->unique(['sales_rep_id', 'year', 'month']);
            });
        }

        Schema::table('sales', function (Blueprint $table) {
            if (! Schema::hasColumn('sales', 'card_id')) {
                $table->unsignedBigInteger('card_id')->nullable()->after('subscription_type_id')->index();
            }
            if (! Schema::hasColumn('sales', 'unit_price')) {
                $table->decimal('unit_price', 12, 2)->nullable()->after('amount');
            }
        });
    }

    public function down()
    {
        Schema::table('sales', function (Blueprint $table) {
            if (Schema::hasColumn('sales', 'unit_price')) {
                $table->dropColumn('unit_price');
            }
            if (Schema::hasColumn('sales', 'card_id')) {
                $table->dropColumn('card_id');
            }
        });

        Schema::dropIfExists('commission_settlements');
        Schema::dropIfExists('commission_lines');
        Schema::dropIfExists('commission_tiers');
        Schema::dropIfExists('commission_plans');
    }
};
