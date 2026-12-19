<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WaSetting extends Model
{
    public const CARD_TEMPLATE = "مرحباً {name}،\nلقد تم تفعيل بطاقتك.\nالاسم: {name}\nرقم البطاقة: {card}\nصار فيك تحجز موعد.";

    public const BOOKING_TEMPLATE = "مرحباً {name}،\nتم تثبيت موعدك.\nالطبيب: {doctor}\nاليوم: {date}\nالساعة: {time}";

    public const DOCTOR_TEMPLATE = "دكتور {doctor}\nالموعد {number} لديك يوم {date}\nالوقت: {shift}\nالمريض: {name}\nهاتفه: {phone}\nرقم البطاقة: {card}";

    protected $fillable = ['enabled', 'url', 'token', 'country_code', 'card_template', 'booking_template', 'doctor_template'];

    protected $casts = ['enabled' => 'boolean', 'token' => 'encrypted'];

    protected $hidden = ['token'];

    public static function current(): self
    {
        return static::query()->first() ?? new static([
            'enabled' => false,
            'country_code' => '964',
            'card_template' => self::CARD_TEMPLATE,
            'booking_template' => self::BOOKING_TEMPLATE,
            'doctor_template' => self::DOCTOR_TEMPLATE,
        ]);
    }
}
