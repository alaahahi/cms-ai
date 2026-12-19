import AppLayout from '@/Layouts/app-layout';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, StatCard, PageHeader, SelectField, ToolbarButton } from '@/Components/hc/ui';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Row = {
    id: number;
    card_number?: string;
    name?: string;
    phone?: string;
    status?: string;
    status_label?: string;
    type?: string;
    start_date?: string;
    end_date?: string;
    source?: string;
    created_at?: string;
};

type Summary = {
    total?: number;
    pending?: number;
    active?: number;
    expired?: number;
    cancelled?: number;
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

const statusLabel = (status?: string) =>
    ({ pending: 'معلق', active: 'نشط', expired: 'منتهي', cancelled: 'ملغي' } as Record<string, string>)[String(status || '')] ||
    status ||
    '—';

const statusTone = (status?: string): 'ok' | 'warn' | 'danger' | 'default' => {
    const s = String(status || '').toLowerCase();
    if (s === 'active') return 'ok';
    if (s === 'pending') return 'warn';
    if (s === 'cancelled' || s === 'expired') return 'danger';
    return 'default';
};

export default function SubscriptionsReport({
    rows = [],
    summary = {},
    filters = {},
    statusOptions = ['pending', 'active', 'expired', 'cancelled'],
}: {
    rows?: Row[];
    summary?: Summary;
    filters?: { year?: number; month?: number; status?: string | null };
    statusOptions?: string[];
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [year, setYear] = useState(filters.year || new Date().getFullYear());
    const [month, setMonth] = useState(filters.month || new Date().getMonth() + 1);
    const [status, setStatus] = useState(filters.status || '');

    const filterQuery = () => ({
        year,
        month,
        status: status || undefined,
    });

    const applyFilters = () => {
        router.get(route('erp.reports.subscriptions.index'), filterQuery(), { preserveState: true, replace: true });
    };

    const exportExcel = () => {
        const params = new URLSearchParams();
        params.set('year', String(year));
        params.set('month', String(month));
        if (status) params.set('status', status);
        window.location.href = `${route('erp.reports.subscriptions.export')}?${params.toString()}`;
    };

    const columns: Column<Row>[] = [
        { key: 'card', label: 'رقم البطاقة', render: (r) => <span dir="ltr">{r.card_number || '—'}</span> },
        { key: 'name', label: 'الاسم', render: (r) => r.name || '—' },
        { key: 'phone', label: 'الهاتف', render: (r) => <span dir="ltr">{r.phone || '—'}</span> },
        {
            key: 'status',
            label: 'الحالة',
            render: (r) => <Badge tone={statusTone(r.status)}>{r.status_label || statusLabel(r.status)}</Badge>,
        },
        { key: 'type', label: 'النوع', render: (r) => r.type || '—' },
        { key: 'start', label: 'البداية', render: (r) => <span dir="ltr">{r.start_date || '—'}</span> },
        { key: 'end', label: 'النهاية', render: (r) => <span dir="ltr">{r.end_date || '—'}</span> },
        { key: 'source', label: 'المصدر', render: (r) => r.source || '—' },
        { key: 'created', label: 'تاريخ الإنشاء', render: (r) => <span dir="ltr">{r.created_at || '—'}</span> },
    ];

    return (
        <AppLayout title="تقرير الاشتراكات">
            <Head title="تقرير الاشتراكات" />
            <PageHeader title="تقرير الاشتراكات الشهري" subtitle="تصفية حسب الشهر والسنة مع تصدير Excel" />
            <Flash message={flash?.success} />

            <Card className="mb-5 p-4">
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    <SelectField label="الشهر" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                        {months.map((m) => (
                            <option key={m.v} value={m.v}>
                                {m.l}
                            </option>
                        ))}
                    </SelectField>
                    <Field label="السنة" type="number" min={2020} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} />
                    <SelectField label="الحالة" value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">الكل</option>
                        {statusOptions.map((st) => (
                            <option key={st} value={st}>
                                {statusLabel(st)}
                            </option>
                        ))}
                    </SelectField>
                    <div className="flex items-end gap-2 sm:col-span-2">
                        <ToolbarButton className="h-11" onClick={applyFilters}>
                            تطبيق
                        </ToolbarButton>
                        <ToolbarButton className="h-11" primary onClick={exportExcel}>
                            تصدير Excel
                        </ToolbarButton>
                    </div>
                </div>
            </Card>

            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <StatCard label="الإجمالي" value={summary.total ?? 0} />
                <StatCard label="نشط" value={summary.active ?? 0} />
                <StatCard label="معلق" value={summary.pending ?? 0} />
                <StatCard label="منتهي" value={summary.expired ?? 0} />
                <StatCard label="ملغي" value={summary.cancelled ?? 0} />
            </div>

            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={rows} emptyTitle="لا توجد اشتراكات لهذه الفترة" />
            </Card>
        </AppLayout>
    );
}
