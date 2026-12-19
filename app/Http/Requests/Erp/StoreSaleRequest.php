<?php

namespace App\Http\Requests\Erp;

use Illuminate\Foundation\Http\FormRequest;

class StoreSaleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'sales_rep_id' => 'required|integer|exists:sales_reps,id',
            'card_id' => 'nullable|integer|exists:card,id',
            'subscription_id' => 'nullable|integer|exists:subscriptions,id',
            'subscription_type_id' => 'nullable|integer|exists:subscription_types,id',
            'cards_count' => 'required|integer|min:1',
            'sale_date' => 'required|date',
            'notes' => 'nullable|string|max:1000',
        ];
    }
}
