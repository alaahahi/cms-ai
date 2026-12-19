<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Middleware\VerifyTurnstile;
use App\Support\Phone;
use App\Models\AppointmentRequest;
use App\Models\AssistantNode;
use App\Models\DoctorShift;
use App\Support\CardNumber;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use App\Models\PendingRequest;
use App\Models\Profile;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/** واجهة المساعد في الموقع العام — بدون تسجيل دخول */
class WidgetController extends Controller
{
    public function bootstrap()
    {
        return response()->json([
            'title' => 'مساعد بطاقة الحياة',
            'welcome' => 'أهلاً بك 👋 كيف أقدر أساعدك؟',
            'nodes' => $this->children(null),
            'doctors' => DoctorShift::doctors(),
            'turnstile' => VerifyTurnstile::siteKey(),
        ]);
    }

    public function nodes(int $id)
    {
        AssistantNode::where('is_active', true)->where('kind', 'category')->findOrFail($id);

        return response()->json(['nodes' => $this->children($id)]);
    }

    /** هل رقم البطاقة مسجّل؟ يُرجع اسم صاحبها فقط */
    public function cardCheck(Request $request)
    {
        $request->merge(['card_number' => CardNumber::normalize($request->input('card_number'))]);
        $number = $request->validate(
            ['card_number' => ['required', 'string', 'regex:/^[0-9]{1,30}$/']],
            ['card_number.regex' => 'رقم البطاقة أرقام فقط'],
            ['card_number' => 'رقم البطاقة']
        )['card_number'];

        [$registered, $name] = $this->findCard($number);

        return response()->json(['registered' => $registered, 'name' => $name]);
    }

    public function cardRequest(Request $request)
    {
        // الأرقام العربية تُقبل وتُخزّن لاتينية
        $request->merge(['phone' => Phone::normalize($request->input('phone'))]);

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'phone' => ['required', 'string', 'regex:'.Phone::REGEX],
            'location' => 'required|string|max:255',
            'address' => 'required|string|max:500',
            'website' => 'nullable|string', // فخ للبرامج الآلية: الحقل مخفي عن الزائر
        ], ['phone.regex' => Phone::MESSAGE], [
            'name' => 'الاسم', 'phone' => 'رقم الهاتف', 'location' => 'الموقع', 'address' => 'العنوان',
        ]);

        if (empty($data['website'])) {
            $pending = new PendingRequest([
                'name' => $data['name'],
                'phone' => $data['phone'],
                'address' => $data['address'],
                'source' => 'assistant',
            ]);
            $pending->location = $data['location'];
            $pending->save();

            for ($page = 1; Cache::has("pending_requests_all_page_{$page}"); $page++) {
                Cache::forget("pending_requests_all_page_{$page}");
            }
        }

        return response()->json(['message' => 'وصلنا طلبك، وسنتواصل معك قريباً.'], 201);
    }

    public function appointmentRequest(Request $request)
    {
        $request->merge([
            'phone' => Phone::normalize($request->input('phone')),
            'card_number' => CardNumber::normalize($request->input('card_number')) ?: null,
        ]);

        $doctors = collect(DoctorShift::doctors())->keyBy('name');

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'phone' => ['required', 'string', 'regex:'.Phone::REGEX],
            // من يكتب رقم بطاقة يجب أن تكون مسجلة بالنظام
            'card_number' => ['nullable', 'bail', 'string', 'regex:/^[0-9]{1,30}$/', function ($attribute, $value, $fail) {
                if (! $this->findCard($value)[0]) {
                    $fail('هذه البطاقة غير مسجلة. تأكد من الرقم أو اتركه فارغاً.');
                }
            }],
            'doctor_name' => ['required', 'string', Rule::in($doctors->keys())],
            'date' => 'required|date_format:Y-m-d|after_or_equal:today|before_or_equal:'.today()->addDays(60)->toDateString(),
            'slot' => ['required', 'string', Rule::in($doctors->get((string) $request->input('doctor_name'))['slots'] ?? [])],
            'website' => 'nullable|string',
        ], [
            'phone.regex' => Phone::MESSAGE,
            'card_number.regex' => 'رقم البطاقة أرقام فقط',
            'date.after_or_equal' => 'اختر يوماً قادماً',
            'date.before_or_equal' => 'الحجز متاح خلال 60 يوماً',
            'slot.in' => 'هذا الوقت خارج دوام الطبيب',
        ], [
            'name' => 'الاسم', 'phone' => 'رقم الهاتف', 'doctor_name' => 'الطبيب', 'date' => 'اليوم', 'slot' => 'الوقت',
        ]);

        // وقت من اليوم مضى بدايته لا يُقبل
        if (Carbon::parse($data['date'].' '.explode('-', $data['slot'])[0])->isPast()) {
            throw ValidationException::withMessages(['slot' => 'هذا الوقت مضى، اختر وقتاً لاحقاً']);
        }

        if (empty($data['website'])) {
            // تكرار نفس الطلب لا يُنشئ سطراً جديداً
            AppointmentRequest::firstOrCreate(
                ['phone' => $data['phone'], 'doctor_name' => $data['doctor_name'], 'date' => Carbon::parse($data['date']), 'slot' => $data['slot'], 'status' => 'pending'],
                ['name' => $data['name'], 'card_number' => $data['card_number'] ?? null]
            );
        }

        return response()->json(['message' => 'وصلنا طلب الحجز، وسنتصل بك للتأكيد.'], 201);
    }

    private function children(?int $parentId): array
    {
        return AssistantNode::where('is_active', true)->where('parent_id', $parentId)->ordered()->get()
            ->map(fn (AssistantNode $node) => [
                'id' => $node->id,
                'kind' => $node->kind,
                'label' => $node->label,
                'body' => $node->body,
                'url' => $node->kind === 'link' ? $node->url : null,
                'items' => $node->kind === 'doctors'
                    ? collect(config('erp_doctors', []))->map(fn ($d) => ['name' => $d['name'], 'detail' => $d['specialty'] ?? ''])->values()
                    : [],
            ])->all();
    }

    /** @return array{0: bool, 1: ?string} هل البطاقة مسجلة، واسم صاحبها */
    private function findCard(string $number): array
    {
        // الملغاة (results = 2) تُعامل كغير مسجلة
        $name = Profile::where('card_number', $number)
            ->where(fn ($q) => $q->whereNull('results')->orWhere('results', '!=', 2))
            ->value('name');

        $subscription = $name ? null : Subscription::with('members')
            ->where('subscription_number', $number)
            ->where('status', '!=', Subscription::STATUS_CANCELLED)
            ->first();
        $name = $name ?: $subscription?->members->firstWhere('relation', 'self')?->name;

        return [(bool) ($name || $subscription), $name];
    }
}
