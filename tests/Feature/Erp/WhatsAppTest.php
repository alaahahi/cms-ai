<?php

namespace Tests\Feature\Erp;

use App\Models\AppointmentRequest;
use App\Models\User;
use App\Models\WaSetting;
use Illuminate\Support\Facades\Http;
use Tests\BaselineTestCase;

class WhatsAppTest extends BaselineTestCase
{
    public function test_messages_are_queued_only_when_asked_and_enabled(): void
    {
        Http::fake(['wa.example.test/*' => Http::response([], 201)]);
        $this->actingAs(User::factory()->create(['type_id' => 1]));
        $card = ['name' => 'أحمد', 'phone_number' => '07701234567'];

        $this->post('/erp/subscriptions', $card + ['card_number' => '6601', 'send_wa' => true])->assertSessionHasNoErrors();
        Http::assertNothingSent(); // الموديول معطّل

        $this->put('/erp/whatsapp', ['enabled' => true, 'url' => 'https://wa.example.test', 'token' => 't1', 'country_code' => '964', 'card_template' => WaSetting::CARD_TEMPLATE, 'booking_template' => WaSetting::BOOKING_TEMPLATE])
            ->assertSessionHasNoErrors();
        $this->post('/erp/subscriptions', $card + ['card_number' => '6602']);
        Http::assertNothingSent(); // لم يُطلب الإرسال

        $this->post('/erp/subscriptions', $card + ['card_number' => '6603', 'send_wa' => true]);
        Http::assertSent(fn ($r) => $r['phone'] === '+9647701234567' && str_contains($r['message'], 'رقم البطاقة: 6603') && $r->hasHeader('Authorization', 'Bearer t1'));

        $this->put('/erp/doctor-shifts', ['doctor_name' => config('erp_doctors.0.name'), 'phone' => '07511077812'])->assertSessionHasNoErrors();
        $this->getJson('/api/widget/bootstrap')->assertJsonMissingPath('doctors.0.phone');

        $pending = AppointmentRequest::create(['name' => 'زائر', 'phone' => '7701112222', 'doctor_name' => config('erp_doctors.0.name'), 'date' => today()->addDay(), 'slot' => '10:00-11:00']);
        $this->post("/erp/appointment-requests/{$pending->id}/approve", ['send_wa' => true, 'wa_message' => 'أهلاً {name} الساعة {time}', 'send_doctor' => true]);
        Http::assertSent(fn ($r) => $r['phone'] === '+9647511077812' && str_contains($r['message'], 'المريض: زائر') && str_contains($r['message'], 'الموعد الأول') && str_contains($r['message'], 'من الساعة 10:00 إلى 11:00'));

        $second = AppointmentRequest::create(['name' => 'ثاني', 'phone' => '7701113333', 'doctor_name' => config('erp_doctors.0.name'), 'date' => today()->addDay(), 'slot' => '11:00-12:00']);
        $this->post("/erp/appointment-requests/{$second->id}/approve", ['send_doctor' => true]);
        Http::assertSent(fn ($r) => str_contains($r['message'], 'الموعد الثاني'));
        Http::assertSent(fn ($r) => $r['message'] === 'أهلاً زائر الساعة 10:00' && $r['source'] === 'appointments');
    }

    public function test_a_failing_gateway_does_not_lose_the_card(): void
    {
        Http::fake(['*' => Http::response([], 500)]);
        WaSetting::current()->fill(['enabled' => true, 'url' => 'https://wa.example.test'])->save();

        $this->actingAs(User::factory()->create(['type_id' => 1]))
            ->post('/erp/subscriptions', ['name' => 'x', 'phone_number' => '07701234567', 'card_number' => '6604', 'send_wa' => true])
            ->assertSessionHas('success', fn ($message) => str_contains($message, 'تعذّر'));
        $this->assertDatabaseHas('subscriptions', ['subscription_number' => '6604']);
    }
}
