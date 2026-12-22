import { activeGroup, isCurrent, safeRoute } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { CheckCircle2, Inbox } from 'lucide-react';
import { ButtonHTMLAttributes, ComponentType, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, forwardRef } from 'react';

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
    const access = (usePage().props as { access?: string[] | null }).access;
    const tabs = activeGroup(access)?.items ?? [];

    return (
        <div className="mb-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
                    {subtitle && <p className="text-muted mt-2 text-sm">{subtitle}</p>}
                </div>
                {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {tabs.length > 1 && (
                <nav className="bg-surface shadow-card mt-4 inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5">
                    {tabs.map((tab) => (
                        <Link key={tab.route} href={safeRoute(tab.route)} aria-current={isCurrent(tab) ? 'page' : undefined} className={cn('rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition', isCurrent(tab) ? 'bg-navy text-white' : 'text-muted hover:text-ink')}>
                            {tab.title}
                        </Link>
                    ))}
                </nav>
            )}
        </div>
    );
}

const BUTTON = 'inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold whitespace-nowrap transition disabled:pointer-events-none disabled:opacity-50';
const PRIMARY = 'bg-navy text-white shadow-sm hover:bg-ink';
const SECONDARY = 'bg-ink/5 text-ink hover:bg-ink/10';
const DANGER = 'bg-red-50 text-red-700 hover:bg-red-100';
const size = (small?: boolean) => (small ? 'h-8 rounded-lg px-3 text-xs' : 'h-10 px-4 text-sm');

type TBProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; primary?: boolean; danger?: boolean; small?: boolean };

export const ToolbarButton = forwardRef<HTMLButtonElement, TBProps>(
    ({ icon, children, primary, danger, small, className, type = 'button', ...rest }, ref) => (
        <button ref={ref} type={type} {...rest} className={cn(BUTTON, size(small), primary ? PRIMARY : danger ? DANGER : SECONDARY, className)}>
            {icon}
            {children}
        </button>
    ),
);
ToolbarButton.displayName = 'ToolbarButton';

export function LinkButton({ href, children, className, primary, small }: { href: string; children: ReactNode; className?: string; primary?: boolean; small?: boolean }) {
    return (
        <Link href={href} className={cn(BUTTON, size(small), primary ? PRIMARY : SECONDARY, className)}>
            {children}
        </Link>
    );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn('bg-surface shadow-card rounded-3xl border', className)}>{children}</div>;
}

const TONES = { mint: 'bg-mint text-teal', peach: 'bg-orange-100 text-orange-700', sky: 'bg-sky-100 text-sky-700', sand: 'bg-amber-100 text-amber-700' };

export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    tone = 'mint',
    href,
}: {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    icon?: ComponentType<{ className?: string }>;
    tone?: keyof typeof TONES;
    href?: string;
}) {
    const body = (
        <Card className={cn('h-full p-4 sm:p-5', href && 'transition hover:-translate-y-0.5')}>
            <div className="flex items-start justify-between gap-2">
                <div className="text-muted text-sm font-medium">{label}</div>
                {Icon && (
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', TONES[tone])}>
                        <Icon className="size-4" />
                    </span>
                )}
            </div>
            <div className="mt-2 text-2xl font-bold sm:text-3xl">{value}</div>
            {hint && <div className="text-muted mt-1 text-xs">{hint}</div>}
        </Card>
    );
    return href ? <Link href={href}>{body}</Link> : body;
}

export function Flash({ message }: { message?: string | null }) {
    if (!message) return null;
    return (
        <div role="status" className="bg-mint text-teal mb-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold">
            <CheckCircle2 className="size-4 shrink-0" />
            {message}
        </div>
    );
}

function Wrapper({ label, error, children }: { label?: string; error?: string; children: ReactNode }) {
    return (
        <label className="flex flex-col gap-1.5 text-sm">
            {label && <span className="text-muted font-semibold">{label}</span>}
            {children}
            {error && <span className="text-xs text-red-600">{error}</span>}
        </label>
    );
}

export const Field = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }>(
    ({ label, error, className, ...rest }, ref) => (
        <Wrapper label={label} error={error}>
            <input ref={ref} className={cn('control', error && 'border-red-400', className)} {...rest} />
        </Wrapper>
    ),
);
Field.displayName = 'Field';

export const SelectField = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }>(
    ({ label, error, className, children, ...rest }, ref) => (
        <Wrapper label={label} error={error}>
            <select ref={ref} className={cn('control', error && 'border-red-400', className)} {...rest}>
                {children}
            </select>
        </Wrapper>
    ),
);
SelectField.displayName = 'SelectField';

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }>(
    ({ label, error, className, ...rest }, ref) => (
        <Wrapper label={label} error={error}>
            <textarea ref={ref} className={cn('control h-auto py-2.5', error && 'border-red-400', className)} {...rest} />
        </Wrapper>
    ),
);
TextAreaField.displayName = 'TextAreaField';

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'ok' | 'warn' | 'danger' }) {
    const tones = { ok: 'bg-mint text-teal', warn: 'bg-amber-100 text-amber-800', danger: 'bg-red-50 text-red-700', default: 'bg-ink/5 text-ink' };
    return <span className={cn('inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone])}>{children}</span>;
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
    return (
        <div className="flex flex-col items-center px-4 py-10 text-center">
            <span className="bg-shell text-muted mb-3 grid size-12 place-items-center rounded-2xl">
                <Inbox className="size-5" />
            </span>
            <p className="font-semibold">{title}</p>
            {text && <p className="text-muted mt-1 text-sm">{text}</p>}
            {children && <div className="mt-4">{children}</div>}
        </div>
    );
}
