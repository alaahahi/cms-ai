<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/** يقيّد أنواع مستخدمين معيّنة بقائمة صفحات مسموحة (config/erp_access.php) */
class RestrictUserType
{
    /** الأنماط المسموحة للمستخدم، أو null إن لم يكن مقيّداً */
    public static function allowed(?object $user): ?array
    {
        $type = $user?->userType?->name;

        return $type ? config("erp_access.{$type}") : null;
    }

    public function handle(Request $request, Closure $next)
    {
        $route = $request->route();
        $allowed = $route && in_array('auth', $route->gatherMiddleware(), true) ? self::allowed($request->user()) : null;
        if ($allowed === null) {
            return $next($request);
        }

        $name = (string) $route->getName();
        if (in_array($name, ['erp.dashboard', 'dashboard'], true)) {
            return redirect()->route('erp.subscriptions.index');
        }
        abort_unless($name !== '' && Str::is($allowed, $name), 403, 'ليست لديك صلاحية لهذه الصفحة');

        return $next($request);
    }
}
