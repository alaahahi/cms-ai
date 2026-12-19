import { Card, Flash, PageHeader, ToolbarButton } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

export default function Maintenance({ log = '', logFile, logSize = 0, output }: { log?: string; logFile?: string | null; logSize?: number; output?: string | null }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [busy, setBusy] = useState(false);
    const logBox = useRef<HTMLPreElement>(null);
    useEffect(() => {
        if (logBox.current) logBox.current.scrollTop = logBox.current.scrollHeight;
    }, [log]);
    const done = { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) };
    const pre = 'bg-shell max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded-xl p-3 text-left text-xs';

    return (
        <AppLayout title="الصيانة واللوج">
            <Head title="الصيانة واللوج" />
            <PageHeader title="الصيانة واللوج" subtitle="تحديث قاعدة البيانات وعرض أخطاء النظام" />
            <Flash message={flash?.success} />

            <Card className="mb-5 space-y-3 p-5">
                <h2 className="font-bold">تحديث قاعدة البيانات</h2>
                <ToolbarButton primary disabled={busy} onClick={() => window.confirm('تشغيل الـ migrations على قاعدة البيانات؟') && router.post(route('erp.maintenance.migrate'), {}, done)}>
                    {busy ? 'جارِ التنفيذ…' : 'تشغيل migrate'}
                </ToolbarButton>
                {output && (
                    <pre dir="ltr" className={pre}>
                        {output}
                    </pre>
                )}
            </Card>

            <Card className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-bold">
                        اللوج{' '}
                        <span className="text-muted text-xs font-normal" dir="ltr">
                            {logFile ? `${logFile} · ${Math.ceil(logSize / 1024)} KB` : ''}
                        </span>
                    </h2>
                    <div className="flex gap-2">
                        <ToolbarButton small disabled={busy} onClick={() => router.reload()}>
                            تحديث
                        </ToolbarButton>
                        <ToolbarButton small danger disabled={busy || !logSize} onClick={() => window.confirm('مسح اللوج نهائياً؟') && router.delete(route('erp.maintenance.clear-log'), done)}>
                            مسح اللوج
                        </ToolbarButton>
                    </div>
                </div>
                <pre ref={logBox} dir="ltr" className={pre}>
                    {log || 'اللوج فارغ'}
                </pre>
            </Card>
        </AppLayout>
    );
}
