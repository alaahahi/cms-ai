import AppLayout from '@/Layouts/app-layout';
import AppointmentCalendar, { doctorColor, isoDate } from '@/Components/hc/appointment-calendar';
import WhatsAppField, { useWa } from '@/Components/hc/whatsapp-field';
import BookingForm from '@/Components/hc/booking-form';
import { Modal } from '@/Components/hc/modal';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, PageHeader, SelectField, StatCard, ToolbarButton } from '@/Components/hc/ui';
import { slotLabel } from '@/lib/utils';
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
    cancelled?: boolean;
};

type Summary = {
    total?: number;
    completed?: number;
    pending?: number;
    cancelled?: number;
};

type Doctor = { name: string; specialty?: string };

export default function AppointmentsIndex({
    rows = [],
    summary = {},
    filters = {},
    doctors = [],
    slots = [],
    pendingRequests = [],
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
    pendingRequests?: { id: number; name: string; phone: string; card_number?: string | null; doctor_name: string; date: string; slot: string }[];
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [from, setFrom] = useState(filters.from || '');
    const [to, setTo] = useState(filters.to || '');
    const [source, setSource] = useState(filters.source || '');
    const [hideCompleted, setHideCompleted] = useState(Boolean(filters.hide_completed));
    const trashed = Boolean(filters.trashed);
    const [showBooking, setShowBooking] = useState(false);
    const wa = useWa();
    const [approving, setApproving] = useState<(typeof pendingRequests)[number] | null>(null);
    const [sendWa, setSendWa] = useState(true);
    const [waMessage, setWaMessage] = useState('');
    const [sendDoctor, setSendDoctor] = useState(false);
    const [doctorMessage, setDoctorMessage] = useState('');

    const approve = (id: number, extra: { send_wa?: boolean; wa_message?: string; send_doctor?: boolean; doctor_message?: string } = {}) =>
        router.post(route('erp.appointment-requests.approve', id), extra, { preserveScroll: true, onFinish: () => setApproving(null) });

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

    const [view, setView] = useState<'calendar' | 'list'>(() => (localStorage.getItem('appointments-view') === 'list' ? 'list' : 'calendar'));
    const [day, setDay] = useState<string | null>(null);
    const [bookingDate, setBookingDate] = useState<string | undefined>();
    const calendar = view === 'calendar' && !trashed;
    const dayRows = rows.filter((r) => day && r.start?.startsWith(day)).sort((a, b) => String(a.start).localeCompare(String(b.start)));

    const changeView = (next: 'calendar' | 'list') => {
        localStorage.setItem('appointments-view', next);
        setView(next);
    };

    const goMonth = (year: number, month: number) =>
        router.get(route('erp.appointments.index'), { from: isoDate(year, month, 1), to: isoDate(year, month + 1, 0) }, { preserveState: true, preserveScroll: true, replace: true });

    const openBooking = (date?: string) => {
        setBookingDate(date);
        setDay(null);
        setShowBooking(true);
    };

    // يوم فارغ يفتح الحجز مباشرة
    const openDay = (date: string) => (rows.some((r) => r.start?.startsWith(date)) ? setDay(date) : openBooking(date));

    const toggleCancel = (row: Row) => {
        if (!row.cancelled && !window.confirm('إلغاء هذا الموعد؟ يبقى مسجّلاً ولا يُحتسب.')) return;
        router.post(route('erp.appointments.cancel', row.id), { cancelled: !row.cancelled }, { preserveScroll: true, preserveState: true });
    };

    const actions = (r: Row) => (
        <div className="flex flex-wrap justify-center gap-2">
            {!r.cancelled && (
                <ToolbarButton
                    small
                    primary={r.is_come !== 2}
                    onClick={() => router.post(route('erp.appointments.attendance', r.id), { attended: r.is_come !== 2 }, { preserveScroll: true, preserveState: true })}
                >
                    {r.is_come === 2 ? 'تراجع' : 'حضر'}
                </ToolbarButton>
            )}
            <ToolbarButton small onClick={() => toggleCancel(r)}>
                {r.cancelled ? 'إعادة تفعيل' : 'إلغاء الموعد'}
            </ToolbarButton>
            <ToolbarButton small danger onClick={() => deleteAppointment(r)}>
                حذف
            </ToolbarButton>
        </div>
    );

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
                <Badge tone={r.cancelled ? 'danger' : r.is_come === 2 ? 'ok' : r.is_come === 1 ? 'default' : 'warn'}>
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
                    actions(r)
                ),
        },
    ];

    return (
        <AppLayout title="المواعيد">
            <Head title="المواعيد" />
            <PageHeader
                title="المواعيد"
                subtitle="اضغط على أي يوم لعرض مواعيده أو الحجز فيه"
                actions={
                    <>
                        {!trashed && (
                            <ToolbarButton onClick={() => changeView(calendar ? 'list' : 'calendar')}>{calendar ? 'عرض القائمة' : 'عرض التقويم'}</ToolbarButton>
                        )}
                        {!trashed && <ToolbarButton onClick={exportExcel}>تصدير Excel</ToolbarButton>}
                        <ToolbarButton onClick={trashed ? showActive : showTrashed}>
                            {trashed ? 'العودة للحجوزات' : 'المحذوفات'}
                        </ToolbarButton>
                        {!trashed && (
                            <ToolbarButton primary onClick={() => openBooking()}>
                                حجز موعد جديد
                            </ToolbarButton>
                        )}
                    </>
                }
            />
            <Flash message={flash?.success} />

            {!trashed && pendingRequests.length > 0 && (
                <Card className="mb-5 border-amber-300 p-4">
                    <h2 className="mb-3 font-bold">طلبات حجز معلّقة ({pendingRequests.length})</h2>
                    <ul className="divide-y">
                        {pendingRequests.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                                <div className="flex items-start gap-2">
                                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: doctorColor(doctors, p.doctor_name) }} />
                                    <div>
                                        <p className="font-semibold">
                                            {p.name} · <a dir="ltr" href={`tel:0${p.phone}`}>0{p.phone}</a>
                                        </p>
                                        <p className="text-muted text-sm">
                                            {p.doctor_name} · {p.date} · {slotLabel(p.slot)}
                                            {p.card_number ? ` · بطاقة ${p.card_number}` : ' · بدون بطاقة'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <ToolbarButton small primary onClick={() => {
                                        if (!wa?.enabled) return approve(p.id);
                                        setSendWa(true);
                                        setWaMessage('');
                                        setSendDoctor(false);
                                        setDoctorMessage('');
                                        setApproving(p);
                                    }}>
                                        قبول
                                    </ToolbarButton>
                                    <ToolbarButton small danger onClick={() => window.confirm(`رفض طلب ${p.name}؟`) && router.post(route('erp.appointment-requests.reject', p.id), {}, { preserveScroll: true })}>
                                        رفض
                                    </ToolbarButton>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}

            {!calendar && (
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
            )}

            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="الإجمالي" value={summary.total ?? 0} />
                <StatCard label="مكتمل" value={summary.completed ?? 0} />
                <StatCard label="بانتظار الموعد" value={summary.pending ?? 0} />
                <StatCard label="ملغي" value={summary.cancelled ?? 0} />
            </div>

            <Card className="overflow-hidden">
                {calendar ? (
                    <AppointmentCalendar month={(filters.from || '').slice(0, 7)} rows={rows} doctors={doctors} onMonth={goMonth} onDay={openDay} />
                ) : (
                    <DataTable columns={columns} rows={rows} emptyTitle={trashed ? 'لا توجد حجوزات محذوفة' : 'لا توجد مواعيد لهذه الفترة'} />
                )}
            </Card>
            <Modal show={!!approving} title="تأكيد الموعد" onClose={() => setApproving(null)} wide>
                {approving && (
                    <div className="space-y-3">
                        <p className="font-semibold">
                            {approving.name} · {approving.doctor_name} · {approving.date} · {slotLabel(approving.slot)}
                        </p>
                        {(() => {
                            const values = { name: approving.name, phone: `0${approving.phone}`, card: approving.card_number || '', doctor: approving.doctor_name, date: approving.date, slot: approving.slot };
                            return (
                                <>
                                    <WhatsAppField type="booking" label="واتساب للمريض" values={values} send={sendWa} message={waMessage} onSend={setSendWa} onMessage={setWaMessage} />
                                    <WhatsAppField type="doctor" label="واتساب للدكتور" values={values} send={sendDoctor} message={doctorMessage} onSend={setSendDoctor} onMessage={setDoctorMessage} />
                                </>
                            );
                        })()}
                        <ToolbarButton primary className="w-full" onClick={() => approve(approving.id, { send_wa: sendWa, wa_message: waMessage, send_doctor: sendDoctor, doctor_message: doctorMessage })}>
                            تأكيد
                        </ToolbarButton>
                    </div>
                )}
            </Modal>
            <Modal show={!!day} title={`مواعيد ${day || ''}`} onClose={() => setDay(null)} wide>
                <div className="space-y-2">
                    {dayRows.map((r) => (
                        <div key={r.id} className="rounded-2xl border border-s-4 p-3" style={{ borderInlineStartColor: doctorColor(doctors, r.doctor) }}>
                            <div className={r.cancelled ? 'line-through opacity-50' : ''}>
                                <p className="font-bold">
                                    <span dir="ltr">{r.start?.slice(11, 16)}</span> · {r.profile_name}
                                </p>
                                <p className="text-muted text-sm">
                                    {r.doctor} · بطاقة {r.card_id}
                                </p>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <Badge tone={r.cancelled ? 'danger' : r.is_come === 2 ? 'ok' : 'warn'}>{r.status_label}</Badge>
                                {actions(r)}
                            </div>
                        </div>
                    ))}
                    <ToolbarButton primary className="w-full" onClick={() => openBooking(day || undefined)}>
                        + حجز موعد في هذا اليوم
                    </ToolbarButton>
                </div>
            </Modal>
            <Modal show={showBooking} title="حجز موعد" onClose={() => setShowBooking(false)} wide>
                <BookingForm key={bookingDate} date={bookingDate} doctors={doctors} slots={slots} onDone={() => setShowBooking(false)} onCancel={() => setShowBooking(false)} />
            </Modal>
        </AppLayout>
    );
}
