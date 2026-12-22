import { Badge, Card, Field, Flash, PageHeader, SelectField, ToolbarButton } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Account = { id: number; name: string; email: string; type: string | null; created_at?: string; self: boolean };
type TypeOption = { value: string; label: string };

export default function Users({ users = [], types = [] }: { users?: Account[]; types?: TypeOption[] }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const form = useForm({ name: '', email: '', password: '', type: 'erp_entry' });
    const [show, setShow] = useState(false);
    const [busyId, setBusyId] = useState<number | null>(null);
    const label = (type: string | null) => types.find((t) => t.value === type)?.label ?? type ?? '—';

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('erp.users.store'), { preserveScroll: true, onSuccess: () => form.reset('name', 'email', 'password') });
    };

    const remove = (user: Account) => {
        if (!window.confirm(`حذف حساب ${user.name}؟ لن يستطيع الدخول بعدها.`)) return;
        router.delete(route('erp.users.destroy', user.id), { preserveScroll: true, onStart: () => setBusyId(user.id), onFinish: () => setBusyId(null) });
    };

    return (
        <AppLayout title="المستخدمون">
            <Head title="المستخدمون" />
            <PageHeader title="المستخدمون" subtitle="حسابات الدخول للوحة: مدير، أو مدخل بطاقات ومواعيد بصلاحيات محدودة" />
            <Flash message={flash?.success} />

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <Card className="space-y-4 p-5">
                    <h2 className="font-bold">حساب جديد</h2>
                    <form className="space-y-3" onSubmit={submit}>
                        <Field label="الاسم *" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} error={form.errors.name} required />
                        <Field label="البريد الإلكتروني *" type="email" dir="ltr" autoComplete="off" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} error={form.errors.email} required />
                        <div>
                            <div className="relative">
                                <Field label="كلمة المرور * (8 أحرف: حروف وأرقام)" type={show ? 'text' : 'password'} dir="ltr" autoComplete="new-password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} error={form.errors.password} required />
                                <button type="button" aria-label={show ? 'إخفاء' : 'إظهار'} className="text-muted absolute end-3 top-9" onClick={() => setShow((v) => !v)}>
                                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                            </div>
                        </div>
                        <SelectField label="الصلاحية" value={form.data.type} onChange={(e) => form.setData('type', e.target.value)} error={form.errors.type}>
                            {types.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </SelectField>
                        <p className="text-muted text-xs">
                            «إدخال بطاقات ومواعيد»: يرى البطاقات (إدخال وتعديل وعقود) والمواعيد وطلباتها فقط، بدون المندوبين والعمولات والمبيعات والإعدادات والحذف.
                        </p>
                        <ToolbarButton type="submit" primary className="w-full" disabled={form.processing}>
                            {form.processing ? 'جارِ الإنشاء…' : 'إنشاء الحساب'}
                        </ToolbarButton>
                    </form>
                </Card>

                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[460px] text-sm">
                            <thead>
                                <tr className="bg-shell text-muted border-b text-center text-xs">
                                    <th className="px-3 py-2.5">الاسم</th>
                                    <th className="px-3 py-2.5">البريد</th>
                                    <th className="px-3 py-2.5">الصلاحية</th>
                                    <th className="px-3 py-2.5" />
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user) => (
                                    <tr key={user.id} className="hover:bg-shell border-b text-center last:border-0">
                                        <td className="px-3 py-2.5 font-semibold">
                                            {user.name} {user.self && <span className="text-muted text-xs font-normal">(أنت)</span>}
                                        </td>
                                        <td className="px-3 py-2.5" dir="ltr">
                                            {user.email}
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <Badge tone={user.type === 'admin' ? 'warn' : 'ok'}>{label(user.type)}</Badge>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            {user.type === 'erp_entry' && !user.self && (
                                                <ToolbarButton small danger disabled={busyId === user.id} onClick={() => remove(user)}>
                                                    حذف
                                                </ToolbarButton>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </AppLayout>
    );
}
