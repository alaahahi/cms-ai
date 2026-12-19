<?php
namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use App\Models\AppSettings;
use App\Models\Subscription;

class AppSettingsController extends Controller
{
    /**
     * عرض صفحة الإعدادات.
     */
    public function index()
    {
        $settings = DB::table('app_settings')->get();
        return Inertia::render('Admin/Settings/Index', [
            'settings' => $settings,
            'cardPrice' => AppSettings::cardPrice(),
            'cardExpiry' => AppSettings::cardExpiry(),
        ]);
    }

    /** سعر البطاقة وتاريخ صلاحيتها */
    public function card(Request $request)
    {
        $data = $request->validate([
            'card_price' => 'required|numeric|min:0|max:1000000000',
            'card_expiry_date' => 'nullable|date_format:Y-m-d',
        ]);

        foreach ([AppSettings::KEY_CARD_PRICE, AppSettings::KEY_CARD_EXPIRY] as $key) {
            AppSettings::updateOrCreate(['key' => $key], ['value' => (string) ($data[$key] ?? ''), 'type' => 'string']);
        }

        // الصلاحية موحّدة: تطبَّق على كل البطاقات غير الملغاة
        if (! empty($data['card_expiry_date'])) {
            Subscription::query()->where('status', '!=', Subscription::STATUS_CANCELLED)->update(['end_date' => $data['card_expiry_date']]);
        }

        return back()->with('success', 'تم حفظ سعر البطاقة وصلاحيتها');
    }

    /**
     * حفظ أو تحديث إعداد.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'key' => 'required|string|max:255',
            'value' => 'required|string',
            'image' => 'nullable|image|mimes:jpg,jpeg,webp,png|max:2048',
            'description' => 'nullable|string',
        ]);

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('settings', 'public');
            $validated['value'] = $path;
        }

        AppSettings::updateOrCreate(
            ['key' => $validated['key']],
            [
                'value' => $validated['value'],
                'description' => $validated['description'] ?? null,
                'type' => $request->hasFile('image') ? 'image' : 'string',
            ]
        );

        return redirect()->back()->with('success', 'Setting updated successfully.');
    }
}
