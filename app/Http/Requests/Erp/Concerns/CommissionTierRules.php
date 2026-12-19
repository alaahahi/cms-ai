<?php

namespace App\Http\Requests\Erp\Concerns;

use Illuminate\Validation\ValidationException;

class CommissionTierRules
{
    public static function rules(): array
    {
        return [
            'commission_tiers' => 'required|array|min:1|max:10',
            'commission_tiers.*.cards' => 'nullable|integer|min:1|max:100000',
            'commission_tiers.*.amount' => 'required|numeric|min:0|max:100000000',
        ];
    }

    /** كل مرحلة عدا الأخيرة تحتاج عدد بطاقات، والأخيرة مفتوحة */
    public static function normalize(array $tiers): array
    {
        $tiers = array_values($tiers);
        $last = count($tiers) - 1;

        return array_map(function (array $tier, int $index) use ($last) {
            if ($index < $last && empty($tier['cards'])) {
                throw ValidationException::withMessages(['commission_tiers' => 'حدد عدد البطاقات لكل مرحلة عدا الأخيرة']);
            }

            return ['cards' => $index < $last ? (int) $tier['cards'] : null, 'amount' => (float) $tier['amount']];
        }, $tiers, array_keys($tiers));
    }
}
