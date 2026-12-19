<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\UserType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

/** تشغيل الـ migrations وقراءة اللوج — للمدير فقط */
class MaintenanceController extends Controller
{
    /** أقصى ما يُعرض من آخر الملف */
    private const TAIL_BYTES = 100000;

    public function index(Request $request)
    {
        $this->authorizeAdmin($request);

        $path = $this->logPath();
        $size = $path ? filesize($path) : 0;
        $log = '';
        if ($size) {
            $log = (string) file_get_contents($path, false, null, max(0, $size - self::TAIL_BYTES));
            $log = mb_convert_encoding($log, 'UTF-8', 'UTF-8'); // القطع قد يقسم حرفاً
        }

        return Inertia::render('Erp/Maintenance/Index', [
            'log' => $log,
            'logFile' => $path ? basename($path) : null,
            'logSize' => $size,
            'output' => session('migrateOutput'),
        ]);
    }

    public function migrate(Request $request)
    {
        $this->authorizeAdmin($request);

        try {
            $code = Artisan::call('migrate', ['--force' => true]);
            $output = trim(Artisan::output());
        } catch (\Throwable $e) {
            report($e);
            $code = 1;
            $output = $e->getMessage();
        }
        Log::info('Migrations run from settings', ['user' => $request->user()->id, 'exit' => $code]);

        return back()
            ->with('success', $code === 0 ? 'تم تشغيل التحديثات' : 'فشل التشغيل، راجع النتيجة')
            ->with('migrateOutput', $output ?: 'لا يوجد شيء جديد');
    }

    public function clearLog(Request $request)
    {
        $this->authorizeAdmin($request);

        foreach (File::glob(storage_path('logs/laravel*.log')) as $file) {
            File::put($file, '');
        }
        Log::info('Log cleared from settings', ['user' => $request->user()->id]);

        return back()->with('success', 'تم مسح اللوج');
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless(UserType::whereKey($request->user()?->type_id)->where('name', 'admin')->exists(), 403);
    }

    /** أحدث ملف لوج */
    private function logPath(): ?string
    {
        return collect(File::glob(storage_path('logs/laravel*.log')))->sortByDesc(fn ($file) => filemtime($file))->first();
    }
}
