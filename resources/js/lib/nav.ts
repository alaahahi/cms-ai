import { CalendarDays, CreditCard, LayoutGrid, MessageCircle, Settings, Store, Wallet } from 'lucide-react';
import { ComponentType } from 'react';

export type NavItem = { title: string; route: string };
export type NavGroup = { key: string; title: string; icon: ComponentType<{ className?: string }>; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
    { key: 'home', title: 'الرئيسية', icon: LayoutGrid, items: [{ title: 'نظرة عامة', route: 'erp.dashboard' }] },
    {
        key: 'subscriptions',
        title: 'البطاقات',
        icon: CreditCard,
        items: [
            { title: 'البطاقات', route: 'erp.subscriptions.index' },
            { title: 'تقرير البطاقات', route: 'erp.reports.subscriptions.index' },
        ],
    },
    {
        key: 'appointments',
        title: 'المواعيد',
        icon: CalendarDays,
        items: [
            { title: 'التقويم', route: 'erp.appointments.index' },
            { title: 'القادمة', route: 'erp.appointments.upcoming' },
            { title: 'حجز موعد', route: 'erp.appointments.create' },
        ],
    },
    {
        key: 'sales',
        title: 'المبيعات',
        icon: Store,
        items: [
            { title: 'المبيعات اليومية', route: 'erp.sales.index' },
            { title: 'المندوبين', route: 'erp.sales-reps.index' },
        ],
    },
    {
        key: 'commissions',
        title: 'العمولات',
        icon: Wallet,
        items: [
            { title: 'التسوية الشهرية', route: 'erp.settlements.index' },
        ],
    },
    {
        key: 'assistant',
        title: 'المساعد',
        icon: MessageCircle,
        items: [
            { title: 'طلبات البطاقات', route: 'erp.card-requests.index' },
            { title: 'أسئلة المساعد', route: 'erp.assistant.index' },
            { title: 'دوام الأطباء', route: 'erp.doctor-shifts.index' },
        ],
    },
    { key: 'settings', title: 'الإعدادات', icon: Settings, items: [{ title: 'سعر البطاقة والإعدادات', route: 'settings' }, { title: 'الواتساب', route: 'erp.whatsapp.index' }, { title: 'المستخدمون', route: 'erp.users.index' }, { title: 'الصيانة واللوج', route: 'erp.maintenance.index' }] },
];

export function safeRoute(name: string, params?: unknown) {
    try {
        return route(name, params);
    } catch {
        return '#';
    }
}

export function isCurrent(item: NavItem) {
    try {
        // `/dashboard` and `/erp` both serve the home page.
        if (item.route === 'erp.dashboard') return !!(route().current('erp.dashboard') || route().current('dashboard'));
        return !!route().current(item.route);
    } catch {
        return false;
    }
}

/** هل الصفحة مسموحة؟ access = أنماط المستخدم المقيّد (يدعم *)، أو فارغ إن لم يكن مقيّداً */
export function allows(access: string[] | null | undefined, name: string) {
    if (!access) return true;
    return access.some((pattern) => new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(name));
}

/** الأقسام والتابات التي يراها المستخدم فقط */
export function visibleGroups(access?: string[] | null): NavGroup[] {
    return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => allows(access, item.route)) })).filter((g) => g.items.length);
}

export function activeGroup(access?: string[] | null) {
    return visibleGroups(access).find((g) => g.items.some(isCurrent));
}
