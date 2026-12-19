<?php

namespace App\Support;

/** موبايل عراقي: يُكتب 07XXXXXXXXX ويُخزّن 10 أرقام تبدأ بـ7 */
class Phone
{
    public const REGEX = '/^7[0-9]{9}$/';

    public const MESSAGE = 'أدخل رقم موبايل عراقي صحيح مثل 07511077812';

    public static function normalize($value): string
    {
        $digits = preg_replace('/[\s()+-]/', '', CardNumber::normalize($value));

        // +964 و 00964 و 0 كلها صيغ لنفس الرقم
        return preg_replace('/^(00964|964|0)(?=7[0-9]{9}$)/', '', $digits);
    }
}
