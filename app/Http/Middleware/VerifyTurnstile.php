<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

/** يتحقق من رمز Cloudflare Turnstile قبل قبول الفورم */
class VerifyTurnstile
{
    /** مفتاح الموقع إن كانت الحماية مفعّلة */
    public static function siteKey(): ?string
    {
        $config = config('services.turnstile');

        return $config['site_key'] && $config['secret'] ? $config['site_key'] : null;
    }

    public function handle(Request $request, Closure $next)
    {
        if (self::siteKey() && ! $this->passes($request)) {
            throw ValidationException::withMessages(['turnstile' => 'تعذر التحقق من أنك لست روبوتاً، حاول مرة ثانية.']);
        }

        return $next($request);
    }

    private function passes(Request $request): bool
    {
        $token = $request->input('turnstile_token');
        if (! is_string($token) || $token === '') {
            return false;
        }

        try {
            return Http::asForm()->timeout(8)->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                'secret' => config('services.turnstile.secret'),
                'response' => $token,
                'remoteip' => $request->ip(),
            ])->json('success') === true;
        } catch (\Throwable $e) {
            report($e);

            return false;
        }
    }
}
