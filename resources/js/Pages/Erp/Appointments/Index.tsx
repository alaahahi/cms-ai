import AppLayout from '@/Layouts/app-layout';
import BookingForm from '@/Components/hc/booking-form';
import { Modal } from '@/Components/hc/modal';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, PageHeader, SelectField, StatCard, ToolbarButton } from '@/Components/hc/ui';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Row = {
    id: number;
    start?: string;
    end?: string;
    card_id?: string;
    profile_name?: string;
    doctor?: string;
    is_come?: number;
    status_label?: string;
    source?: string;
    booker?: string;
};

type Summary = {
    total?: number;
    completed?: number;
    pending?: number;
};

type Doctor = { name: string; specialty?: string };

export default function AppointmentsIndex({
    rows = [],
    summary = {},
    filters = {},
    doctors = [],
    slots = [],
}: {
    rows?: Row[];
    summary?: Summary;
    filters?: {
        from?: string;
        to?: string;
        source?: string | null;
        hide_completed?: boolean;
        trashed?: boolean;
    };
    doctors?: Doctor[];
    slots?: string[];
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [from, setFrom] = useState(filters.from || '');
    const [to, setTo] = useState(filters.to || '');
    const [source, setSource] = useState(filters.source || '');
    const [hideCompleted, setHideCompleted] = useState(Boolean(filters.hide_completed));
    const trashed = Boolean(filters.trashed);
    const [showBooking, setShowBooking] = useState(false);

    const filterQuery = () => ({
        from: from || undefined,
        to: to || undefined,
        source: source || undefined,
        hide_completed: hideCompleted ? 1 : undefined,
        trashed: trashed ? 1 : undefined,
    });

    const applyFilters = () => {
        router.get(route('erp.appointments.index'), filterQuery(), { preserveState: true, replace: true });
    };

    const exportExcel = () => {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        if (source) params.set('source', source);
        if (hideCompleted) params.set('hide_completed', '1');
        window.location.href = `${route('erp.reports.appointments.export')}?${params.toString()}`;
    };

    const showActive = () => {
        router.get(route('erp.appointments.index'), {
            from: from || undefined,
            to: to || undefined,
            source: source || undefined,
            hide_completed: hideCompleted ? 1 : undefined,
        });
    };

    const showTrashed = () => {
        router.get(route('erp.appointments.index'), {
            from: from || undefined,
            to: to || undefined,
            source: source || undefined,
            trashed: 1,
        });
    };

    const deleteAppointment = (row: Row) => {
        if (!window.confirm('هل تريد حذف هذا الحجز؟ يمكنك استعادته من المحذوفات.')) return;

        router.delete(route('erp.appointments.destroy', row.id), {
            preserveScroll: true,
        });
    };

    const restoreAppointment = (row: Row) => {
        router.post(route('erp.appointments.restore', row.id), {}, { preserveScroll: true });
    };

    const openBooking = () => setShowBooking(true);

    const columns: Column<Row>[] = [
        { key: 'start', label: 'البداية', render: (r) => <span dir="ltr">{r.start?.slice(0, 16) || '—'}</span> },
        { key: 'end', label: 'النهاية', render: (r) => <span dir="ltr">{r.end?.slice(0, 16) || '—'}</span> },
        { key: 'card', label: 'رقم البطاقة', render: (r) => <span dir="ltr">{r.card_id || '—'}</span> },
        { key: 'name', label: 'اسم المشترك', render: (r) => r.profile_name || '—' },
        { key: 'doctor', label: 'الطبيب', render: (r) => r.doctor || '—' },
        {
            key: 'come',
            label: 'الحالة',
            render: (r) => (
                <Badge tone={r.is_come === 2 ? 'ok' : r.is_come === 1 ? 'default' : 'warn'}>
                    {r.status_label || 'بانتظار الموعد'}
                </Badge>
            ),
        },
        { key: 'source', label: 'المصدر', render: (r) => r.source || '—' },
        { key: 'booker', label: 'الحاجز', render: (r) => r.booker || '—' },
        {
            key: 'actions',
            label: 'الإجراءات',
            render: (r) =>
                trashed ? (
                    <ToolbarButton small onClick={() => restoreAppointment(r)}>
                        استعادة
                    </ToolbarButton>
                ) : (
                    <div className="flex justify-center gap-2">
                        <ToolbarButton
                            small
                            primary={r.is_come !== 2}
                            onClick={() => router.post(route('erp.appointments.attendance', r.id), { attended: r.is_come !== 2 }, { preserveScroll: true })}
                        >
                            {r.is_come === 2 ? 'تراجع' : 'حضر'}
                        </ToolbarButton>
                        <ToolbarButton small danger onClick={() => deleteAppointment(r)}>
                            حذف
                        </ToolbarButton>
                    </div>
                ),
        },
    ];

    return (
        <AppLayout title="المواعيد">
            <Head title="المواعيد" />
            <PageHeader
                title="عرض الحجوزات"
                subtitle="قائمة المواعيد مع إمكانية الحجز وتصفية الفترة"
                actions={
                    <>
                        {!trashed && <ToolbarButton onClick={exportExcel}>تصدير Excel</ToolbarButton>}
                        <ToolbarButton onClick={trashed ? showActive : showTrashed}>
                            {trashed ? 'العودة للحجوزات' : 'المحذوفات'}
                        </ToolbarButton>
                        {!trashed && (
                            <ToolbarButton primary onClick={openBooking}>
                                حجز موعد جديد
                            </ToolbarButton>
                        )}
                    </>
                }
            />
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
                    {!trashed && (
                        <label className="control flex items-center gap-2 whitespace-nowrap">
                            <input
                                type="checkbox"
                                checked={hideCompleted}
                                onChange={(e) => setHideCompleted(e.target.checked)}
                            />
                            إخفاء المكتملة
                        </label>
                    )}
                    <ToolbarButton primary className="h-11" onClick={applyFilters}>
                        تطبيق
                    </ToolbarButton>
                </div>
            </Card>

            <div className="mb-5 grid grid-cols-3 gap-3">
                <StatCard label="الإجمالي" value={summary.total ?? 0} />
                <StatCard label="مكتمل" value={summary.completed ?? 0} />
                <StatCard label="بانتظار الموعد" value={summary.pending ?? 0} />
            </div>

            <Card className="overflow-hidden">
                <DataTable
                    columns={columns}
                    rows={rows}
                    emptyTitle={trashed ? 'لا توجد حجوزات محذوفة' : 'لا توجد مواعيد لهذه الفترة'}
                />
            </Card>
            <Modal show={showBooking} title="حجز موعد" onClose={() => setShowBooking(false)} wide>
                <BookingForm doctors={doctors} slots={slots} onDone={() => setShowBooking(false)} onCancel={() => setShowBooking(false)} />
            </Modal>
        </AppLayout>
    );
}
