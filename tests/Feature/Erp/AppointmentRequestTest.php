<?php

namespace Tests\Feature\Erp;

use App\Models\Appointment;
use App\Models\AppointmentRequest;
use App\Models\User;
use Tests\BaselineTestCase;

class AppointmentRequestTest extends BaselineTestCase
{
    public function test_visitor_request_waits_for_approval_and_respects_doctor_hours(): void
    {
        $doctor = config('erp_doctors.0.name');
        $user = User::factory()->create(['type_id' => 1]);

        $this->actingAs($user)->put('/erp/doctor-shifts', ['doctor_name' => $doctor, 'slots' => ['10:00-11:00']])->assertSessionHasNoErrors();
        $this->getJson('/api/widget/bootstrap')
            ->assertJsonPath('doctors.0.specialty', config('erp_doctors.0.specialty'))
            ->assertJsonPath('doctors.0.slots', ['10:00-11:00']);

        $data = ['name' => 'زائر', 'phone' => '07701234567', 'doctor_name' => $doctor, 'date' => today()->addDay()->toDateString()];
        $this->postJson('/api/widget/appointment-request', $data + ['slot' => '9:00-10:00'])->assertJsonValidationErrors('slot');
        $this->postJson('/api/widget/appointment-request', $data + ['slot' => '10:00-11:00'])->assertCreated();
        $this->postJson('/api/widget/appointment-request', $data + ['slot' => '10:00-11:00'])->assertCreated();

        // رقم بطاقة غير مسجل يُرفض، والمسجل يُقبل
        $this->postJson('/api/widget/appointment-request', $data + ['slot' => '10:00-11:00', 'card_number' => '999999'])->assertJsonValidationErrors('card_number');
        \App\Models\Profile::forceCreate(['card_number' => '5501', 'name' => 'صاحب البطاقة', 'user_id' => $user->id]);
        $this->postJson('/api/widget/appointment-request', ['phone' => '07709998877'] + $data + ['slot' => '10:00-11:00', 'card_number' => '5501'])->assertCreated();
        AppointmentRequest::where('card_number', '5501')->delete();

        $this->assertSame(1, AppointmentRequest::count());
        $this->assertSame(0, Appointment::count());

        $id = AppointmentRequest::value('id');
        $this->actingAs($user)->get('/erp/appointments')->assertInertia(fn ($page) => $page->has('pendingRequests', 1));
        $this->post("/erp/appointment-requests/{$id}/approve")->assertRedirect();
        $this->post("/erp/appointment-requests/{$id}/approve")->assertNotFound();

        $appointment = Appointment::sole();
        $this->assertSame('زائر', $appointment->guest_name);
        $this->assertSame('assistant', $appointment->source);
    }
}
