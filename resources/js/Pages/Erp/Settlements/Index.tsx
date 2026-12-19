import AppLayout from '@/Layouts/app-layout';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, PageHeader, SelectField, ToolbarButton } from '@/Components/hc/ui';
import { money } from '@/lib/utils';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Row = {
    id?: number;
    sales_rep_id: number;
    rep_name?: string;
    rep_code?: string;
    cards_sold?: number;
    sales_total?: number;
    commission_total?: number;
    status?: string;
};

const months = [
    { v: 1, l: 'يناير' },
    { v: 2, l: 'فبراير' },
    { v: 3, l: 'مارس' },
    { v: 4, l: 'أبريل' },
    { v: 5, l: 'مايو' },
    { v: 6, l: 'يونيو' },
    { v: 7, l: 'يوليو' },
    { v: 8, l: 'أغسطس' },
    { v: 9, l: 'سبتمبر' },
    { v: 10, l: 'أكتوبر' },
    { v: 11, l: 'نوفمبر' },
    { v: 12, l: 'ديسمبر' },
];

export default function SettlementsIndex({
    rows = [],
    filters = {},
}: {
    rows?: Row[];
    filters?: { year?: number; month?: number };
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [year, setYear] = useState(filters.year || new Date().getFullYear());
    const [month, setMonth] = useState(filters.month || new Date().getMonth() + 1);
    const [paying, setPaying] = useState(false);

    const applyFilters = () => {
        router.get(route('erp.settlements.index'), { year, month }, { preserveState: true, replace: true });
    };

    const columns: Column<Row>[] = [
        { key: 'name', label: 'المندوب', render: (r) => r.rep_name || '—' },
        { key: 'code', label: 'الكود', render: (r) => <span dir="ltr">{r.rep_code}</span> },
        { key: 'cards', label: 'البطاقات', render: (r) => r.cards_sold ?? 0 },
        { key: 'sales', label: 'إجمالي المبيعات', render: (r) => <span dir="ltr">{money(r.sales_total)}</span> },
        { key: 'commission', label: 'إجمالي العمولة', render: (r) => <span dir="ltr">{money(r.commission_total)}</span> },
        {
            key: 'status',
            label: 'الحالة',
            render: (r) => <Badge tone={r.status === 'paid' ? 'ok' : 'warn'}>{r.status === 'paid' ? 'مدفوعة' : 'معلقة'}</Badge>,
        },
        {
            key: 'actions',
            label: '',
            render: (r) =>
                r.status === 'paid' ? (
                    '—'
                ) : (
                    <ToolbarButton
                        small
                        primary
                        disabled={paying}
                        onClick={() => {
                            if (!window.confirm(`تسديد عمولة ${r.rep_name} بمبلغ ${money(r.commission_total)}؟`)) return;
                            setPaying(true);
                            router.post(
                                route('erp.settlements.pay'),
                                { sales_rep_id: r.sales_rep_id, year: filters.year || year, month: filters.month || month },
                                { preserveScroll: true, onFinish: () => setPaying(false) },
                            );
                        }}
                    >
                        تسديد
                    </ToolbarButton>
                ),
        },
    ];

    return (
        <AppLayout title="التسوية الشهرية">
            <Head title="التسوية الشهرية" />
            <PageHeader title="تسوية عمولات المندوبين" subtitle="حسب المبيعات اليومية خلال الشهر" />
            <Flash message={flash?.success} />

            <Card className="mb-5 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <SelectField label="الشهر" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                        {months.map((m) => (
                            <option key={m.v} value={m.v}>
                                {m.l}
                            </option>
                        ))}
                    </SelectField>
                    <Field label="السنة" type="number" min={2020} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} />
                    <div className="flex items-end">
                        <ToolbarButton className="h-9" onClick={applyFilters}>
                            تطبيق
                        </ToolbarButton>
                    </div>
                </div>
            </Card>

            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={rows} emptyTitle="لا توجد بيانات لهذه الفترة" />
            </Card>
        </AppLayout>
    );
}
