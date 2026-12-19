<?php

namespace Tests\Feature\Security;

use App\Models\User;
use Tests\BaselineTestCase;

class PublicAccessTest extends BaselineTestCase
{
    public function test_internal_tool_pages_require_login()
    {
        foreach ([
            '/link', '/data-cv-manage', '/data-cv-moved', '/queue-manage', '/import-numbers',
            '/import-filter-check', '/import-data-cv-direct', '/import-data-cv-split',
            '/import-data-cv-simple', '/whatsapp', '/whatsapp-checker', '/whatsapp-system',
            '/card', '/document/1', '/hospitalPrint', '/car_check', '/image',
        ] as $path) {
            $this->get($path)->assertRedirect(route('login'));
        }
    }

    public function test_panel_api_endpoints_reject_guests()
    {
        foreach ([
            '/api/delete-data-cv', '/api/delete-data-cv-batch', '/api/salesCard', '/api/delTransactions',
            '/api/add-user-custom', '/api/queue/clear', '/api/import-phones',
        ] as $path) {
            $this->postJson($path)->assertUnauthorized();
        }

        $this->deleteJson('/api/delete-user-custom/1')->assertUnauthorized();
        $this->getJson('/api/queue/stats')->assertUnauthorized();
        $this->getJson('/api/clear-config-cache')->assertUnauthorized();
    }

    public function test_logged_in_admin_can_still_use_panel_api()
    {
        $this->actingAs(User::factory()->create(['type_id' => 1]))
            ->getJson('/api/whatsapp-stats')
            ->assertOk();
    }

    public function test_public_registration_is_closed()
    {
        $this->get('/register')->assertNotFound();
        $this->post('/register', [
            'name' => 'x',
            'email' => 'x@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertNotFound();
        $this->assertGuest();
    }
}
