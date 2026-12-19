import CommandPalette from '@/Components/hc/command-palette';
import { NAV_GROUPS, activeGroup, isCurrent, safeRoute } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { LogOut, Menu, Plus, Search, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

const MOBILE_KEYS = ['home', 'subscriptions', 'appointments', 'sales'];

export default function AppLayout({ children }: { children: ReactNode; title?: string }) {
    const { props, url } = usePage<{ auth?: { user?: { name?: string } } }>();
    const [drawer, setDrawer] = useState(false);
    const [search, setSearch] = useState(false);
    const userName = props.auth?.user?.name || 'مستخدم';
    const group = activeGroup();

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
        <div className="min-h-screen lg:h-screen lg:p-4">
            <div className="bg-shell lg:shadow-card flex min-h-screen lg:h-full lg:min-h-0 lg:overflow-hidden lg:rounded-[32px]">
                <nav aria-label="الأقسام" className="bg-rail hidden w-24 shrink-0 flex-col items-center gap-1 overflow-y-auto py-5 text-white lg:flex">
                    <Link href={safeRoute('erp.dashboard')} className="mb-4 grid size-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-lg font-bold">
                        ح
                    </Link>
                    {NAV_GROUPS.map((g) => (
                        <Link
                            key={g.key}
                            href={safeRoute(g.items[0].route)}
                            aria-current={group?.key === g.key ? 'page' : undefined}
                            className={cn(
                                'flex w-20 shrink-0 flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[11px] font-semibold transition',
                                g.key === 'settings' && 'mt-auto',
                                group?.key === g.key ? 'bg-surface text-ink shadow-sm' : 'text-white/85 hover:bg-white/10',
                            )}
                        >
                            <g.icon className="size-5" />
                            {g.title}
                        </Link>
                    ))}
                </nav>

                <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
                    <header className="bg-shell/90 sticky top-0 z-20 flex flex-wrap items-center gap-2 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
                        <button type="button" aria-label="القائمة" className="bg-surface rounded-xl border p-2.5 lg:hidden" onClick={() => setDrawer(true)}>
                            <Menu className="size-5" />
                        </button>
                        <div className="order-last flex w-full gap-1 overflow-x-auto lg:order-none lg:w-auto">
                            {(group?.items ?? []).map((item) => (
                                <Link
                                    key={item.route}
                                    href={safeRoute(item.route)}
                                    className={cn(
                                        'border-b-2 px-3 py-2 text-sm font-semibold whitespace-nowrap',
                                        isCurrent(item) ? 'border-ink text-ink' : 'text-muted hover:text-ink border-transparent',
                                    )}
                                >
                                    {item.title}
                                </Link>
                            ))}
                        </div>
                        <div className="ms-auto flex items-center gap-2">
                            <button type="button" aria-label="بحث" onClick={() => setSearch(true)} className="bg-surface text-muted flex h-10 items-center gap-2 rounded-xl border px-3 text-sm xl:w-64">
                                <Search className="size-4" />
                                <span className="hidden xl:inline">بحث عن مشترك أو صفحة</span>
                                <kbd className="bg-shell ms-auto hidden rounded-md px-1.5 text-[11px] sm:inline" dir="ltr">
                                    Ctrl K
                                </kbd>
                            </button>
                            <Link href={`${safeRoute('erp.subscriptions.index')}?new=1`} className="bg-navy hover:bg-ink hidden h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white sm:flex">
                                <Plus className="size-4" />
                                إدخال بطاقة
                            </Link>
                            <span className="bg-mint text-teal grid size-10 shrink-0 place-items-center rounded-full font-bold" title={userName}>
                                {userName.slice(0, 1)}
                            </span>
                            <Link href={safeRoute('logout')} method="post" as="button" aria-label="تسجيل الخروج" title="تسجيل الخروج" className="text-muted hover:bg-ink/5 hidden rounded-xl p-2.5 lg:block">
                                <LogOut className="size-5" />
                            </Link>
                        </div>
                    </header>
                    <main className="flex-1 px-4 pt-2 pb-24 sm:px-6 lg:px-8 lg:pb-8">{children}</main>
                </div>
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
