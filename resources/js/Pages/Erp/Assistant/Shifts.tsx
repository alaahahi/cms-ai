import { Card, Flash, PageHeader } from '@/Components/hc/ui';
import AppLayout from '@/Layouts/app-layout';
import { cn, slotLabel } from '@/lib/utils';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Doctor = { name: string; specialty?: string; slots: string[]; phone?: string | null };

export default function Shifts({ doctors = [], slots = [] }: { doctors?: Doctor[]; slots?: string[] }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const phoneError = (usePage().props as { errors?: { phone?: string } }).errors?.phone;
    const [saving, setSaving] = useState(false);

    const toggle = (doctor: Doctor, slot: string) => {
        const next = doctor.slots.includes(slot) ? doctor.slots.filter((s) => s !== slot) : [...doctor.slots, slot];
        setSaving(true);
        router.put(route('erp.doctor-shifts.update'), { doctor_name: doctor.name, slots: next.length ? next : '' }, { preserveScroll: true, onFinish: () => setSaving(false) });
    };

    return (
        <AppLayout title="دوام الأطباء">
            <Head title="دوام الأطباء" />
            <PageHeader title="دوام الأطباء وأرقامهم" subtitle="الأوقات المفعّلة تظهر للزائر في المساعد، والرقم لرسالة الواتساب فقط" />
            <Flash message={flash?.success} />
            {phoneError && <p className="mb-3 text-sm text-red-600">{phoneError}</p>}
            <div className="grid gap-3 lg:grid-cols-2">
                {doctors.map((doctor) => (
                    <Card key={doctor.name} className="p-4">
                        <p className="font-bold">{doctor.name}</p>
                        <p className="text-muted mb-3 text-sm">{doctor.specialty}</p>
                        <input
                            type="tel"
                            dir="ltr"
                            aria-label={`رقم ${doctor.name}`}
                            placeholder="رقم الدكتور 07…"
                            className="control mb-3 w-full"
                            defaultValue={doctor.phone ? `0${doctor.phone}` : ''}
                            onBlur={(e) => {
                                const value = e.target.value.trim();
                                if (value === (doctor.phone ? `0${doctor.phone}` : '')) return;
                                router.put(route('erp.doctor-shifts.update'), { doctor_name: doctor.name, phone: value }, { preserveScroll: true });
                            }}
                        />
                        <div className="flex flex-wrap gap-2">
                            {slots.map((slot) => (
                                <button
                                    key={slot}
                                    type="button"
                                    disabled={saving}
                                    aria-pressed={doctor.slots.includes(slot)}
                                    onClick={() => toggle(doctor, slot)}
                                    className={cn('rounded-xl border px-3 py-2 text-xs font-semibold', doctor.slots.includes(slot) ? 'bg-navy border-navy text-white' : 'bg-surface text-muted hover:bg-shell')}
                                >
                                    {slotLabel(slot)}
                                </button>
                            ))}
                        </div>
                        {!doctor.slots.length && <p className="mt-2 text-xs text-red-600">لا يظهر أي وقت لهذا الطبيب</p>}
                    </Card>
                ))}
            </div>
        </AppLayout>
    );
}
