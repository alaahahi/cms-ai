<?php

namespace Tests\Feature\Erp;

use App\Models\Appointment;
use App\Models\User;
use Tests\BaselineTestCase;

class UpcomingAppointmentsTest extends BaselineTestCase
{
    public function test_upcoming_lists_only_open_future_appointments_soonest_first(): void
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $make = fn (string $name, int $days, array $extra = []) => Appointment::forceCreate($extra + [
            'guest_name' => $name,
            'user_id' => $user->id,
            'start' => today()->addDays($days)->setTime(10, 0),
            'end' => today()->addDays($days)->setTime(11, 0),
            'note' => 'الطبيب: أحمد',
            'is_come' => 0,
        ]);
        $make('later', 5);
        $make('soon', 1);
        $make('past', -1);
        $make('cancelled', 2, ['cancelled_at' => now()]);
        $make('far', 45);

        $this->actingAs($user)->get('/erp/appointments/upcoming')->assertInertia(fn ($page) => $page
            ->component('Erp/Appointments/Upcoming')
            ->has('rows', 2)
            ->where('rows.0.profile_name', 'soon')
            ->where('rows.1.profile_name', 'later')
            ->where('panel.next.name', 'soon'));
    }
}
