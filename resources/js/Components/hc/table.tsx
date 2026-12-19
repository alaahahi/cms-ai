import { EmptyState } from '@/Components/hc/ui';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { ReactNode } from 'react';

export type Column<T> = {
    key: string;
    label: string;
    className?: string;
    render: (row: T) => ReactNode;
};

export function DataTable<T extends { id?: string | number }>({
    columns,
    rows,
    emptyTitle = 'لا توجد بيانات',
    emptyText,
}: {
    columns: Column<T>[];
    rows: T[];
    emptyTitle?: string;
    emptyText?: string;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
                <thead>
                    <tr className="bg-shell border-b text-center">
                        {columns.map((c) => (
                            <th key={c.key} className={cn('text-muted px-3 py-3 text-xs font-semibold whitespace-nowrap', c.className)}>
                                {c.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={row.id ?? i} className="hover:bg-shell border-b text-center transition last:border-0">
                            {columns.map((c) => (
                                <td key={c.key} className={cn('px-3 py-3', c.className)}>
                                    {c.render(row)}
                                </td>
                            ))}
                        </tr>
                    ))}
                    {!rows.length && (
                        <tr>
                            <td colSpan={columns.length}>
                                <EmptyState title={emptyTitle} text={emptyText} />
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
};

export function PaginationBar({
    pager,
    baseUrl,
    query = {},
}: {
    pager: Paginated<unknown>;
    baseUrl: string;
    query?: Record<string, unknown>;
}) {
    if (!pager || Number(pager.total) <= 0) return null;

    const go = (page: number) => {
        router.get(baseUrl, { ...query, page }, { preserveState: true, replace: true });
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted">
            <p>
                {pager.from != null ? (
                    <>
                        عرض <span dir="ltr">{pager.from}–{pager.to}</span> من <span dir="ltr">{pager.total}</span>
                    </>
                ) : (
                    <>
                        الإجمالي <span dir="ltr">{pager.total}</span>
                    </>
                )}
                {' — '}
                صفحة <span dir="ltr">{pager.current_page}</span> / <span dir="ltr">{pager.last_page}</span>
            </p>
            {pager.last_page > 1 && (
                <div className="flex gap-1">
                    <button
                        type="button"
                        className="bg-ink/5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        disabled={pager.current_page <= 1}
                        onClick={() => go(pager.current_page - 1)}
                    >
                        السابق
                    </button>
                    <button
                        type="button"
                        className="bg-ink/5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        disabled={pager.current_page >= pager.last_page}
                        onClick={() => go(pager.current_page + 1)}
                    >
                        التالي
                    </button>
                </div>
            )}
        </div>
    );
}
