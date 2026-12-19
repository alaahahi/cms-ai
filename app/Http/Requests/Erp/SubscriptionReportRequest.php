<?php

namespace App\Http\Requests\Erp;

use App\Models\Subscription;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubscriptionReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'year' => 'nullable|integer|min:2020|max:2100',
            'month' => 'nullable|integer|min:1|max:12',
            'status' => [
                'nullable',
                'string',
                Rule::in([
                    Subscription::STATUS_PENDING,
                    Subscription::STATUS_ACTIVE,
                    Subscription::STATUS_EXPIRED,
                    Subscription::STATUS_CANCELLED,
                ]),
            ],
        ];
    }

    public function year(): int
    {
        $data = $this->validated();

        return (int) ($data['year'] ?? now()->year);
    }

    public function month(): int
    {
        $data = $this->validated();

        return (int) ($data['month'] ?? now()->month);
    }

    public function statusFilter(): ?string
    {
        $status = $this->validated()['status'] ?? null;

        return $status !== null && $status !== '' ? (string) $status : null;
    }
}
