import AppLayout from '@/Layouts/app-layout';
import { DataTable, PaginationBar, type Column, type Paginated } from '@/Components/hc/table';
import { Badge, Card, Flash, LinkButton, PageHeader, ToolbarButton } from '@/Components/hc/ui';
import { Head, router, usePage } from '@inertiajs/react';

type Req = {
    id: number;
    name: string;
    phone?: string;
    location?: string;
    address?: string;
    source?: string;
    created_at?: string;
};

export default function CardRequests({ requests }: { requests: Paginated<Req> & { data: Req[] } }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;

    const columns: Column<Req>[] = [
        { key: 'name', label: 'الاسم', render: (r) => r.name },
        { key: 'phone', label: 'الهاتف', render: (r) => (r.phone ? <a dir="ltr" href={`tel:${r.phone}`}>{r.phone}</a> : '—') },
        {
            key: 'location',
            label: 'الموقع',
            render: (r) =>
                r.location?.startsWith('https://maps.google.com/') ? (
                    <a className="underline" href={r.location} target="_blank" rel="noopener noreferrer">
                        على الخريطة
                    </a>
                ) : (
                    r.location || '—'
                ),
        },
        { key: 'address', label: 'العنوان', render: (r) => r.address || '—' },
        { key: 'source', label: 'المصدر', render: (r) => <Badge tone={r.source === 'assistant' ? 'ok' : 'default'}>{r.source === 'assistant' ? 'المساعد' : 'التطبيق'}</Badge> },
        { key: 'date', label: 'التاريخ', render: (r) => <span dir="ltr">{r.created_at?.slice(0, 10)}</span> },
        {
            key: 'actions',
            label: 'إجراءات',
            render: (r) => (
                <div className="flex justify-center gap-2">
                    <LinkButton small primary href={`${route('erp.subscriptions.index')}?${new URLSearchParams({ new: '1', name: r.name, phone: r.phone || '', address: r.address || '' })}`}>
                        إدخال بطاقة
                    </LinkButton>
                    <ToolbarButton small danger onClick={() => confirm(`حذف طلب ${r.name}؟`) && router.delete(route('erp.card-requests.destroy', r.id), { preserveScroll: true })}>
                        حذف
                    </ToolbarButton>
                </div>
            ),
        },
    ];

    return (
        <AppLayout title="طلبات البطاقات">
            <Head title="طلبات البطاقات" />
            <PageHeader title="طلبات البطاقات" subtitle="الطلبات الواردة من المساعد والتطبيق" />
            <Flash message={flash?.success} />
            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={requests.data} emptyTitle="لا توجد طلبات" />
                <PaginationBar pager={requests} baseUrl={route('erp.card-requests.index')} />
            </Card>
        </AppLayout>
    );
}
