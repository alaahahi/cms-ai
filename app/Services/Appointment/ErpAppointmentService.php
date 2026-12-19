<?php

namespace App\Services\Appointment;

use App\Models\Appointment;
use App\Models\Profile;
use App\Models\Subscription;
use App\Services\BaseService;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

class ErpAppointmentService extends BaseService
{
    /**
     * Hourly batch ranges like the public booking boards: 9:00-10:00 … 16:00-17:00.
     *
     * @return list<string>
     */
    public static function timeSlots(): array
    {
        $slots = [];
        for ($hour = 9; $hour <= 16; $hour++) {
            $slots[] = sprintf('%d:00-%d:00', $hour, $hour + 1);
        }

        return $slots;
    }

    public function book(array $data, int $bookedByUserId): Appointment
    {
        return $this->transaction(function () use ($data, $bookedByUserId) {
            $cardNumber = trim((string) $data['card_number']);
            $profile = Profile::query()->where('card_number', $cardNumber)->first();

            if (! $profile && ! empty($data['subscription_id'])) {
                $subscription = Subscription::with('legacyProfile')->find($data['subscription_id']);
                $profile = $subscription?->legacyProfile;
                if ($profile) {
                    $cardNumber = $profile->card_number ?: $cardNumber;
                }
            }

            if (! $profile) {
                throw ValidationException::withMessages([
                    'card_number' => 'لا يوجد مشترك بهذا رقم البطاقة',
                ]);
            }

            [$startTime, $endTime] = explode('-', $data['slot'], 2);
            $date = $data['date'];
            $start = Carbon::parse(trim($date).' '.trim($startTime).':00');
            $end = Carbon::parse(trim($date).' '.trim($endTime).':00');

            if ($end->lte($start)) {
                throw ValidationException::withMessages([
                    'slot' => 'وقت الموعد غير صالح',
                ]);
            }

            // Same doctor at the same time is allowed — no overlap blocking.

            $doctorName = trim((string) $data['doctor_name']);
            $userNote = trim((string) ($data['note'] ?? ''));
            $note = 'الطبيب: '.$doctorName.($userNote !== '' ? ' | '.$userNote : '');

            return Appointment::create([
                'card_id' => $cardNumber,
                'user_id' => $bookedByUserId,
                'service_provider_id' => null,
                'start' => $start,
                'end' => $end,
                'note' => $note,
                'source' => 'erp',
                'is_come' => 0,
            ]);
        });
    }
}
