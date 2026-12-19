<?php

namespace Tests\Feature\Erp;

use App\Models\AssistantNode;
use App\Models\PendingRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AssistantTest extends TestCase
{
    use RefreshDatabase;

    public function test_widget_lists_only_visible_nodes_with_doctors(): void
    {
        $data = $this->getJson('/api/widget/bootstrap')->assertOk()->json();

        $this->assertSame(['card_check', 'request_card', 'doctors', 'booking', 'answer'], array_column($data['nodes'], 'kind'));
        $this->assertNotEmpty($data['nodes'][2]['items']);
        $hidden = AssistantNode::where('kind', 'category')->firstOrFail();
        $this->getJson("/api/widget/nodes/{$hidden->id}")->assertNotFound();
    }

    public function test_visitor_can_request_a_card(): void
    {
        $this->postJson('/api/widget/card-request', ['name' => 'أحمد', 'phone' => '٠٧٧٠١٢٣٤٥٦٧', 'location' => 'الموصل', 'address' => 'حي الضباط'])
            ->assertCreated();

        $this->assertDatabaseHas('pending_requests', ['phone' => '7701234567', 'location' => 'الموصل', 'source' => 'assistant']);
    }

    public function test_bad_requests_and_bots_are_not_stored(): void
    {
        $this->postJson('/api/widget/card-request', ['name' => 'x', 'phone' => 'abc'])
            ->assertStatus(422)->assertJsonValidationErrors(['phone', 'location', 'address']);
        $this->postJson('/api/widget/card-request', ['name' => 'bot', 'phone' => '07701234567', 'location' => 'a', 'address' => 'b', 'website' => 'spam'])
            ->assertCreated();

        $this->assertSame(0, PendingRequest::count());
    }

    public function test_admin_screens_require_login(): void
    {
        $this->get('/erp/assistant')->assertRedirect('/login');
        $this->get('/erp/card-requests')->assertRedirect('/login');
    }

    public function test_admin_manages_nodes_and_unsafe_links_are_rejected(): void
    {
        $this->actingAs(User::factory()->create(['email_verified_at' => now()]));

        $this->get('/erp/assistant')->assertOk();
        $this->get('/erp/card-requests')->assertOk();

        $this->post('/erp/assistant', ['label' => 'x', 'kind' => 'link', 'url' => 'javascript:alert(1)'])
            ->assertSessionHasErrors('url');

        $parent = AssistantNode::create(['label' => 'قائمة', 'kind' => 'category']);
        $this->post('/erp/assistant', ['label' => 'سؤال', 'kind' => 'answer', 'body' => 'جواب', 'parent_id' => $parent->id])
            ->assertSessionHasNoErrors();
        $this->put("/erp/assistant/{$parent->id}", ['label' => 'قائمة', 'kind' => 'category', 'parent_id' => $parent->id])
            ->assertSessionHasErrors('parent_id');

        $this->delete("/erp/assistant/{$parent->id}")->assertRedirect();
        $this->assertDatabaseMissing('assistant_nodes', ['label' => 'سؤال']);
    }
}
