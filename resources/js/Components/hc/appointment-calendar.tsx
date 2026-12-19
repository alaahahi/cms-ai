import { cn, today } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type CalendarRow = { id: number; start?: string; profile_name?: string; card_id?: string; doctor?: string; cancelled?: boolean; is_come?: number };

const COLORS = ['#0f766e', '#1d4ed8', '#b45309', '#be123c', '#6d28d9', '#15803d', '#0369a1', '#a21caf', '#c2410c', '#4d7c0f'];
const WEEKDAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** لون ثابت لكل طبيب */
export const doctorColor = (doctors: { name: string }[], name?: string) => {
    const index = doctors.findIndex((d) => d.name === name);
    return index < 0 ? '#64748b' : COLORS[index % COLORS.length];
};

export const isoDate = (year: number, month: number, day: number) => {
    const d = new Date(year, month, day);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function AppointmentCalendar({
    month,
    rows,
    doctors,
    onMonth,
    onDay,
}: {
    month: string;
    rows: CalendarRow[];
    doctors: { name: string }[];
    onMonth: (year: number, month: number) => void;
    onDay: (date: string) => void;
}) {
    const [y, m] = month.split('-').map(Number);
    const offset = (new Date(y, m - 1, 1).getDay() + 1) % 7; // الأسبوع يبدأ السبت
    const days = new Date(y, m, 0).getDate();
    const now = today();

    const byDay: Record<string, CalendarRow[]> = {};
    [...rows]
        .sort((a, b) => String(a.start).localeCompare(String(b.start)))
        .forEach((row) => (byDay[String(row.start).slice(0, 10)] ||= []).push(row));

    const used = doctors.filter((d) => rows.some((r) => r.doctor === d.name));
    const nav = 'hover:bg-ink/5 rounded-xl border p-2';

    return (
        <div className="p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <button type="button" className={nav} aria-label="الشهر السابق" onClick={() => onMonth(y, m - 2)}>
                        <ChevronRight className="size-4" />
                    </button>
                    <h2 className="min-w-32 text-center text-lg font-bold">
                        {MONTHS[m - 1]} {y}
                    </h2>
                    <button type="button" className={nav} aria-label="الشهر التالي" onClick={() => onMonth(y, m)}>
                        <ChevronLeft className="size-4" />
                    </button>
                </div>
                <button type="button" className="hover:bg-ink/5 rounded-xl border px-3 py-1.5 text-sm font-semibold" onClick={() => onMonth(Number(now.slice(0, 4)), Number(now.slice(5, 7)) - 1)}>
                    هذا الشهر
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((day) => (
                    <div key={day} className="text-muted truncate pb-1 text-center text-xs font-semibold">
                        {day}
                    </div>
                ))}
                {Array.from({ length: offset }, (_, i) => (
                    <div key={`e${i}`} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                    const date = isoDate(y, m - 1, i + 1);
                    const items = byDay[date] || [];
                    return (
                        <button
                            key={date}
                            type="button"
                            onClick={() => onDay(date)}
                            aria-label={`${date}: ${items.length} مواعيد`}
                            className={cn('hover:border-teal flex min-h-16 min-w-0 flex-col gap-1 rounded-xl border p-1.5 text-start transition hover:shadow-md sm:min-h-28', date === now && 'border-teal bg-teal/5 border-2')}
                        >
                            <span className={cn('text-sm font-bold', date === now && 'text-teal')}>{i + 1}</span>
                            <span className="hidden flex-col gap-1 sm:flex">
                                {items.slice(0, 3).map((row) => (
                                    <span
                                        key={row.id}
                                        className={cn('truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-white', row.cancelled && 'line-through opacity-40')}
                                        style={{ background: doctorColor(doctors, row.doctor) }}
                                    >
                                        {String(row.start).slice(11, 16)} {row.profile_name !== '—' ? row.profile_name : row.card_id}
                                    </span>
                                ))}
                                {items.length > 3 && <span className="text-muted text-[11px]">+{items.length - 3}</span>}
                            </span>
                            <span className="flex flex-wrap gap-0.5 sm:hidden">
                                {items.slice(0, 6).map((row) => (
                                    <span key={row.id} className={cn('size-2 rounded-full', row.cancelled && 'opacity-30')} style={{ background: doctorColor(doctors, row.doctor) }} />
                                ))}
                            </span>
                        </button>
                    );
                })}
            </div>

            {used.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {used.map((d) => (
                        <span key={d.name} className="inline-flex items-center gap-1.5">
                            <span className="size-2.5 rounded-full" style={{ background: doctorColor(doctors, d.name) }} />
                            {d.name}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}
