<?php

namespace App\Http\Requests\Erp;

use App\Models\Subscription;
use App\Support\CardNumber;
use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSubscriptionRequest extends FormRequest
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
        $subscription = Subscription::query()->find($this->route('id'));
        $profileId = $subscription?->legacy_profile_id;
        $subscriptionId = $subscription?->id;

        return [
            'name' => 'required|string|max:255',
            'phone_number' => ['required', 'string', 'max:30', in_array($this->input('phone_number'), [$subscription?->phone_number, Phone::normalize($subscription?->phone_number)], true) ? 'string' : 'regex:'.Phone::REGEX],
            'card_number' => [
                'required',
                'string',
                'min:1',
                'max:100',
                $this->input('card_number') === $subscription?->subscription_number ? 'string' : 'regex:/^[0-9]+$/',
                Rule::unique('profile', 'card_number')
                    ->ignore($profileId)
                    ->where(function ($q) {
                        $q->where(function ($inner) {
                            $inner->whereNull('results')->orWhere('results', '!=', 2);
                        });
                    }),
                Rule::unique('subscriptions', 'subscription_number')
                    ->ignore($subscriptionId)
                    ->where(function ($q) {
                        $q->whereNull('deleted_at')
                            ->where('status', '!=', Subscription::STATUS_CANCELLED);
                    }),
            ],
            'card_date' => 'nullable|date',
            'address' => 'nullable|string',
            'family_name' => 'nullable|string',
            'status' => 'nullable|string|in:pending,active,expired,cancelled',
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
