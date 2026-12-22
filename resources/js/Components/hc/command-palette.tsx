import { safeRoute, visibleGroups } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { router, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';

export default function CommandPalette({ onClose }: { onClose: () => void }) {
    const [query, setQuery] = useState('');
    const [index, setIndex] = useState(0);
    const q = query.trim();
    const access = (usePage().props as { access?: string[] | null }).access;

    const pages = visibleGroups(access).flatMap((g) => g.items.map((item) => ({ label: item.title, hint: g.title, href: safeRoute(item.route) }))).filter(
        (p) => !q || `${p.label} ${p.hint}`.includes(q),
    );
    const results = q
        ? [{ label: `ابحث عن مشترك: ${q}`, hint: 'الاسم أو الهاتف أو رقم البطاقة', href: `${safeRoute('erp.subscriptions.index')}?q=${encodeURIComponent(q)}` }, ...pages]
        : pages;

    const open = (href: string) => {
        onClose();
        router.visit(href);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]">
            <button type="button" aria-label="إغلاق" className="bg-ink/40 absolute inset-0 backdrop-blur-sm" onClick={onClose} />
            <div role="dialog" aria-modal="true" aria-label="بحث" className="bg-surface relative w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl">
                <div className="flex items-center gap-3 border-b px-4">
                    <Search className="text-muted size-4" />
                    <input
                        autoFocus
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setIndex(0);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') onClose();
                            if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setIndex((i) => Math.min(i + 1, results.length - 1));
                            }
                            if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setIndex((i) => Math.max(i - 1, 0));
                            }
                            if (e.key === 'Enter' && results[index]) open(results[index].href);
                        }}
                        placeholder="اسم، هاتف، رقم بطاقة، أو اسم صفحة"
                        className="h-14 w-full bg-transparent text-sm outline-none"
                    />
                </div>
                <ul className="max-h-80 overflow-y-auto p-2">
                    {results.map((r, i) => (
                        <li key={r.href + r.label}>
                            <button
                                type="button"
                                onMouseEnter={() => setIndex(i)}
                                onClick={() => open(r.href)}
                                className={cn('flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm', i === index && 'bg-mint')}
                            >
                                <span className="font-semibold">{r.label}</span>
                                <span className="text-muted text-xs">{r.hint}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
