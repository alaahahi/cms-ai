import AppLayout from '@/Layouts/app-layout';
import { Modal, ModalFooter } from '@/Components/hc/modal';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, LinkButton, PageHeader, ToolbarButton } from '@/Components/hc/ui';
import { money } from '@/lib/utils';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Tier = { cards: number | string | null; amount: number | string };

const tiersLabel = (tiers?: Tier[] | null) =>
    tiers?.length
        ? tiers
              .map((t, i) => `${i === tiers.length - 1 ? (i ? 'بعدها' : 'لكل بطاقة') : `${i ? 'ثم' : 'أول'} ${t.cards}`}: ${money(t.amount)}`)
              .join(' · ')
        : null;

type Rep = {
    id: number;
    commission_tiers?: Tier[] | null;
    code?: string;
    is_active?: boolean;
    user?: { name?: string; email?: string; phone_number?: string };
};

export default function SalesRepsIndex({ reps = [] }: { reps?: Rep[] }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const form = useForm({
        name: '',
        email: '',
        phone_number: '',
        password: '',
        code: '',
        is_active: true,
        commission_tiers: [{ cards: null, amount: '' }] as Tier[],
    });

    const tiers = form.data.commission_tiers;
    const setTier = (index: number, patch: Partial<Tier>) =>
        form.setData('commission_tiers', tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)));
    const tierError = Object.entries(form.errors).find(([key]) => key.startsWith('commission_tiers'))?.[1];

    const openForm = (rep?: Rep) => {
        form.clearErrors();
        setEditingId(rep?.id ?? null);
        form.setData({
            name: rep?.user?.name || '',
            email: rep?.user?.email || '',
            phone_number: rep?.user?.phone_number || '',
            password: '',
            code: rep?.code || '',
            is_active: rep ? !!rep.is_active : true,
            commission_tiers: rep?.commission_tiers?.length ? rep.commission_tiers : [{ cards: null, amount: '' }],
        });
        setShowModal(true);
    };

    const columns: Column<Rep>[] = [
        { key: 'name', label: 'الاسم', render: (r) => r.user?.name || '—' },
        { key: 'code', label: 'الكود', render: (r) => <span dir="ltr">{r.code}</span> },
        { key: 'email', label: 'البريد', render: (r) => <span dir="ltr">{r.user?.email}</span> },
        { key: 'phone', label: 'الهاتف', render: (r) => <span dir="ltr">{r.user?.phone_number || '—'}</span> },
        { key: 'commission', label: 'العمولة', render: (r) => tiersLabel(r.commission_tiers) || <Badge tone="warn">غير محددة</Badge> },
        {
            key: 'status',
            label: 'الحالة',
            render: (r) => <Badge tone={r.is_active ? 'ok' : 'warn'}>{r.is_active ? 'نشط' : 'موقوف'}</Badge>,
        },
        {
            key: 'actions',
            label: 'إجراءات',
            render: (r) => (
                <div className="flex justify-center gap-2">
                    <ToolbarButton small onClick={() => openForm(r)}>
                        تعديل
                    </ToolbarButton>
                    {r.is_active && (
                        <LinkButton small primary href={`${route('erp.sales.index')}?rep=${r.id}`}>
                            تسجيل بيع
                        </LinkButton>
                    )}
                </div>
            ),
        },
    ];

    return (
        <AppLayout title="المندوبين">
            <Head title="المندوبين" />
            <PageHeader
                title="المندوبين"
                subtitle="إضافة المندوبين وتعديل بياناتهم"
                actions={
                    <ToolbarButton primary onClick={() => openForm()}>
                        مندوب جديد
                    </ToolbarButton>
                }
            />
            <Flash message={flash?.success} />
            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={reps} emptyTitle="لا يوجد مندوبون بعد" emptyText="أضف أول مندوب من الزر أعلاه" />
            </Card>

            <Modal show={showModal} title={editingId ? 'تعديل مندوب' : 'تسجيل مندوب'} subtitle="بيانات الدخول والحساب" busy={form.processing} onClose={() => setShowModal(false)}>
                <form
                    className="space-y-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        const options = { onSuccess: () => setShowModal(false) };
                        if (editingId) form.put(route('erp.sales-reps.update', editingId), options);
                        else form.post(route('erp.sales-reps.store'), options);
                    }}
                >
                    <Field label="الاسم" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} error={form.errors.name} required />
                    <Field label="البريد" type="email" dir="ltr" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} error={form.errors.email} required />
                    <Field label="الهاتف" dir="ltr" value={form.data.phone_number} onChange={(e) => form.setData('phone_number', e.target.value)} error={form.errors.phone_number} />
                    <Field label="الكود" dir="ltr" value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} error={form.errors.code} />
                    <Field label="كلمة المرور" type="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} error={form.errors.password} required={!editingId} placeholder={editingId ? 'اتركها فارغة للإبقاء على الحالية' : ''} />
                    <fieldset className="space-y-2 rounded-2xl border p-3">
                        <legend className="px-1 text-sm font-semibold">العمولة (مبلغ ثابت لكل بطاقة، تُحسب شهرياً)</legend>
                        {tiers.map((tier, i) => {
                            const last = i === tiers.length - 1;
                            return (
                                <div key={i} className="flex items-end gap-2">
                                    <div className="flex-1">
                                        {last ? (
                                            <Field label="عدد البطاقات" value={i ? 'كل ما بعدها' : 'كل البطاقات'} readOnly tabIndex={-1} className="bg-shell" />
                                        ) : (
                                            <Field label={i ? 'العدد التالي' : 'أول كم بطاقة'} type="number" min={1} value={tier.cards ?? ''} onChange={(e) => setTier(i, { cards: e.target.value })} required />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <Field label="لكل بطاقة (IQD)" type="number" min={0} dir="ltr" value={tier.amount} onChange={(e) => setTier(i, { amount: e.target.value })} required />
                                    </div>
                                    {!last && (
                                        <ToolbarButton small danger onClick={() => form.setData('commission_tiers', tiers.filter((_, x) => x !== i))}>
                                            حذف
                                        </ToolbarButton>
                                    )}
                                </div>
                            );
                        })}
                        {tiers.length < 10 && (
                            <ToolbarButton small onClick={() => form.setData('commission_tiers', [...tiers.slice(0, -1), { cards: '', amount: '' }, ...tiers.slice(-1)])}>
                                + إضافة مرحلة
                            </ToolbarButton>
                        )}
                        {tierError && <p className="text-sm text-red-600">{tierError}</p>}
                    </fieldset>
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                        نشط
                    </label>
                    <ModalFooter>
                        <ToolbarButton type="button" onClick={() => setShowModal(false)}>
                            إلغاء
                        </ToolbarButton>
                        <ToolbarButton type="submit" primary disabled={form.processing}>
                            حفظ
                        </ToolbarButton>
                    </ModalFooter>
                </form>
            </Modal>
        </AppLayout>
    );
}
