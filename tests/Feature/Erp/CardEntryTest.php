<?php

namespace Tests\Feature\Erp;

use App\Models\Subscription;
use App\Models\User;
use Tests\BaselineTestCase;

class CardEntryTest extends BaselineTestCase
{
    public function test_card_is_saved_with_dates_and_duplicates_show_the_holder(): void
    {
        $this->actingAs(User::factory()->create(['email_verified_at' => now()]));
        $this->post('/settings/card', ['card_price' => 75000, 'card_expiry_date' => '2027-12-31'])->assertSessionHasNoErrors();
        $this->assertEquals(75000, \App\Models\AppSettings::cardPrice());

        $card = ['name' => 'أحمد علي', 'phone_number' => '07701234567'];

        $this->post('/erp/subscriptions', $card + ['card_number' => 'AB12'])->assertSessionHasErrors('card_number');
        $this->post('/erp/subscriptions', $card + ['card_number' => '٥٥٠١', 'card_date' => '2026-11-01', 'end_date' => '2030-01-01'])
            ->assertSessionHasNoErrors();

        $this->post('/erp/subscriptions', ['name' => 'x', 'phone_number' => '123456', 'card_number' => '77'])->assertSessionHasErrors('phone_number');

        $this->post('/erp/subscriptions', ['name' => 'x', 'phone_number' => '09911234567', 'card_number' => '78'])->assertSessionHasErrors('phone_number');

        $saved = Subscription::where('subscription_number', '5501')->firstOrFail();
        $this->assertSame('2026-11-01', $saved->start_date->format('Y-m-d'));
        $this->assertSame('2026-11-01', $saved->purchase_date->format('Y-m-d'));

        $this->assertSame('2027-12-31', $saved->end_date->format('Y-m-d'));
        $this->assertSame('7701234567', $saved->phone_number);
        $this->getJson('/erp/subscriptions/check-card-number?card_number=5501')
            ->assertJsonPath('available', false)
            ->assertJsonPath('holder.name', 'أحمد علي');

        $this->put("/erp/subscriptions/{$saved->id}", $card + ['card_number' => '5501', 'card_date' => '2026-11-05'])
            ->assertSessionHasNoErrors();
        $this->assertSame('2026-11-05', $saved->fresh()->start_date->format('Y-m-d'));
        $this->assertSame('2026-11-05', $saved->fresh()->purchase_date->format('Y-m-d'));

        // تغيير الصلاحية من الإعدادات يشمل البطاقات الحالية
        $this->post('/settings/card', ['card_price' => 75000, 'card_expiry_date' => '2028-06-30'])->assertSessionHasNoErrors();
        $this->assertSame('2028-06-30', $saved->fresh()->end_date->format('Y-m-d'));
    }
}
