<?php
namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use App\Models\AppSettings;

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
        ]);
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
