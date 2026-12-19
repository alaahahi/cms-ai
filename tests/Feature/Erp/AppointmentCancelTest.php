<?php

namespace Tests\Feature\Erp;

use App\Models\Appointment;
use App\Models\User;
use Tests\BaselineTestCase;

class AppointmentCancelTest extends BaselineTestCase
{
    public function test_cancelled_appointment_stays_recorded_but_is_not_counted(): void
    {
        $user = User::factory()->create(['type_id' => 1]);
        $appointment = Appointment::create(['card_id' => 'A1', 'user_id' => $user->id, 'start' => today()->setTime(9, 0), 'end' => today()->setTime(10, 0), 'source' => 'erp', 'is_come' => 0]);

        $this->actingAs($user)->post("/erp/appointments/{$appointment->id}/cancel", ['cancelled' => true])->assertRedirect();

        $this->assertNotNull($appointment->fresh()->cancelled_at);
        $this->get('/erp/appointments')->assertInertia(fn ($page) => $page
            ->has('rows', 1)
            ->where('rows.0.cancelled', true)
            ->where('summary.total', 0)
            ->where('summary.cancelled', 1));
        $this->get('/dashboard')->assertInertia(fn ($page) => $page->where('stats.appointments_today', 0)->has('today', 0));
        $this->post("/erp/appointments/{$appointment->id}/attendance", ['attended' => true])->assertNotFound();

        $this->post("/erp/appointments/{$appointment->id}/cancel", ['cancelled' => false]);
        $this->assertNull($appointment->fresh()->cancelled_at);
    }
}
