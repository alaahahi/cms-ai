import AppLayout from '@/Layouts/app-layout';
import { Modal, ModalFooter } from '@/Components/hc/modal';
import { DataTable, PaginationBar, type Column, type Paginated } from '@/Components/hc/table';
import { Card, Field, Flash, PageHeader, SelectField, TextAreaField, ToolbarButton } from '@/Components/hc/ui';
import { money, today } from '@/lib/utils';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

type Rep = { id: number; user?: { name?: string } };
type CardType = { id: number; name_ar?: string };
type Sale = {
    id: number;
    sale_date?: string;
    cards_count?: number;
    unit_price?: number;
    amount?: number;
    sales_rep?: { user?: { name?: string } };
    card?: { name_ar?: string };
    commission?: { amount?: number };
};

export default function SalesIndex({
    reps = [],
    sales,
    cards = [],
    defaultCardId = null,
    cardPrice = 75,
    filters = {},
}: {
    reps?: Rep[];
    sales: Paginated<Sale> | Sale[];
    cards?: CardType[];
    defaultCardId?: number | string | null;
    cardPrice?: number | string;
    filters?: { sales_rep_id?: string; from?: string; to?: string; per_page?: number };
}) {
    const { url: pageUrl, props } = usePage();
    const flash = (props as { flash?: { success?: string } }).flash;
    const [showModal, setShowModal] = useState(false);
    const [filterRep, setFilterRep] = useState(filters.sales_rep_id || '');
    const [filterFrom, setFilterFrom] = useState(filters.from || '');
    const [filterTo, setFilterTo] = useState(filters.to || '');

    const lockedCardPrice = Number(cardPrice) || 75;
    const pager = Array.isArray(sales) ? null : sales;
    const rows = useMemo(() => (Array.isArray(sales) ? sales : sales?.data || []), [sales]);

    const form = useForm({
        sales_rep_id: '',
        card_id: defaultCardId || '',
        cards_count: 1,
        sale_date: today(),
        notes: '',
    });

    const openSale = (repId = '') => {
        form.clearErrors();
        form.setData({ sales_rep_id: repId, card_id: defaultCardId || '', cards_count: 1, sale_date: today(), notes: '' });
        setShowModal(true);
    };

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('new') || params.get('rep')) openSale(params.get('rep') || '');
    }, [pageUrl]);

    const totalAmount = (Number(form.data.cards_count) || 0) * lockedCardPrice;

    const filterQuery = () => ({
        sales_rep_id: filterRep || undefined,
        from: filterFrom || undefined,
        to: filterTo || undefined,
        per_page: filters.per_page || 15,
    });

    const applyFilters = () => {
        router.get(route('erp.sales.index'), { ...filterQuery(), page: 1 }, { preserveState: true, replace: true });
    };

    const columns: Column<Sale>[] = [
        { key: 'date', label: 'التاريخ', render: (s) => s.sale_date || '—' },
        { key: 'rep', label: 'المندوب', render: (s) => s.sales_rep?.user?.name || '—' },
        { key: 'card', label: 'البطاقة', render: (s) => s.card?.name_ar || 'بطاقة الحياة' },
        { key: 'count', label: 'عدد البطاقات', render: (s) => s.cards_count ?? 0 },
        { key: 'price', label: 'سعر البطاقة', render: (s) => <span dir="ltr">{money(s.unit_price)}</span> },
        { key: 'amount', label: 'المبلغ', render: (s) => <span dir="ltr">{money(s.amount)}</span> },
        { key: 'commission', label: 'العمولة', render: (s) => <span dir="ltr">{money(s.commission?.amount)}</span> },
    ];

    return (
        <AppLayout title="المبيعات اليومية">
            <Head title="المبيعات اليومية" />
            <PageHeader
                title="المبيعات اليومية"
                subtitle="تسجيل بطاقات المندوب والسعر والعمولة تلقائياً"
                actions={
                    <ToolbarButton primary onClick={() => openSale()}>
                        بيع جديد
                    </ToolbarButton>
                }
            />
            <Flash message={flash?.success} />

            <Card className="mb-5 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <SelectField label="المندوب" value={filterRep} onChange={(e) => { setFilterRep(e.target.value); }}>
                        <option value="">كل المندوبين</option>
                        {reps.map((rep) => (
                            <option key={rep.id} value={rep.id}>
                                {rep.user?.name}
                            </option>
                        ))}
                    </SelectField>
                    <Field label="من تاريخ" type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} />
                    <Field label="إلى تاريخ" type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} />
                    <div className="flex items-end gap-2">
                        <ToolbarButton className="h-9" onClick={applyFilters}>
                            تطبيق
                        </ToolbarButton>
                        <Link href={route('erp.commission-tiers.edit')} className="bg-ink/5 inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold">
                            شرائح العمولة
                        </Link>
                    </div>
                </div>
            </Card>

            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={rows} emptyTitle="لا توجد مبيعات" emptyText="سجّل أول بيع يومي للمندوب" />
                {pager && <PaginationBar pager={pager} baseUrl={route('erp.sales.index')} query={filterQuery()} />}
            </Card>

            <Modal show={showModal} title="بيع يومي" subtitle="عدد البطاقات وسعر البيع" busy={form.processing} onClose={() => setShowModal(false)}>
                <form
                    className="space-y-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(route('erp.sales.store'), { onSuccess: () => setShowModal(false) });
                    }}
                >
                    <SelectField
                        label="المندوب"
                        value={form.data.sales_rep_id}
                        onChange={(e) => form.setData('sales_rep_id', e.target.value)}
                        error={form.errors.sales_rep_id}
                        required
                    >
                        <option value="" disabled>
                            اختر المندوب
                        </option>
                        {reps.map((rep) => (
                            <option key={rep.id} value={rep.id}>
                                {rep.user?.name}
                            </option>
                        ))}
                    </SelectField>
                    <SelectField label="نوع البطاقة" value={String(form.data.card_id)} onChange={(e) => form.setData('card_id', e.target.value)}>
                        {cards.map((card) => (
                            <option key={card.id} value={card.id}>
                                {card.name_ar}
                            </option>
                        ))}
                    </SelectField>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="التاريخ" type="date" value={form.data.sale_date} onChange={(e) => form.setData('sale_date', e.target.value)} required />
                        <Field
                            label="عدد البطاقات"
                            type="number"
                            min={1}
                            value={form.data.cards_count}
                            onChange={(e) => form.setData('cards_count', Number(e.target.value))}
                            required
                        />
                    </div>
                    <Field label="سعر البطاقة (IQD) — من الإعدادات" value={money(lockedCardPrice)} readOnly className="bg-shell" dir="ltr" />
                    <p className="text-muted text-sm">
                        الإجمالي: <strong dir="ltr">{money(totalAmount)}</strong>
                    </p>
                    <TextAreaField label="ملاحظات" rows={2} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                    <ModalFooter>
                        <ToolbarButton type="button" onClick={() => setShowModal(false)}>
                            إلغاء
                        </ToolbarButton>
                        <ToolbarButton type="submit" primary disabled={form.processing}>
                            {form.processing ? 'جاري الحفظ...' : 'حفظ البيع'}
                        </ToolbarButton>
                    </ModalFooter>
                </form>
            </Modal>
        </AppLayout>
    );
}
