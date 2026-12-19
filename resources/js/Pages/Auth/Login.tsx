import { Field, ToolbarButton } from '@/Components/hc/ui';
import { Head, useForm } from '@inertiajs/react';
import { CalendarCheck, CreditCard, Wallet } from 'lucide-react';

const POINTS = [
    { icon: CreditCard, text: 'تسجيل البطاقات والمشتركين' },
    { icon: CalendarCheck, text: 'حجز المواعيد ومتابعتها' },
    { icon: Wallet, text: 'مبيعات المندوبين وعمولاتهم' },
];

export default function Login({ status }: { status?: string }) {
    const form = useForm({ email: '', password: '', remember: false });

    return (
        <div className="flex min-h-screen items-center justify-center p-4">
            <Head title="تسجيل الدخول" />
            <div className="bg-surface shadow-card grid w-full max-w-3xl overflow-hidden rounded-[32px] md:grid-cols-2">
                <div className="bg-rail hidden flex-col justify-between gap-8 p-8 text-white md:flex">
                    <span className="grid size-12 place-items-center rounded-2xl bg-white/15 text-lg font-bold">ح</span>
                    <ul className="space-y-4">
                        {POINTS.map((p) => (
                            <li key={p.text} className="flex items-center gap-3 text-sm">
                                <span className="grid size-10 place-items-center rounded-xl bg-white/10">
                                    <p.icon className="size-5" />
                                </span>
                                {p.text}
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-white/70">لوحة تحكم بطاقة الحياة</p>
                </div>
                <div className="p-7 sm:p-9">
                    <h1 className="text-2xl font-bold">بطاقة الحياة</h1>
                    <p className="text-muted mt-1 mb-6 text-sm">تسجيل الدخول للوحة التحكم</p>
                    {status && <p className="text-teal mb-4 text-sm">{status}</p>}
                    <form
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.post(route('login'), { onFinish: () => form.reset('password') });
                        }}
                    >
                        <Field
                            label="البريد الإلكتروني"
                            dir="ltr"
                            autoComplete="username"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            error={form.errors.email}
                            autoFocus
                            required
                        />
                        <Field
                            label="كلمة المرور"
                            type="password"
                            dir="ltr"
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            error={form.errors.password}
                            required
                        />
                        <label className="text-muted flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={form.data.remember} onChange={(e) => form.setData('remember', e.target.checked)} />
                            تذكرني
                        </label>
                        <ToolbarButton type="submit" primary className="h-11 w-full" disabled={form.processing}>
                            {form.processing ? 'جاري الدخول...' : 'تسجيل الدخول'}
                        </ToolbarButton>
                    </form>
                </div>
            </div>
        </div>
    );
}
