import { Field, SelectField, ToolbarButton } from '@/Components/hc/ui';
import { cn, slotLabel, today } from '@/lib/utils';
import WhatsAppField, { useWa } from '@/Components/hc/whatsapp-field';
import { useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export type Doctor = { name: string; specialty?: string };

/** The one booking form, shared by the subscriptions list, the appointments list and the booking page. */
export default function BookingForm({
    doctors,
    slots,
    cardNumber = '',
    date = today(),
    subscriptionId = null,
    onDone,
    onCancel,
}: {
    doctors: Doctor[];
    slots: string[];
    cardNumber?: string;
    date?: string;
    subscriptionId?: number | null;
    onDone?: () => void;
    onCancel?: () => void;
}) {
    const form = useForm({
        subscription_id: subscriptionId,
        card_number: cardNumber,
        doctor_name: '',
        date,
        slot: '',
        note: '',
        send_wa: false,
        wa_message: '',
        send_doctor: false,
        doctor_message: '',
    });

    const wa = useWa();
    const [holder, setHolder] = useState<{ name?: string; phone?: string }>({});

    // اسم صاحب البطاقة لنص الرسالة
    useEffect(() => {
        setHolder({});
        const number = form.data.card_number.trim();
        if (!wa?.enabled || !(form.data.send_wa || form.data.send_doctor) || !number) return;
        const timer = setTimeout(() => {
            fetch(route('erp.subscriptions.check-card-number', { card_number: number }), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
                .then((r) => r.json())
                .then((d) => setHolder(d.holder || {}))
                .catch(() => {});
        }, 400);
        return () => clearTimeout(timer);
    }, [form.data.card_number, form.data.send_wa, form.data.send_doctor]);

    const ready = !!form.data.card_number && !!form.data.doctor_name && !!form.data.date && !!form.data.slot;

    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                form.post(route('erp.appointments.store'), { onSuccess: () => onDone?.() });
            }}
        >
            <Field
                label="رقم البطاقة"
                dir="ltr"
                value={form.data.card_number}
                onChange={(e) => form.setData('card_number', e.target.value)}
                error={form.errors.card_number}
                autoFocus={!cardNumber}
                required
            />
            <SelectField
                label="الطبيب"
                value={form.data.doctor_name}
                onChange={(e) => form.setData('doctor_name', e.target.value)}
                error={form.errors.doctor_name}
                required
            >
                <option value="" disabled>
                    اختر الطبيب
                </option>
                {doctors.map((doc) => (
                    <option key={doc.name} value={doc.name}>
                        {doc.name}
                        {doc.specialty ? ` — ${doc.specialty}` : ''}
                    </option>
                ))}
            </SelectField>
            <Field label="اليوم" type="date" value={form.data.date} onChange={(e) => form.setData('date', e.target.value)} error={form.errors.date} required />
            <fieldset>
                <legend className="text-muted mb-2 text-sm font-semibold">شفت الوقت</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {slots.map((slot) => (
                        <button
                            key={slot}
                            type="button"
                            aria-pressed={form.data.slot === slot}
                            className={cn(
                                'rounded-xl border px-2 py-2.5 text-xs font-semibold transition',
                                form.data.slot === slot ? 'bg-navy border-navy text-white' : 'bg-surface hover:bg-shell',
                            )}
                            onClick={() => form.setData('slot', slot)}
                        >
                            {slotLabel(slot)}
                        </button>
                    ))}
                </div>
                {form.errors.slot && <p className="mt-1 text-xs text-red-600">{form.errors.slot}</p>}
            </fieldset>
            <Field label="ملاحظة" value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
            {(() => {
                const values = { name: holder.name, phone: holder.phone, card: form.data.card_number, doctor: form.data.doctor_name, date: form.data.date, slot: form.data.slot };
                return (
                    <>
                        <WhatsAppField type="booking" label="واتساب للمريض" values={values} send={form.data.send_wa} message={form.data.wa_message} onSend={(v) => form.setData('send_wa', v)} onMessage={(v) => form.setData('wa_message', v)} />
                        <WhatsAppField type="doctor" label="واتساب للدكتور" values={values} send={form.data.send_doctor} message={form.data.doctor_message} onSend={(v) => form.setData('send_doctor', v)} onMessage={(v) => form.setData('doctor_message', v)} />
                    </>
                );
            })()}
            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                {onCancel && <ToolbarButton onClick={onCancel}>إلغاء</ToolbarButton>}
                <ToolbarButton type="submit" primary className={onCancel ? '' : 'w-full'} disabled={!ready || form.processing}>
                    {form.processing ? 'جاري الحجز...' : 'تأكيد الحجز'}
                </ToolbarButton>
            </div>
        </form>
    );
}
