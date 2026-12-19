import { Card, Field, Flash, PageHeader, TextAreaField, ToolbarButton } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { Head, useForm, usePage } from '@inertiajs/react';

type Settings = { enabled?: boolean; url?: string | null; country_code?: string; card_template?: string; booking_template?: string; doctor_template?: string | null };

export default function WhatsAppSettings({ settings = {}, hasToken = false }: { settings?: Settings; hasToken?: boolean }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const form = useForm({
        enabled: !!settings.enabled,
        url: settings.url || '',
        token: '',
        country_code: settings.country_code || '964',
        card_template: settings.card_template || '',
        booking_template: settings.booking_template || '',
        doctor_template: settings.doctor_template || '',
    });

    return (
        <AppLayout title="الواتساب">
            <Head title="الواتساب" />
            <PageHeader title="إعدادات الواتساب" subtitle="الربط مع wa-queue ونص الرسالتين" />
            <Flash message={flash?.success} />
            <form
                className="space-y-5"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.put(route('erp.whatsapp.update'), { preserveScroll: true });
                }}
            >
                <Card className="space-y-3 p-5">
                    <h2 className="font-bold">الربط</h2>
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" checked={form.data.enabled} onChange={(e) => form.setData('enabled', e.target.checked)} />
                        تفعيل موديول الواتساب
                    </label>
                    <Field label="رابط wa-queue" dir="ltr" placeholder="https://wa-queue.example.com" value={form.data.url} onChange={(e) => form.setData('url', e.target.value)} error={form.errors.url} />
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field label={hasToken ? 'رمز الربط (محفوظ، اكتب لتغييره)' : 'رمز الربط (اختياري)'} type="password" autoComplete="new-password" dir="ltr" value={form.data.token} onChange={(e) => form.setData('token', e.target.value)} error={form.errors.token} />
                        <Field label="رمز الدولة" inputMode="numeric" dir="ltr" value={form.data.country_code} onChange={(e) => form.setData('country_code', e.target.value)} error={form.errors.country_code} required />
                    </div>
                </Card>
                <Card className="space-y-3 p-5">
                    <h2 className="font-bold">الرسائل</h2>
                    <TextAreaField label="رسالة تفعيل البطاقة — المتغيرات: {name} {card}" rows={6} value={form.data.card_template} onChange={(e) => form.setData('card_template', e.target.value)} error={form.errors.card_template} required />
                                        <TextAreaField label="رسالة حجز الموعد للمريض — المتغيرات: {name} {doctor} {date} {time} {card}" rows={6} value={form.data.booking_template} onChange={(e) => form.setData('booking_template', e.target.value)} error={form.errors.booking_template} required />
                    <TextAreaField label="رسالة الدكتور — المتغيرات: {number} {doctor} {name} {phone} {card} {date} {shift} {time}" rows={6} value={form.data.doctor_template} onChange={(e) => form.setData('doctor_template', e.target.value)} error={form.errors.doctor_template} required />
                </Card>
                <ToolbarButton type="submit" primary disabled={form.processing}>
                    حفظ
                </ToolbarButton>
            </form>
        </AppLayout>
    );
}
