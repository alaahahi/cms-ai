import { CardStack } from '@/Components/hc/card-stack';
import { type LifeCardData } from '@/Components/hc/life-card';
import { Badge, Card, EmptyState, Flash, LinkButton, StatCard } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { safeRoute } from '@/lib/nav';
import { money } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import { CalendarDays, CreditCard, Store, Users, Wallet } from 'lucide-react';

type Action = { key: string; title: string; description: string; route: string };
type Stats = {
    subscriptions_today: number;
    subscriptions_active: number;
    appointments_today: number;
    month_cards: number;
    month_sales: number;
    commissions_due: number;
};
type Visit = { id: number; start: string; profile_name: string; doctor: string; is_come: number; status_label: string };
type Day = { date: string; cards: number };

const ICONS: Record<string, typeof CreditCard> = {
    card_registration: CreditCard,
    appointment_booking: CalendarDays,
    sales_reps: Users,
    daily_sales: Store,
};

const weekday = (date: string) => new Intl.DateTimeFormat('ar-IQ', { weekday: 'short' }).format(new Date(`${date}T00:00:00`));

export default function Dashboard({ actions = [], stats, week = [], today = [], cards = [] }: { actions?: Action[]; stats: Stats; week?: Day[]; today?: Visit[]; cards?: LifeCardData[] }) {
    const props = usePage().props as { flash?: { success?: string }; auth?: { user?: { name?: string } } };
    const max = Math.max(1, ...week.map((d) => d.cards));

    return (
        <AppLayout>
            <Head title="الرئيسية" />
            <Flash message={props.flash?.success} />

            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">أهلاً، {props.auth?.user?.name}</h1>
                    <p className="text-muted mt-1">
                        لديك {stats.appointments_today} موعد اليوم و{stats.subscriptions_today} بطاقة جديدة.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <LinkButton href={safeRoute('erp.appointments.create')}>حجز موعد</LinkButton>
                    <LinkButton href={`${safeRoute('erp.sales.index')}?new=1`}>تسجيل بيع</LinkButton>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <StatCard label="بطاقات فعّالة" value={money(stats.subscriptions_active)} hint={`${stats.subscriptions_today} جديدة اليوم`} icon={CreditCard} href={safeRoute('erp.subscriptions.index')} />
                <StatCard label="مواعيد اليوم" value={money(stats.appointments_today)} icon={CalendarDays} tone="sky" href={safeRoute('erp.appointments.index')} />
                <StatCard label="مبيعات الشهر" value={money(stats.month_sales)} hint={`${stats.month_cards} بطاقة`} icon={Store} tone="peach" href={safeRoute('erp.sales.index')} />
                <StatCard label="عمولات مستحقة" value={money(stats.commissions_due)} hint="غير مسددة" icon={Wallet} tone="sand" href={safeRoute('erp.settlements.index')} />
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-3">
                <Card className="p-5">
                    <div className="mb-1 flex items-center justify-between">
                        <h2 className="font-bold">آخر البطاقات</h2>
                        <Link href={safeRoute('erp.subscriptions.index')} className="text-teal text-sm font-semibold">
                            عرض الكل
                        </Link>
                    </div>
                    {cards.length ? (
                        <CardStack cards={cards} />
                    ) : (
                        <EmptyState title="لا توجد بطاقات بعد">
                            <LinkButton small href={`${safeRoute('erp.subscriptions.index')}?new=1`}>
                                إدخال بطاقة
                            </LinkButton>
                        </EmptyState>
                    )}
                </Card>

                <Card className="p-5">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-bold">مواعيد اليوم</h2>
                        <Link href={safeRoute('erp.appointments.index')} className="text-teal text-sm font-semibold">
                            عرض الكل
                        </Link>
                    </div>
                    {today.length ? (
                        <ul className="space-y-2">
                            {today.map((v) => (
                                <li key={v.id} className="bg-shell flex items-center gap-3 rounded-2xl px-3 py-2.5">
                                    <span className="bg-surface rounded-xl px-2.5 py-1.5 text-sm font-bold" dir="ltr">
                                        {v.start.slice(11, 16)}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">{v.profile_name}</p>
                                        <p className="text-muted truncate text-xs">{v.doctor}</p>
                                    </div>
                                    <Badge tone={v.is_come === 2 ? 'ok' : v.is_come === 1 ? 'default' : 'warn'}>{v.status_label}</Badge>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState title="لا توجد مواعيد اليوم">
                            <LinkButton small href={safeRoute('erp.appointments.create')}>
                                حجز موعد
                            </LinkButton>
                        </EmptyState>
                    )}
                </Card>

                <Card className="flex flex-col p-5">
                    <h2 className="mb-1 font-bold">البطاقات المباعة</h2>
                    <p className="text-muted mb-4 text-xs">آخر 7 أيام</p>
                    <div className="flex min-h-40 flex-1 items-end gap-2">
                        {week.map((d) => (
                            <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.date}: ${d.cards}`}>
                                <span className="text-xs font-semibold">{d.cards}</span>
                                <div className="bg-rail w-full max-w-10 rounded-t-lg" style={{ height: `${Math.max(3, (d.cards / max) * 75)}%` }} />
                                <span className="text-muted text-[11px]">{weekday(d.date)}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {actions.map((a) => {
                    const Icon = ICONS[a.key] ?? CreditCard;
                    return (
                        <Link key={a.key} href={safeRoute(a.route)} className="block">
                            <Card className="flex h-full items-center gap-3 p-4 transition hover:-translate-y-0.5">
                                <span className="bg-mint text-teal grid size-11 shrink-0 place-items-center rounded-2xl">
                                    <Icon className="size-5" />
                                </span>
                                <span>
                                    <span className="block text-sm font-bold">{a.title}</span>
                                    <span className="text-muted block text-xs">{a.description}</span>
                                </span>
                            </Card>
                        </Link>
                    );
                })}
            </div>
        </AppLayout>
    );
}
