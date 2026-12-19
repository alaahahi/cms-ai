import { doctorColor } from '@/Components/hc/appointment-calendar';
import { Card, EmptyState, Flash, LinkButton, PageHeader, ToolbarButton } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { safeRoute } from '@/lib/nav';
import { cn, dayLabel, today } from '@/lib/utils';
import { Head, router, usePage } from '@inertiajs/react';

type Row = { id: number; start: string; card_id?: string; profile_name: string; doctor: string };

const month = (date: string) => new Intl.DateTimeFormat('ar-IQ', { month: 'short' }).format(new Date(`${date.slice(0, 10)}T00:00:00`));

export default function Upcoming({ rows = [], pending = 0, doctors = [] }: { rows?: Row[]; pending?: number; doctors?: { name: string }[] }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const now = today();
    const week = new Date(`${now}T00:00:00`).getTime() + 7 * 86400000;
    const stats = [
        ['خلال 30 يوماً', rows.length],
        ['اليوم', rows.filter((r) => r.start.startsWith(now)).length],
        ['خلال 7 أيام', rows.filter((r) => new Date(`${r.start.slice(0, 10)}T00:00:00`).getTime() < week).length],
        ['طلبات معلّقة', pending],
    ];

    return (
        <AppLayout title="المواعيد القادمة">
            <Head title="المواعيد القادمة" />
            <PageHeader title="المواعيد القادمة" subtitle="كل موعد في يومه: اليوم، وما بعده" actions={<LinkButton primary href={safeRoute('erp.appointments.create')}>حجز موعد</LinkButton>} />
            <Flash message={flash?.success} />

            <Card className="mb-5 grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
                {stats.map(([label, value]) => (
                    <div key={label}>
                        <p className="text-muted text-xs">{label}</p>
                        <p className="mt-1 text-xl font-bold">{value}</p>
                    </div>
                ))}
            </Card>

            <Card className="p-5">
                <h2 className="font-bold">التالي</h2>
                <p className="text-muted text-xs">الأقرب أولاً</p>
                {rows.length ? (
                    <ul className="mt-3 divide-y">
                        {rows.map((r, i) => {
                            const isToday = r.start.startsWith(now);
                            return (
                                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                                    <span className={cn('grid w-12 shrink-0 place-items-center rounded-2xl py-1.5 leading-tight', isToday ? 'bg-red-50 text-red-700' : 'bg-ink/5')}>
                                        <span className="text-lg font-bold">{Number(r.start.slice(8, 10))}</span>
                                        <span className="text-muted text-[11px]">{month(r.start)}</span>
                                    </span>
                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl font-bold text-white" style={{ background: doctorColor(doctors, r.doctor) }}>
                                        {r.profile_name.slice(0, 1)}
                                    </span>
                                    <div className="min-w-0 flex-1 basis-40">
                                        <p className="truncate text-sm font-semibold">{r.profile_name}</p>
                                        <p className="text-muted truncate text-xs">
                                            {r.doctor} · بطاقة {r.card_id} · <span dir="ltr">{r.start.slice(11, 16)}</span>
                                        </p>
                                    </div>
                                    <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', isToday ? 'bg-red-50 text-red-700' : dayLabel(r.start) === 'غداً' ? 'bg-amber-100 text-amber-800' : 'bg-ink/5 text-muted')}>{dayLabel(r.start)}</span>
                                    <ToolbarButton small primary={i === 0} onClick={() => router.post(route('erp.appointments.attendance', r.id), { attended: true }, { preserveScroll: true })}>
                                        حضر
                                    </ToolbarButton>
                                    <ToolbarButton small onClick={() => window.confirm('إلغاء هذا الموعد؟ يبقى مسجّلاً ولا يُحتسب.') && router.post(route('erp.appointments.cancel', r.id), { cancelled: true }, { preserveScroll: true })}>
                                        إلغاء
                                    </ToolbarButton>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <EmptyState title="لا توجد مواعيد قادمة" />
                )}
            </Card>
        </AppLayout>
    );
}
