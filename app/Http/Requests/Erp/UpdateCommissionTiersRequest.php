<?php

namespace App\Http\Requests\Erp;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCommissionTiersRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'tiers' => 'required|array|min:1',
            'tiers.*.max_cards' => 'nullable|integer|min:1',
            'tiers.*.amount_per_card' => 'required|numeric|min:0.01',
        ];
    }
}
