<?php

namespace App\Http\Requests\Erp;

use App\Models\Subscription;
use App\Support\CardNumber;
use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('card_number')) {
            // تُقبل الأرقام العربية وتُخزّن لاتينية
            $this->merge(['card_number' => CardNumber::normalize($this->input('card_number'))]);
        }
        if ($this->has('phone_number')) {
            $this->merge(['phone_number' => Phone::normalize($this->input('phone_number'))]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'phone_number' => ['required', 'string', 'regex:'.Phone::REGEX],
            'card_number' => [
                'required',
                'string',
                'min:1',
                'max:100',
                'regex:/^[0-9]+$/',
                // Block only non-cancelled / active uses of the number
                Rule::unique('profile', 'card_number')->where(function ($q) {
                    $q->where(function ($inner) {
                        $inner->whereNull('results')->orWhere('results', '!=', 2);
                    });
                }),
                Rule::unique('subscriptions', 'subscription_number')->where(function ($q) {
                    $q->whereNull('deleted_at')
                        ->where('status', '!=', Subscription::STATUS_CANCELLED);
                }),
            ],
            'card_id' => 'nullable|integer|exists:card,id',
            'card_date' => 'nullable|date',
            'address' => 'nullable|string',
            'send_wa' => 'nullable|boolean',
            'wa_message' => 'nullable|string|max:2000',
            'family_name' => 'nullable|string',
            'source' => 'nullable|string|max:50',
            'contract' => ['nullable', 'file', 'mimes:'.\App\Services\Subscription\ContractService::MIMES, 'max:'.\App\Services\Subscription\ContractService::MAX_KB],
        ];
    }

    public function messages(): array
    {
        return \App\Http\Controllers\Erp\SubscriptionContractController::messages() + [
            'phone_number.regex' => Phone::MESSAGE,
            'card_number.required' => 'رقم البطاقة مطلوب',
            'card_number.regex' => 'رقم البطاقة أرقام فقط',
            'card_number.unique' => 'رقم البطاقة مستخدم مسبقاً',
            'card_number.max' => 'رقم البطاقة طويل جداً',
        ];
    }
}
