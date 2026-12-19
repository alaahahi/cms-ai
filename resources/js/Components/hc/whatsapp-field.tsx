import { TextAreaField } from '@/Components/hc/ui';
import { usePage } from '@inertiajs/react';

export type WaProps = { enabled: boolean; card: string; booking: string; doctor: string } | null;

export const useWa = () => (usePage().props as { wa?: WaProps }).wa ?? null;

/**
 * خيار الإرسال مع نص الرسالة. ما دام النص لم يُعدَّل يبقى يتبع الحقول،
 * والمتغيرات غير المعروفة هنا يملؤها الخادم.
 */
export default function WhatsAppField({
    type,
    label = 'إرسال رسالة واتساب',
    values,
    send,
    message,
    onSend,
    onMessage,
}: {
    type: 'card' | 'booking' | 'doctor';
    label?: string;
    values: Record<string, string | undefined>;
    send: boolean;
    message: string;
    onSend: (send: boolean) => void;
    onMessage: (message: string) => void;
}) {
    const wa = useWa();
    if (!wa?.enabled) return null;

    const [from, to] = (values.slot || '').split('-');
    const all_values: Record<string, string | undefined> = { ...values, time: from, shift: to ? `من الساعة ${from} إلى ${to}` : undefined };
    const generated = wa[type].replace(/\{(\w+)\}/g, (all, key) => all_values[key] || all);

    return (
        <div className="rounded-2xl border p-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={send} onChange={(e) => onSend(e.target.checked)} />
                {label}
            </label>
            {send && (
                <div className="mt-2">
                    <TextAreaField label={type === 'doctor' ? 'نص الرسالة (يمكنك تعديله، و{number} يُملأ عند الحفظ)' : 'نص الرسالة (يمكنك تعديله)'} rows={6} value={message || generated} onChange={(e) => onMessage(e.target.value)} />
                    {!!message && (
                        <button type="button" className="text-teal mt-1 text-xs font-semibold" onClick={() => onMessage('')}>
                            إرجاع النص التلقائي
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
