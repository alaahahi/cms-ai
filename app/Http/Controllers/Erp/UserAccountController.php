<?php

namespace App\Http\Controllers\Erp;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

/** حسابات الدخول للوحة: مدير أو مدخل بطاقات ومواعيد — للمدير فقط */
class UserAccountController extends Controller
{
    /** نوع الحساب => اسمه للعرض */
    private const TYPES = ['erp_entry' => 'إدخال بطاقات ومواعيد', 'admin' => 'مدير'];

    public function index(Request $request)
    {
        $this->authorizeAdmin($request);
        $types = UserType::whereIn('name', array_keys(self::TYPES))->pluck('id', 'name');

        return Inertia::render('Erp/Users/Index', [
            'users' => User::whereIn('type_id', $types->values())->with('userType:id,name')->orderByDesc('id')->get()
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'type' => $user->userType?->name,
                    'created_at' => $user->created_at?->format('Y-m-d'),
                    'self' => $user->id === $request->user()->id,
                ]),
            'types' => collect(self::TYPES)->map(fn ($label, $value) => ['value' => $value, 'label' => $label])->values(),
        ]);
    }

    public function store(Request $request)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')],
            'password' => ['required', 'string', Password::min(8)->letters()->numbers()],
            'type' => ['required', Rule::in(array_keys(self::TYPES))],
        ], [
            'email.unique' => 'هذا البريد مستخدم لحساب آخر',
            'password.min' => 'كلمة المرور 8 أحرف على الأقل',
            'password.letters' => 'كلمة المرور يجب أن تحتوي حروفاً',
            'password.numbers' => 'كلمة المرور يجب أن تحتوي أرقاماً',
        ], ['name' => 'الاسم', 'email' => 'البريد', 'password' => 'كلمة المرور', 'type' => 'النوع']);

        $type = UserType::firstOrCreate(['name' => $data['type']]);
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'type_id' => $type->id,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();
        Log::info('ERP user created', ['user_id' => $user->id, 'type' => $data['type'], 'by' => $request->user()->id]);

        return back()->with('success', 'تم إنشاء حساب '.$user->name);
    }

    /** يحذف حسابات الإدخال فقط، ولا يحذف المدير نفسه */
    public function destroy(Request $request, int $id)
    {
        $this->authorizeAdmin($request);
        $user = User::with('userType')->findOrFail($id);
        abort_unless($user->userType?->name === 'erp_entry' && $user->id !== $request->user()->id, 403);
        $user->delete();
        Log::info('ERP user deleted', ['user_id' => $id, 'by' => $request->user()->id]);

        return back()->with('success', 'تم حذف الحساب');
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless(UserType::whereKey($request->user()?->type_id)->where('name', 'admin')->exists(), 403);
    }
}
