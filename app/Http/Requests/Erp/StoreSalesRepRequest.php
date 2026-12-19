<?php

namespace App\Http\Requests\Erp;

use App\Http\Requests\Erp\Concerns\CommissionTierRules;
use Illuminate\Foundation\Http\FormRequest;

class StoreSalesRepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'phone_number' => 'nullable|string|max:30',
            'password' => 'required|string|min:6|max:100',
            'code' => 'nullable|string|max:50|unique:sales_reps,code',
            'is_active' => 'nullable|boolean',
        ] + CommissionTierRules::rules();
    }
}
