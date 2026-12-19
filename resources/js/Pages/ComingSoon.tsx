import AppLayout from '@/Layouts/app-layout';
import { Card, LinkButton, PageHeader } from '@/Components/hc/ui';
import { Head } from '@inertiajs/react';

export default function ComingSoon({ title = 'قيد التحويل' }: { title?: string }) {
    return (
        <AppLayout title={title}>
            <Head title={title} />
            <PageHeader title={title} subtitle="هذه الشاشة خارج الفلو الأساسي حالياً" />
            <Card className="mx-auto max-w-lg p-8 text-center">
                <p className="text-slate-600">سيتم تحويلها لاحقاً إلى React. استخدم الفلو الأساسي من القائمة.</p>
                <div className="mt-4 flex justify-center">
                    <LinkButton primary href={route('erp.dashboard')}>
                        العودة للرئيسية
                    </LinkButton>
                </div>
            </Card>
        </AppLayout>
    );
}
