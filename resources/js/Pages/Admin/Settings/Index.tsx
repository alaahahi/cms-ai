import AppLayout from '@/Layouts/app-layout';
import { Card, Field, Flash, PageHeader, TextAreaField, ToolbarButton } from '@/Components/hc/ui';
import { Head, useForm, usePage } from '@inertiajs/react';

type Setting = { id?: number; key?: string; value?: string; description?: string };

const LABELS: Record<string, string> = { card_price: 'سعر البطاقة', card_expiry_date: 'تاريخ صلاحية البطاقة' };

export default function SettingsIndex({
    settings = [],
    cardPrice = '',
    cardExpiry = '',
}: {
    settings?: Setting[];
    cardPrice?: number | string;
    cardExpiry?: string | null;
}) {
    const card = useForm({ card_price: String(cardPrice), card_expiry_date: cardExpiry || '' });
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const form = useForm({
        id: '',
        key: '',
        value: '',
        description: '',
    });

    return (
        <AppLayout title="إعدادات التطبيق">
            <Head title="إعدادات التطبيق" />
            <PageHeader title="إدارة إعدادات التطبيق" subtitle="سعر البطاقة وباقي إعدادات النظام" />
            <Flash message={flash?.success} />

            <Card className="mb-5 p-5">
                <h2 className="mb-3 font-bold">البطاقة</h2>
                <form
                    className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (card.data.card_expiry_date && card.data.card_expiry_date !== (cardExpiry || '') && !window.confirm(`تاريخ الصلاحية ${card.data.card_expiry_date} سيطبَّق على كل البطاقات الحالية. متابعة؟`)) return;
                        card.post(route('settings.card'), { preserveScroll: true });
                    }}
                >
                    <Field label="سعر البطاقة (IQD)" type="number" min={0} dir="ltr" value={card.data.card_price} onChange={(e) => card.setData('card_price', e.target.value)} error={card.errors.card_price} required />
                    <Field label="تاريخ صلاحية البطاقة" type="date" value={card.data.card_expiry_date} onChange={(e) => card.setData('card_expiry_date', e.target.value)} error={card.errors.card_expiry_date} />
                    <ToolbarButton type="submit" primary disabled={card.processing}>
                        حفظ
                    </ToolbarButton>
                </form>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
                <Card className="p-5">
                    <form
                        className="space-y-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.post(route('settings.update'), { forceFormData: true });
                        }}
                    >
                        <Field label="المفتاح" dir="ltr" value={form.data.key} onChange={(e) => form.setData('key', e.target.value)} required />
                        <Field label="القيمة" value={form.data.value} onChange={(e) => form.setData('value', e.target.value)} required />
                        <TextAreaField
                            label="الوصف"
                            rows={2}
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                        <ToolbarButton type="submit" primary disabled={form.processing}>
                            حفظ الإعداد
                        </ToolbarButton>
                    </form>
                </Card>

                <Card className="overflow-hidden">
                    <div className="border-b px-4 py-3 text-sm font-semibold">الإعدادات الحالية</div>
                    <ul className="divide-y">
                        {settings.map((s) => (
                            <li key={s.id || s.key} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                                <div>
                                    <p className="font-semibold">{LABELS[s.key || ''] ?? s.key}</p>
                                    <p className="text-muted-foreground" dir="ltr">
                                        {s.value}
                                    </p>
                                    {s.description && <p className="mt-1 text-muted text-xs">{s.description}</p>}
                                </div>
                                <ToolbarButton
                                    small
                                    onClick={() =>
                                        form.setData({
                                            id: String(s.id || ''),
                                            key: s.key || '',
                                            value: s.value || '',
                                            description: s.description || '',
                                        })
                                    }
                                >
                                    تعديل
                                </ToolbarButton>
                            </li>
                        ))}
                        {!settings.length && <li className="px-4 py-8 text-center text-slate-500">لا توجد إعدادات</li>}
                    </ul>
                </Card>
            </div>
        </AppLayout>
    );
}
