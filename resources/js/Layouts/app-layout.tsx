import CommandPalette from '@/Components/hc/command-palette';
import { activeGroup, allows, isCurrent, safeRoute, visibleGroups } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { Bell, Ellipsis, HeartPulse, LogOut, Menu, Plus, Search, Settings, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

const MOBILE_KEYS = ['home', 'subscriptions', 'appointments', 'sales'];
const GROUP_COLORS: Record<string, string> = {
    home: 'bg-teal',
    subscriptions: 'bg-sky-600',
    appointments: 'bg-violet-600',
    sales: 'bg-orange-500',
    commissions: 'bg-emerald-600',
    assistant: 'bg-rose-500',
    settings: 'bg-slate-600',
};

export default function AppLayout({ children }: { children: ReactNode; title?: string }) {
    const { props, url } = usePage<{ auth?: { user?: { name?: string } } }>();
    const [drawer, setDrawer] = useState(false);
    const [search, setSearch] = useState(false);
    const userName = props.auth?.user?.name || 'مستخدم';
    const access = (props as { access?: string[] | null }).access;
    const groups = visibleGroups(access);
    const group = activeGroup(access);
    const current = group?.items.find(isCurrent);
    const pending = (props as { pendingBookings?: number }).pendingBookings ?? 0;
    // خروج بتحميل كامل لصفحة الدخول؛ رابط Inertia كان يعرض الصفحة الرئيسية داخل نافذة فوق اللوحة
    const logout = async () => {
        const token = decodeURIComponent(document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.split('=')[1] ?? '');
        try {
            await fetch(safeRoute('logout'), { method: 'POST', credentials: 'same-origin', headers: { 'X-XSRF-TOKEN': token, 'X-Requested-With': 'XMLHttpRequest' } });
        } finally {
            window.location.href = safeRoute('login');
        }
    };
    const round = 'bg-surface text-ink hover:bg-ink/5 relative grid size-10 shrink-0 place-items-center rounded-full border';
    const tools = (
        <>
            <button type="button" aria-label="بحث" title="بحث (Ctrl K)" className={round} onClick={() => setSearch(true)}>
                <Search className="size-4" />
            </button>
            <Link href={`${safeRoute('erp.subscriptions.index')}?new=1`} aria-label="إدخال بطاقة" title="إدخال بطاقة" className={cn(round, 'bg-navy hover:bg-ink border-transparent text-white')}>
                <Plus className="size-4" />
            </Link>
            <Link href={safeRoute('erp.appointments.index')} aria-label="طلبات الحجز" title="طلبات الحجز المعلّقة" className={cn(round, 'hidden sm:grid')}>
                <Bell className="size-4" />
                {pending > 0 && <span className="absolute top-1.5 right-2 size-2 rounded-full bg-amber-500" />}
            </Link>
            {allows(access, 'settings') && (
                <Link href={safeRoute('settings')} aria-label="الإعدادات" title="الإعدادات" className={cn(round, 'hidden sm:grid')}>
                    <Settings className="size-4" />
                </Link>
            )}
            <button type="button" onClick={logout} aria-label="تسجيل الخروج" title={`${userName} — تسجيل الخروج`} className={cn(round, 'bg-mint text-teal group font-bold')}>
                <span className="group-hover:hidden">{userName.slice(0, 1)}</span>
                <LogOut className="hidden size-4 group-hover:block" />
            </button>
        </>
    );

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
                e.preventDefault();
                setSearch((v) => !v);
            }
            if (e.key === 'Escape') setDrawer(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        setDrawer(false);
        setSearch(false);
    }, [url]);

    return (
        <div className="min-h-screen lg:relative lg:flex lg:h-screen lg:p-5 lg:ps-[3.25rem]">
            {/* شريط أيقونات عائم، واسم القسم يظهر عند المرور */}
            <nav aria-label="الأقسام" className="bg-rail absolute start-5 top-1/2 z-30 hidden w-16 -translate-y-1/2 flex-col items-center gap-2 rounded-full py-4 text-white shadow-2xl lg:flex">
                {groups.map((g) => (
                    <Link
                        key={g.key}
                        href={safeRoute(g.items[0].route)}
                        aria-label={g.title}
                        aria-current={group?.key === g.key ? 'page' : undefined}
                        className={cn('group relative grid size-11 shrink-0 place-items-center rounded-full transition', group?.key === g.key ? 'bg-surface text-rail shadow-md' : 'text-white/80 hover:bg-white/15 hover:text-white')}
                    >
                        <g.icon className="size-5" />
                        <span role="tooltip" className="bg-ink pointer-events-none absolute top-1/2 right-full z-50 mr-4 -translate-y-1/2 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100">
                            {g.title}
                        </span>
                    </Link>
                ))}
            </nav>

            <div className="bg-shell flex min-h-screen min-w-0 flex-1 lg:h-full lg:min-h-0 lg:overflow-hidden lg:rounded-[32px] lg:shadow-2xl">
                <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
                    <header className="bg-shell/90 sticky top-0 z-20 flex items-center gap-3 px-4 py-4 backdrop-blur sm:px-6 lg:px-14">
                        <button type="button" aria-label="القائمة" className="bg-surface rounded-full border p-2.5 lg:hidden" onClick={() => setDrawer(true)}>
                            <Menu className="size-5" />
                        </button>
                        <Link href={safeRoute('erp.dashboard')} className="flex items-center gap-2.5">
                            <span className="bg-navy grid size-9 place-items-center rounded-xl text-white">
                                <HeartPulse className="size-5" />
                            </span>
                            <span className="text-xl font-bold whitespace-nowrap">بطاقة الحياة</span>
                        </Link>
                        <span className="text-muted ms-auto hidden text-sm sm:block">{current?.title}</span>
                        <div className="ms-auto flex items-center gap-2 sm:ms-3">{tools}</div>
                    </header>
                    <main className="flex-1 px-4 pt-2 pb-28 sm:px-6 lg:px-14 lg:pb-10">{children}</main>
                </div>
            </div>

            {/* شريط سفلي عائم، القسم الحالي بكبسولة بيضاء */}
            <nav aria-label="التنقل السريع" className="bg-rail fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 grid auto-cols-fr grid-flow-col gap-1 rounded-full p-1.5 shadow-2xl lg:hidden">
                {groups.filter((g) => MOBILE_KEYS.includes(g.key)).map((g) => (
                    <Link key={g.key} href={safeRoute(g.items[0].route)} aria-current={group?.key === g.key ? 'page' : undefined} className={cn('flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-bold transition', group?.key === g.key ? 'bg-surface text-teal' : 'text-white/80')}>
                        <g.icon className="size-5" />
                        {g.title}
                    </Link>
                ))}
                <button type="button" className={cn('flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-bold transition', group && !MOBILE_KEYS.includes(group.key) ? 'bg-surface text-teal' : 'text-white/80')} onClick={() => setDrawer(true)}>
                    <Ellipsis className="size-5" />
                    المزيد
                </button>
            </nav>

            {/* Rendered only while open, so a closed menu can never cover the page. */}
            {drawer && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <button type="button" aria-label="إغلاق" className="bg-ink/40 absolute inset-0" onClick={() => setDrawer(false)} />
                    <aside className="bg-surface absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[32px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
                        <div className="mb-4 flex items-center justify-between">
                            <span className="text-lg font-bold">القائمة</span>
                            <button type="button" aria-label="إغلاق" className="bg-ink/5 rounded-full p-2" onClick={() => setDrawer(false)}>
                                <X className="size-5" />
                            </button>
                        </div>
                        {/* الأقسام الأساسية فقط؛ الصفحات الفرعية أزرار داخل كل قسم */}
                        <nav aria-label="الأقسام" className="grid grid-cols-2 gap-3">
                            {groups.map((g) => (
                                <Link
                                    key={g.key}
                                    href={safeRoute(g.items[0].route)}
                                    onClick={() => setDrawer(false)}
                                    aria-current={group?.key === g.key ? 'page' : undefined}
                                    className={cn('flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-3xl last:col-span-2 text-base font-bold text-white shadow-md', GROUP_COLORS[g.key], group?.key === g.key && 'ring-ink ring-4 ring-offset-2')}
                                >
                                    <g.icon className="size-7" />
                                    {g.title}
                                </Link>
                            ))}
                        </nav>
                        <button type="button" onClick={logout} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-red-50 py-3 text-sm font-semibold text-red-700">
                            <LogOut className="size-4" />
                            تسجيل الخروج
                        </button>
                    </aside>
                </div>
            )}

            {search && <CommandPalette onClose={() => setSearch(false)} />}
        </div>
    );
}
