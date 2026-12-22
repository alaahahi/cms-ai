<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use Tightenco\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return string|null
     */
    public function version(Request $request)
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return mixed[]
     */
    public function share(Request $request)
    {
        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $request->user(),
            ],
            'ziggy' => function () use ($request) {
                return array_merge((new Ziggy)->toArray(), [
                    'location' => $request->url(),
                ]);
            },
            // قوالب الرسائل فقط؛ الرابط والرمز لا يخرجان للواجهة
            'wa' => function () use ($request) {
                if (! $request->user()) {
                    return null;
                }
                $settings = \App\Models\WaSetting::current();

                return ['enabled' => $settings->enabled, 'card' => $settings->card_template, 'booking' => $settings->booking_template, 'doctor' => $settings->doctor_template ?: \App\Models\WaSetting::DOCTOR_TEMPLATE];
            },
            // صفحات المستخدم المقيّد فقط؛ null يعني بلا قيود
            'access' => fn () => RestrictUserType::allowed($request->user()),
            'pendingBookings' => fn () => $request->user() ? \App\Models\AppointmentRequest::where('status', 'pending')->count() : 0,
            'flash' => [
                'message' => session('message'),
                'success' => session('success'),
                'coverageResult' => session('coverageResult'),
            ],
            
        ]);
    }
}
