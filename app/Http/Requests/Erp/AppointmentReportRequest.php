<?php

namespace App\Http\Requests\Erp;

use Illuminate\Foundation\Http\FormRequest;

class AppointmentReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'from' => 'nullable|date',
            'to' => 'nullable|date|after_or_equal:from',
            'source' => 'nullable|string|max:50',
            'hide_completed' => 'nullable|boolean',
            'trashed' => 'nullable|boolean',
        ];
    }

    public function fromDate(): string
    {
        $data = $this->validated();

        return (string) ($data['from'] ?? now()->startOfMonth()->toDateString());
    }

    public function toDate(): string
    {
        $data = $this->validated();

        return (string) ($data['to'] ?? now()->toDateString());
    }

    public function sourceFilter(): ?string
    {
        $source = $this->validated()['source'] ?? null;

        return $source !== null && $source !== '' ? (string) $source : null;
    }

    public function hideCompleted(): bool
    {
        return $this->boolean('hide_completed');
    }

    public function trashed(): bool
    {
        return $this->boolean('trashed');
    }
}
