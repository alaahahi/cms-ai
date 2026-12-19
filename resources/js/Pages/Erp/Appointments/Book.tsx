import BookingForm, { type Doctor } from '@/Components/hc/booking-form';
import { Card, Flash, PageHeader } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { Head, usePage } from '@inertiajs/react';

export default function Book({
    doctors = [],
    slots = [],
    prefill = {},
}: {
    doctors?: Doctor[];
    slots?: string[];
    prefill?: { card_number?: string };
}) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;

    return (
        <AppLayout>
            <Head title="حجز موعد" />
            <PageHeader title="حجز موعد جديد" subtitle="أدخل رقم البطاقة ثم اختر الطبيب واليوم والوقت" />
            <Flash message={flash?.success} />
            <Card className="mx-auto max-w-2xl p-5 sm:p-6">
                <BookingForm doctors={doctors} slots={slots} cardNumber={prefill?.card_number || ''} />
            </Card>
        </AppLayout>
    );
}
