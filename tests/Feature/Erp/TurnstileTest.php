<?php

namespace Tests\Feature\Erp;

use Illuminate\Support\Facades\Http;
use Tests\BaselineTestCase;

class TurnstileTest extends BaselineTestCase
{
    public function test_assistant_forms_require_a_valid_token_only_when_keys_are_set(): void
    {
        config(['services.turnstile.site_key' => null, 'services.turnstile.secret' => null]);
        $this->getJson('/api/widget/bootstrap')->assertJsonPath('turnstile', null);
        $this->postJson('/api/widget/card-check', ['card_number' => '1'])->assertOk();

        config(['services.turnstile.site_key' => 'site', 'services.turnstile.secret' => 'secret']);
        Http::fake(fn ($request) => Http::response(['success' => $request['response'] === 'good']));
        $this->getJson('/api/widget/bootstrap')->assertJsonPath('turnstile', 'site');

        foreach (['card-check', 'card-request', 'appointment-request'] as $path) {
            $this->postJson("/api/widget/{$path}", [])->assertJsonValidationErrors('turnstile');
        }
        $this->postJson('/api/widget/card-check', ['card_number' => '1', 'turnstile_token' => 'bad'])->assertJsonValidationErrors('turnstile');
        $this->postJson('/api/widget/card-check', ['card_number' => '1', 'turnstile_token' => 'good'])->assertOk();
    }
}
