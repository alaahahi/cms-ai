import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { ReactNode, useEffect } from 'react';

export function Modal({
    show,
    title,
    subtitle,
    busy,
    onClose,
    children,
    wide,
}: {
    show: boolean;
    title: string;
    subtitle?: string;
    busy?: boolean;
    onClose: () => void;
    children: ReactNode;
    wide?: boolean;
}) {
    useEffect(() => {
        if (!show) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !busy) onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [show, busy, onClose]);

    if (!show) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            {/* الكبس خارج النافذة لا يغلقها، حتى لا تضيع البيانات المدخلة */}
            <div className="bg-ink/40 absolute inset-0 backdrop-blur-sm" aria-hidden="true" />
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className={cn(
                    'bg-surface relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border shadow-2xl sm:rounded-3xl',
                    wide ? 'max-w-2xl' : 'max-w-lg',
                )}
            >
                <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
                    <div>
                        <h3 className="text-lg font-bold">{title}</h3>
                        {subtitle && <p className="text-muted mt-0.5 text-xs">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        aria-label="إغلاق"
                        className="text-muted hover:bg-ink/5 rounded-lg p-1.5"
                        disabled={busy}
                        onClick={onClose}
                    >
                        <X className="size-4" />
                    </button>
                </div>
                <div className="px-5 py-4">{children}</div>
            </div>
        </div>
    );
}

export function ModalFooter({ children }: { children: ReactNode }) {
    return <div className="mt-4 grid auto-cols-fr grid-flow-col gap-2 border-t pt-4">{children}</div>;
}
