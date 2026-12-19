<?php

namespace App\Http\Requests\Erp;

use App\Services\Appointment\ErpAppointmentService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreErpAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        $doctorNames = collect(config('erp_doctors', []))->pluck('name')->all();

        return [
            'subscription_id' => 'nullable|integer|exists:subscriptions,id',
            'card_number' => 'required|string|max:100',
            'doctor_name' => ['required', 'string', 'max:255', Rule::in($doctorNames)],
            'date' => 'required|date|after_or_equal:today',
            'slot' => ['required', 'string', Rule::in(ErpAppointmentService::timeSlots())],
            'send_wa' => 'nullable|boolean',
            'wa_message' => 'nullable|string|max:2000',
            'send_doctor' => 'nullable|boolean',
            'doctor_message' => 'nullable|string|max:2000',
            'note' => 'nullable|string|max:500',
        ];
    }

    public function messages(): array
    {
        return [
            'card_number.required' => 'رقم البطاقة مطلوب',
            'doctor_name.required' => 'اختر الطبيب',
            'doctor_name.in' => 'الطبيب غير موجود في القائمة',
            'date.required' => 'التاريخ مطلوب',
            'date.after_or_equal' => 'لا يمكن اختيار يوم سابق',
            'slot.required' => 'اختر شفت الوقت',
            'slot.in' => 'شفت الوقت غير صالح',
        ];
    }
}
