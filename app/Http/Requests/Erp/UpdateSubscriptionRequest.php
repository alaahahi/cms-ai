<?php

namespace App\Http\Requests\Erp;

use App\Models\Subscription;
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
            $this->merge([
                'card_number' => trim((string) $this->input('card_number')),
            ]);
        }
    }

    public function rules(): array
    {
        $subscription = Subscription::query()->find($this->route('id'));
        $profileId = $subscription?->legacy_profile_id;
        $subscriptionId = $subscription?->id;

        return [
            'name' => 'required|string|max:255',
            'phone_number' => 'required|string|max:30',
            'card_number' => [
                'required',
                'string',
                'min:1',
                'max:100',
                'regex:/^[A-Za-z0-9\-_]+$/',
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
            'address' => 'nullable|string',
            'family_name' => 'nullable|string',
            'status' => 'nullable|string|in:pending,active,expired,cancelled',
        ];
    }

    public function messages(): array
    {
        return [
            'card_number.required' => 'رقم البطاقة مطلوب',
            'card_number.regex' => 'رقم البطاقة يجب أن يحتوي على أرقام أو حروف إنجليزية فقط',
            'card_number.unique' => 'رقم البطاقة مستخدم مسبقاً',
            'card_number.max' => 'رقم البطاقة طويل جداً',
        ];
    }
}
