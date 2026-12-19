<?php

namespace Tests\Feature\Erp;

use App\Models\User;
use Tests\BaselineTestCase;

class ErpDashboardTest extends BaselineTestCase
{
    public function test_dashboard_renders_erp_home_actions()
    {
        $user = User::factory()->create(['type_id' => 1]);

        $response = $this->actingAs($user)->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Erp/Dashboard')
            ->has('actions', 4)
        );
    }

    public function test_core_card_and_appointment_pages_are_reachable()
    {
        $user = User::factory()->create(['type_id' => 1]);

        foreach ([
            '/erp/subscriptions',
            '/hospitalAdd',
            '/hospital',
            '/erp/sales-reps',
            '/erp/sales',
            '/erp/settlements',
        ] as $path) {
            $this->actingAs($user)->get($path)->assertOk();
        }
    }

    public function test_dashboard_stats_count_todays_data()
    {
        $user = User::factory()->create(['type_id' => 1]);
        \App\Models\Appointment::create(['card_id' => 'A1', 'user_id' => $user->id, 'start' => today()->setTime(9, 0), 'end' => today()->setTime(10, 0), 'source' => 'erp', 'is_come' => 0]);

        $this->actingAs($user)->get('/dashboard')->assertInertia(fn ($page) => $page
            ->where('stats.appointments_today', 1)
            ->has('today', 1)
            ->has('week', 7));
    }

    public function test_attendance_can_be_confirmed_and_undone()
    {
        $user = User::factory()->create(['type_id' => 1]);
        $appointment = \App\Models\Appointment::create(['card_id' => 'A1', 'user_id' => $user->id, 'start' => now(), 'end' => now()->addHour(), 'source' => 'erp', 'is_come' => 0]);

        $this->actingAs($user)->post("/erp/appointments/{$appointment->id}/attendance", ['attended' => true])->assertRedirect();
        $this->assertSame(2, (int) $appointment->fresh()->is_come);

        $this->actingAs($user)->post("/erp/appointments/{$appointment->id}/attendance", ['attended' => false]);
        $this->assertSame(0, (int) $appointment->fresh()->is_come);
    }

    public function test_rep_is_saved_with_fixed_commission_steps()
    {
        $user = User::factory()->create(['type_id' => 1]);
        $rep = ['name' => 'مندوب', 'email' => 'rep@example.test', 'password' => 'secret123'];

        $this->actingAs($user)->post('/erp/sales-reps', $rep + ['commission_tiers' => [['cards' => '', 'amount' => 10000], ['cards' => null, 'amount' => 5000]]])
            ->assertSessionHasErrors('commission_tiers');
        $this->actingAs($user)->post('/erp/sales-reps', $rep + ['commission_tiers' => [['cards' => 3, 'amount' => 10000], ['cards' => null, 'amount' => 5000]]])
            ->assertSessionHasNoErrors();

        $this->assertEquals([['cards' => 3, 'amount' => 10000], ['cards' => null, 'amount' => 5000]], \App\Models\SalesRep::latest('id')->first()->commission_tiers);
    }

    public function test_sales_reps_screen_receives_email_and_sales_dates_stay_local()
    {
        $user = User::factory()->create(['type_id' => 1]);
        $rep = \App\Models\SalesRep::factory()->create();
        $this->actingAs($user)->post('/erp/sales', ['sales_rep_id' => $rep->id, 'cards_count' => 1, 'sale_date' => '2026-12-19']);

        $this->actingAs($user)->get('/erp/sales-reps')
            ->assertInertia(fn ($page) => $page->where('reps.0.user.email', $rep->user->email));
        $this->actingAs($user)->get('/erp/sales')
            ->assertInertia(fn ($page) => $page->where('sales.data.0.sale_date', '2026-12-19'));
    }
}
