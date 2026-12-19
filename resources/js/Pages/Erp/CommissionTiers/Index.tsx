import AppLayout from '@/Layouts/app-layout';
import { Card, Field, Flash, PageHeader, ToolbarButton } from '@/Components/hc/ui';
import { Head, useForm, usePage } from '@inertiajs/react';

type Tier = { max_cards: number | string | null; amount_per_card: number | string };
type Plan = { name?: string; tiers?: Tier[] };

export default function CommissionTiersIndex({ plan, card }: { plan: Plan; card?: { name_ar?: string } | null }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const initialTiers =
        (plan?.tiers || []).map((t) => ({
            max_cards: t.max_cards as number | string | null,
            amount_per_card: Number(t.amount_per_card),
        })) || [];

    const form = useForm({
        tiers: initialTiers.length
            ? initialTiers
            : [
                  { max_cards: 2 as number | string | null, amount_per_card: 15000 },
                  { max_cards: null as number | string | null, amount_per_card: 20000 },
              ],
    });

    const setTier = (index: number, key: keyof Tier, value: string) => {
        const next = form.data.tiers.map((t, i) => (i === index ? { ...t, [key]: value === '' ? null : value } : t));
        form.setData('tiers', next);
    };

    return (
        <AppLayout title="شرائح العمولة">
            <Head title="شرائح العمولة" />
            <PageHeader
                title="شرائح عمولة المندوب"
                subtitle={`${plan?.name || ''} — ${card?.name_ar || 'بطاقة الحياة'} (شهري، قابل للتعديل)`}
            />
            <Flash message={flash?.success} />
            {form.errors.tiers && <p className="mb-3 text-sm text-red-600">{form.errors.tiers}</p>}

            <Card className="space-y-4 p-5">
                <p className="text-muted text-sm">
                    الشرائح تُحسب حسب ترتيب البطاقات خلال الشهر للمندوب. آخر شريحة يمكن ترك عددها فارغاً = مفتوح للنهاية.
                </p>
                <form
                    className="space-y-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        const payload = form.data.tiers.map((t, i) => ({
                            max_cards:
                                i === form.data.tiers.length - 1 && (t.max_cards === '' || t.max_cards === null)
                                    ? null
                                    : t.max_cards === '' || t.max_cards === null
                                      ? null
                                      : Number(t.max_cards),
                            amount_per_card: Number(t.amount_per_card),
                        }));
                        form.transform(() => ({ tiers: payload }));
                        form.put(route('erp.commission-tiers.update'), {
                            preserveScroll: true,
                        });
                    }}
                >
                    {form.data.tiers.map((tier, index) => (
                        <div key={index} className="grid grid-cols-1 gap-3 bg-shell rounded-2xl border p-3 sm:grid-cols-12 sm:items-end">
                            <div className="sm:col-span-1">
                                <span className="text-xs font-semibold text-slate-500">#{index + 1}</span>
                            </div>
                            <div className="sm:col-span-4">
                                <Field
                                    label="عدد البطاقات في الشريحة"
                                    type="number"
                                    value={tier.max_cards ?? ''}
                                    onChange={(e) => setTier(index, 'max_cards', e.target.value)}
                                    placeholder={index === form.data.tiers.length - 1 ? 'مفتوح' : ''}
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <Field
                                    label="عمولة البطاقة (IQD)"
                                    type="number"
                                    dir="ltr"
                                    value={tier.amount_per_card}
                                    onChange={(e) => setTier(index, 'amount_per_card', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="sm:col-span-3">
                                <ToolbarButton
                                    danger
                                    className="h-9 w-full justify-center"
                                    type="button"
                                    disabled={form.data.tiers.length <= 1}
                                    onClick={() => {
                                        if (form.data.tiers.length <= 1) return;
                                        form.setData(
                                            'tiers',
                                            form.data.tiers.filter((_, i) => i !== index),
                                        );
                                    }}
                                >
                                    حذف
                                </ToolbarButton>
                            </div>
                        </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                        <ToolbarButton
                            type="button"
                            onClick={() => form.setData('tiers', [...form.data.tiers, { max_cards: 1, amount_per_card: 15000 }])}
                        >
                            + شريحة
                        </ToolbarButton>
                        <ToolbarButton type="submit" primary disabled={form.processing}>
                            حفظ الشرائح
                        </ToolbarButton>
                    </div>
                </form>
            </Card>
        </AppLayout>
    );
}
