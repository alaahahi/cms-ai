<?php

namespace App\Services\WhatsApp;

use App\Models\Appointment;
use App\Models\DoctorShift;
use App\Models\WaSetting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** يضع رسائل البطاقة والموعد في طابور wa-queue */
class WhatsAppService
{
    /**
     * @param  array<string, ?string>  $values  قيم المتغيرات {name} {card} {doctor} {date} {time}
     * @return string|null نص يُلحق برسالة النجاح، أو null إن لم يُطلب الإرسال
     */
    public function send(string $type, ?string $phone, array $values, ?string $text, string $uniqueKey): ?string
    {
        $settings = WaSetting::current();
        if (! $settings->enabled) {
            return null;
        }

        $digits = preg_replace('/\D/', '', (string) $phone);
        if ($digits === '' || ! $settings->url) {
            return 'لم تُرسل رسالة الواتساب: '.($digits === '' ? 'لا يوجد رقم هاتف' : 'رابط الربط غير محدد');
        }

        $text = trim((string) $text) ?: ($settings->{$type.'_template'} ?: ($type === 'doctor' ? WaSetting::DOCTOR_TEMPLATE : ''));
        foreach ($values as $key => $value) {
            $text = str_replace('{'.$key.'}', (string) $value, $text);
        }

        try {
            Http::timeout(8)
                ->acceptJson()
                ->when($settings->token, fn ($http) => $http->withToken($settings->token))
                ->post(rtrim($settings->url, '/').'/api/v1/queue', [
                    'phone' => '+'.$settings->country_code.ltrim($digits, '0'),
                    'recipient_name' => $values['name'] ?? null,
                    'message' => $text,
                    'source' => $type === 'card' ? 'crm' : 'appointments',
                    'event' => $type === 'card' ? 'card_activated' : 'appointment_confirmed',
                    'unique_key' => $uniqueKey,
                ])
                ->throw();
        } catch (\Throwable $e) {
            // الحفظ تم؛ فشل الإرسال لا يلغيه
            Log::warning('WhatsApp enqueue failed', ['type' => $type, 'error' => $e->getMessage()]);

            return 'تعذّر إرسال رسالة الواتساب';
        }

        return 'رسالة الواتساب في طابور الإرسال';
    }

    /** ترتيب الموعد بين مواعيد الطبيب في نفس اليوم (بترتيب الحجز، دون الملغية) */
    private function numberForDoctor(Appointment $appointment, string $doctor): string
    {
        $prefix = 'الطبيب: '.$doctor;
        $position = Appointment::query()
            ->whereDate('start', Carbon::parse($appointment->start)->toDateString())
            ->whereNull('cancelled_at')
            ->where(fn ($q) => $q->where('note', $prefix)->orWhere('note', 'like', $prefix.' |%'))
            ->where('id', '<=', $appointment->id)
            ->count();

        $words = [1 => 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];

        return $words[$position] ?? 'رقم '.$position;
    }

    /**
     * رسالتا الموعد: للمريض وللطبيب، كلٌّ بفلاجه.
     *
     * @param  array{send_wa?: bool, wa_message?: ?string, send_doctor?: bool, doctor_message?: ?string}  $options
     * @return string ملاحظة تُلحق برسالة النجاح (فارغة إن لم يُطلب شيء)
     */
    public function appointment(Appointment $appointment, string $doctor, array $options): string
    {
        $start = Carbon::parse($appointment->start);
        $phone = $appointment->profile?->phone_number ?: $appointment->guest_phone;
        $values = [
            'name' => $appointment->profile?->name ?: $appointment->guest_name,
            'phone' => $phone ? '0'.ltrim($phone, '0') : '',
            'card' => $appointment->card_id,
            'doctor' => $doctor,
            'date' => $start->format('Y-m-d'),
            'time' => $start->format('H:i'),
            'shift' => 'من الساعة '.$start->format('H:i').' إلى '.Carbon::parse($appointment->end)->format('H:i'),
            'number' => $this->numberForDoctor($appointment, $doctor),
        ];

        $notes = [];
        if (! empty($options['send_wa'])) {
            $note = $this->send('booking', $phone, $values, $options['wa_message'] ?? null, 'hayat-appointment-'.$appointment->id);
            $notes[] = $note ? 'المريض: '.$note : null;
        }
        if (! empty($options['send_doctor'])) {
            $doctorPhone = DoctorShift::where('doctor_name', $doctor)->value('phone');
            $note = $this->send('doctor', $doctorPhone, $values, $options['doctor_message'] ?? null, 'hayat-appointment-doctor-'.$appointment->id);
            $notes[] = $note ? 'الدكتور: '.$note : null;
        }

        return implode('، ', array_filter($notes));
    }
}
