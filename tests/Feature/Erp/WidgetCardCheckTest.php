<?php

namespace Tests\Feature\Erp;

use App\Models\User;
use Tests\BaselineTestCase;

class WidgetCardCheckTest extends BaselineTestCase
{
    public function test_registered_card_returns_only_the_name_and_guessing_is_limited(): void
    {
        $this->actingAs(User::factory()->create(['type_id' => 1]))
            ->post('/erp/subscriptions', ['name' => 'أحمد علي', 'phone_number' => '07701234567', 'card_number' => '8801'])
            ->assertSessionHasNoErrors();
        auth()->logout();

        $this->postJson('/api/widget/card-check', ['card_number' => '٨٨٠١'])
            ->assertOk()->assertExactJson(['registered' => true, 'name' => 'أحمد علي']);
        $this->postJson('/api/widget/card-check', ['card_number' => '8802'])
            ->assertExactJson(['registered' => false, 'name' => null]);
        $this->postJson('/api/widget/card-check', ['card_number' => 'abc'])->assertStatus(422);

        $this->postJson('/api/widget/card-check', ['card_number' => '1']);
        $this->postJson('/api/widget/card-check', ['card_number' => '2']);
        $this->postJson('/api/widget/card-check', ['card_number' => '3'])->assertStatus(429);
    }
}
