import AppLayout from '@/Layouts/app-layout';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, StatCard, PageHeader, SelectField, ToolbarButton } from '@/Components/hc/ui';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Row = {
    id: number;
    start?: string;
    end?: string;
    card_id?: string;
    profile_name?: string;
    doctor?: string;
    is_come?: boolean;
    source?: string;
    booker?: string;
};

type Summary = {
    total?: number;
    completed?: number;
    pending?: number;
};

export default function AppointmentsReport({
    rows = [],
    summary = {},
    filters = {},
}: {
    rows?: Row[];
    summary?: Summary;
    filters?: { from?: string; to?: string; source?: string | null };
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [from, setFrom] = useState(filters.from || '');
    const [to, setTo] = useState(filters.to || '');
    const [source, setSource] = useState(filters.source || '');

    const filterQuery = () => ({
        from: from || undefined,
        to: to || undefined,
        source: source || undefined,
    });

    const applyFilters = () => {
        router.get(route('erp.reports.appointments.index'), filterQuery(), { preserveState: true, replace: true });
    };

    const exportExcel = () => {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        if (source) params.set('source', source);
        window.location.href = `${route('erp.reports.appointments.export')}?${params.toString()}`;
    };

    const columns: Column<Row>[] = [
        { key: 'start', label: 'البداية', render: (r) => <span dir="ltr">{r.start || '—'}</span> },
        { key: 'end', label: 'النهاية', render: (r) => <span dir="ltr">{r.end || '—'}</span> },
        { key: 'card', label: 'رقم البطاقة', render: (r) => <span dir="ltr">{r.card_id || '—'}</span> },
        { key: 'name', label: 'اسم المشترك', render: (r) => r.profile_name || '—' },
        { key: 'doctor', label: 'الطبيب', render: (r) => r.doctor || '—' },
        {
            key: 'come',
            label: 'حضر',
            render: (r) => <Badge tone={r.is_come ? 'ok' : 'warn'}>{r.is_come ? 'نعم' : 'لا'}</Badge>,
        },
        { key: 'source', label: 'المصدر', render: (r) => r.source || '—' },
        { key: 'booker', label: 'الحاجز', render: (r) => r.booker || '—' },
    ];

    return (
        <AppLayout title="تقرير المواعيد">
            <Head title="تقرير المواعيد" />
            <PageHeader title="تقرير المواعيد والحجوزات" subtitle="تصفية حسب الفترة مع تصدير Excel" />
            <Flash message={flash?.success} />

            <Card className="mb-5 p-4">
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    <Field label="من تاريخ" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                    <Field label="إلى تاريخ" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                    <SelectField label="المصدر" value={source} onChange={(e) => setSource(e.target.value)}>
                        <option value="">الكل</option>
                        <option value="erp">ERP</option>
                        <option value="web">Web</option>
                        <option value="app">App</option>
                        <option value="mobile">Mobile</option>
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

            <div className="mb-5 grid grid-cols-3 gap-3">
                <StatCard label="الإجمالي" value={summary.total ?? 0} />
                <StatCard label="مكتمل" value={summary.completed ?? 0} />
                <StatCard label="بانتظار الموعد" value={summary.pending ?? 0} />
            </div>

            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={rows} emptyTitle="لا توجد مواعيد لهذه الفترة" />
            </Card>
        </AppLayout>
    );
}
