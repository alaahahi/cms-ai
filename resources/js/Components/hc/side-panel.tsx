import { safeRoute } from '@/lib/nav';
import { dayLabel } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, CalendarDays } from 'lucide-react';

export type Panel = {
    pending: number;
    reps: { id: number; name: string; phone?: string | null }[];
    next: { name: string; doctor: string; start: string } | null;
};

export default function SidePanel() {
    const panel = (usePage().props as { panel?: Panel | null }).panel;
    if (!panel) return null;

    return (
        <>
            <div>
                <div className="flex items-center justify-between">
                    <h2 className="font-bold">المندوبين</h2>
                    <Link href={safeRoute('erp.sales-reps.index')} className="text-teal text-xs font-semibold">
                        عرض الكل
                    </Link>
                </div>
                <ul className="mt-3 space-y-3">
                    {panel.reps.map((rep) => (
                        <li key={rep.id} className="flex items-center gap-3">
                            <span className="bg-mint text-teal grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold">{rep.name.slice(0, 1)}</span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold">{rep.name}</span>
                                <span className="text-muted block text-xs" dir="ltr">
                                    {rep.phone || ''}
                                </span>
                            </span>
                        </li>
                    ))}
                    {!panel.reps.length && <li className="text-muted text-sm">لا يوجد مندوبين بعد</li>}
                </ul>
            </div>

            <Link href={safeRoute('erp.appointments.upcoming')} className="from-teal to-rail mt-auto block rounded-3xl bg-gradient-to-br p-4 text-white shadow-lg">
                <span className="grid size-10 place-items-center rounded-2xl bg-white/15">
                    <CalendarDays className="size-5" />
                </span>
                <span className="mt-4 block font-bold">{panel.next ? `موعد ${panel.next.name}` : 'لا توجد مواعيد قادمة'}</span>
                {panel.next && (
                    <span className="block text-sm">
                        {dayLabel(panel.next.start)} · {panel.next.doctor}
                    </span>
                )}
                <span className="mt-3 flex items-center justify-between text-xs">
                    المواعيد القادمة
                    <span className="bg-surface text-ink grid size-9 place-items-center rounded-full">
                        <ArrowLeft className="size-4" />
                    </span>
                </span>
            </Link>
        </>
    );
}
