import CommandPalette from '@/Components/hc/command-palette';
import SidePanel from '@/Components/hc/side-panel';
import { NAV_GROUPS, activeGroup, isCurrent, safeRoute } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { Bell, HeartPulse, LogOut, Menu, Plus, Search, Settings, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

const MOBILE_KEYS = ['home', 'subscriptions', 'appointments', 'sales'];

export default function AppLayout({ children }: { children: ReactNode; title?: string }) {
    const { props, url } = usePage<{ auth?: { user?: { name?: string } } }>();
    const [drawer, setDrawer] = useState(false);
    const [search, setSearch] = useState(false);
    const userName = props.auth?.user?.name || 'مستخدم';
    const group = activeGroup();
    const current = group?.items.find(isCurrent);
    const pending = (props as { panel?: { pending?: number } }).panel?.pending ?? 0;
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
            <Link href={safeRoute('settings')} aria-label="الإعدادات" title="الإعدادات" className={cn(round, 'hidden sm:grid')}>
                <Settings className="size-4" />
            </Link>
            <Link href={safeRoute('logout')} method="post" as="button" aria-label="تسجيل الخروج" title={`${userName} — تسجيل الخروج`} className={cn(round, 'bg-mint text-teal group font-bold')}>
                <span className="group-hover:hidden">{userName.slice(0, 1)}</span>
                <LogOut className="hidden size-4 group-hover:block" />
            </Link>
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
                {NAV_GROUPS.map((g) => (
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
                        <div className="ms-auto flex items-center gap-2 sm:ms-3 xl:hidden">{tools}</div>
                    </header>
                    <main className="flex-1 px-4 pt-2 pb-24 sm:px-6 lg:px-14 lg:pb-10">{children}</main>
                </div>

                <aside className="bg-panel hidden w-72 shrink-0 flex-col gap-6 overflow-y-auto border-s p-5 xl:flex">
                    <div className="flex items-center justify-between gap-2">{tools}</div>
                    <SidePanel />
                </aside>
            </div>

            <nav aria-label="التنقل السريع" className="bg-surface fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
                {NAV_GROUPS.filter((g) => MOBILE_KEYS.includes(g.key)).map((g) => (
                    <Link key={g.key} href={safeRoute(g.items[0].route)} className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', group?.key === g.key ? 'text-teal' : 'text-muted')}>
                        <g.icon className="size-5" />
                        {g.title}
                    </Link>
                ))}
                <button type="button" className="text-muted flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold" onClick={() => setDrawer(true)}>
                    <Menu className="size-5" />
                    المزيد
                </button>
            </nav>

            {/* Rendered only while open, so a closed drawer can never cover the page. */}
            {drawer && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <button type="button" aria-label="إغلاق" className="bg-ink/40 absolute inset-0" onClick={() => setDrawer(false)} />
                    <aside className="bg-surface absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto p-4">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-lg font-bold">بطاقة الحياة</span>
                            <button type="button" aria-label="إغلاق" className="rounded-lg p-2" onClick={() => setDrawer(false)}>
                                <X className="size-5" />
                            </button>
                        </div>
                        {NAV_GROUPS.map((g) => (
                            <div key={g.key} className="mb-3">
                                <p className="text-muted mb-1 flex items-center gap-2 px-2 text-xs font-semibold">
                                    <g.icon className="size-3.5" />
                                    {g.title}
                                </p>
                                {g.items.map((item) => (
                                    <Link
                                        key={item.route}
                                        href={safeRoute(item.route)}
                                        onClick={() => setDrawer(false)}
                                        className={cn('block rounded-xl px-3 py-2.5 text-sm', isCurrent(item) ? 'bg-mint text-teal font-bold' : 'hover:bg-shell')}
                                    >
                                        {item.title}
                                    </Link>
                                ))}
                            </div>
                        ))}
                        <Link href={safeRoute('logout')} method="post" as="button" className="mt-auto flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-red-700">
                            <LogOut className="size-4" />
                            تسجيل الخروج
                        </Link>
                    </aside>
                </div>
            )}

            {search && <CommandPalette onClose={() => setSearch(false)} />}
        </div>
    );
}
