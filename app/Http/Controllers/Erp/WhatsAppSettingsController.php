<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\WaSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;

class WhatsAppSettingsController extends Controller
{
    public function index()
    {
        $settings = WaSetting::current();

        return Inertia::render('Erp/WhatsApp/Settings', [
            'settings' => $settings->only(['enabled', 'url', 'country_code', 'card_template', 'booking_template', 'doctor_template']),
            'hasToken' => (bool) $settings->token,
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'enabled' => 'required|boolean',
            'url' => ['nullable', 'required_if:enabled,true', 'string', 'max:255', 'regex:/^https?:\/\//i'],
            'token' => 'nullable|string|max:500',
            'country_code' => 'required|digits_between:1,4',
            'card_template' => 'required|string|max:1500',
            'booking_template' => 'required|string|max:1500',
            'doctor_template' => 'sometimes|required|string|max:1500',
        ], ['url.required_if' => 'أدخل رابط الربط قبل التفعيل', 'url.regex' => 'الرابط يبدأ بـ http أو https']);

        if (empty($data['token'])) {
            unset($data['token']); // الحقل الفارغ يُبقي الرمز المحفوظ
        }
        WaSetting::current()->fill($data)->save();

        return back()->with('success', 'تم حفظ إعدادات الواتساب');
    }
}
