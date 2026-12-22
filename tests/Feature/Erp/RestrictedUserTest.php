<?php

namespace Tests\Feature\Erp;

use App\Models\User;
use App\Models\UserType;
use Tests\BaselineTestCase;

class RestrictedUserTest extends BaselineTestCase
{
    private function userOfType(string $type): User
    {
        return User::factory()->create(['type_id' => UserType::firstOrCreate(['name' => $type])->id]);
    }

    public function test_admin_creates_an_entry_account_that_only_sees_cards_and_appointments(): void
    {
        $admin = $this->userOfType('admin');
        $this->actingAs($admin)->post('/erp/users', ['name' => 'موظف', 'email' => 'clerk@example.com', 'password' => 'weak', 'type' => 'erp_entry'])->assertSessionHasErrors('password');
        $this->post('/erp/users', ['name' => 'موظف', 'email' => 'clerk@example.com', 'password' => 'Clerk-2026-ok', 'type' => 'erp_entry'])->assertSessionHasNoErrors();
        $this->post('/erp/users', ['name' => 'x', 'email' => 'x@example.com', 'password' => 'Clerk-2026-ok', 'type' => 'mobile'])->assertSessionHasErrors('type');
        $clerk = User::where('email', 'clerk@example.com')->firstOrFail();
        $this->assertNotNull($clerk->email_verified_at);
        $this->get('/erp/users')->assertOk();

        // صفحة محفوظة ممنوعة لا توقعه بـ403 بعد الدخول
        auth()->logout();
        $this->get('/erp/sales')->assertRedirect('/login');
        $this->post('/login', ['email' => 'clerk@example.com', 'password' => 'Clerk-2026-ok'])->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($clerk);

        $this->get('/erp/subscriptions')->assertOk()->assertInertia(fn ($page) => $page->where('access.0', 'erp.subscriptions.index'));
        $this->get('/erp/appointments')->assertOk();
        $this->get('/erp/appointments/upcoming')->assertOk();
        $this->get('/dashboard')->assertRedirect('/erp/subscriptions');
        $this->post('/erp/subscriptions', ['name' => 'أحمد', 'phone_number' => '07701234567', 'card_number' => '7001'])->assertSessionHasNoErrors();

        // المحظور
        foreach (['/erp/sales', '/erp/sales-reps', '/erp/settlements', '/erp/whatsapp', '/erp/maintenance', '/erp/users', '/settings', '/users', '/erp/reports/subscriptions', '/erp/doctor-shifts', '/erp/assistant'] as $path) {
            $this->get($path)->assertForbidden();
        }
        $id = \App\Models\Subscription::where('subscription_number', '7001')->value('id');
        $this->delete("/erp/subscriptions/{$id}")->assertForbidden();
        $this->post('/settings/card', ['card_price' => 1, 'card_expiry_date' => '2030-01-01'])->assertForbidden();
        $this->post('/erp/users', ['name' => 'y', 'email' => 'y@example.com', 'password' => 'Clerk-2026-ok', 'type' => 'admin'])->assertForbidden();

        // المدير والأنواع الأخرى بلا قيود
        $this->actingAs($admin)->get('/erp/sales')->assertOk();
        $this->actingAs($admin)->get('/dashboard')->assertOk()->assertInertia(fn ($page) => $page->where('access', null));

        // حذف حساب الإدخال للمدير فقط، ولا يُحذف المدير
        $this->delete("/erp/users/{$admin->id}")->assertForbidden();
        $this->delete("/erp/users/{$clerk->id}")->assertSessionHas('success');
        $this->assertNull(User::find($clerk->id));
    }
}
