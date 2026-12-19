<?php

namespace App\Support;

class CardNumber
{
    public static function normalize($value): string
    {
        $digits = array_combine(
            preg_split('//u', '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', -1, PREG_SPLIT_NO_EMPTY),
            array_merge(range(0, 9), range(0, 9))
        );

        return trim(strtr((string) $value, $digits));
    }
}
