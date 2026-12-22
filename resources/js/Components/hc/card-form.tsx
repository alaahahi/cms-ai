import { ContractField, type Contract } from '@/Components/hc/contract-field';
import { ModalFooter } from '@/Components/hc/modal';
import { Field, SelectField, TextAreaField, ToolbarButton } from '@/Components/hc/ui';
import WhatsAppField from '@/Components/hc/whatsapp-field';
import { onlyDigits, phoneDigits } from '@/lib/utils';
import { type FormEvent } from 'react';

export type Holder = { name?: string; phone?: string; address?: string; date?: string };

type Data = {
    name: string;
    phone_number: string;
    card_number: string;
    card_date: string;
    family_name: string;
    address: string;
    status: string;
    send_wa: boolean;
    wa_message: string;
};

export default function CardForm({
    data,
    errors,
    set,
    checking,
    cardOk,
    cardError,
    holder,
    saving,
    statusOptions,
    onSubmit,
    onCancel,
    recentAddresses = [],
    onSendWa,
    expiry,
    contract,
    onContract,
    contractError,
    progress,
    existingContract,
    onViewContract,
}: {
    data: Data;
    errors: Partial<Record<keyof Data, string>>;
    set: (field: Exclude<keyof Data, 'send_wa'>, value: string) => void;
    checking: boolean;
    cardOk: boolean;
    cardError: string;
    holder: Holder | null;
    saving: boolean;
    statusOptions?: { value: string; label: string }[];
    onSubmit: (e: FormEvent) => void;
    onCancel: () => void;
    recentAddresses?: string[];
    onSendWa: (send: boolean) => void;
    expiry?: string | null;
    contract: File | null;
    onContract: (file: File | null) => void;
    contractError?: string;
    progress: number | null;
    existingContract?: Contract | null;
    onViewContract?: () => void;
}) {
    const steps = [
        { label: 'الاسم', done: !!data.name.trim() },
        { label: 'الهاتف', done: /^7\d{9}$/.test(data.phone_number) },
        { label: 'رقم البطاقة', done: cardOk },
    ];
    const done = steps.filter((s) => s.done).length;

    return (
        <form className="space-y-4" onSubmit={onSubmit}>
            <div className="bg-surface sticky top-0 z-10 space-y-2">
                <div
                    className="bg-ink/10 h-2 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-label="اكتمال الحقول الإجبارية"
                    aria-valuemin={0}
                    aria-valuemax={steps.length}
                    aria-valuenow={done}
                >
                    <div className="bg-teal h-full rounded-full transition-all duration-300" style={{ width: `${(done / steps.length) * 100}%` }} />
                </div>
                <div className="flex justify-between text-xs">
                    {steps.map((s) => (
                        <span key={s.label} className={s.done ? 'text-teal font-semibold' : 'text-muted'}>
                            {s.done ? '✓' : '○'} {s.label}
                        </span>
                    ))}
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="الاسم *" value={data.name} onChange={(e) => set('name', e.target.value)} error={errors.name} required autoFocus />
                <div>
                    <Field label="الهاتف * (07…)" placeholder="07511077812" type="tel" inputMode="numeric" dir="ltr" value={data.phone_number} onChange={(e) => set('phone_number', phoneDigits(e.target.value))} error={errors.phone_number} required />
                    {!!data.phone_number && !/^7\d{9}$/.test(data.phone_number) && <p className="text-muted mt-1 text-xs">رقم عراقي يبدأ بـ07</p>}
                </div>
            </div>

            <div className="grid items-start gap-3 sm:grid-cols-2">
                <div>
                    <Field
                        label="رقم البطاقة *"
                        inputMode="numeric"
                        dir="ltr"
                        value={data.card_number}
                        onChange={(e) => set('card_number', onlyDigits(e.target.value))}
                        error={cardError || errors.card_number}
                        required
                    />
                    <p aria-live="polite" className="mt-1 text-xs">
                        {checking ? <span className="text-muted">جارِ الفحص…</span> : cardOk ? <span className="text-teal">الرقم متاح ✓</span> : null}
                    </p>
                    {holder && (
                        <div className="mt-1 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm">
                            <p className="font-semibold text-red-700">هذه البطاقة مدخلة باسم: {holder.name || 'بدون اسم'}</p>
                            <p className="text-muted mt-1">
                                {[holder.phone, holder.address, holder.date && `تاريخها ${holder.date}`].filter(Boolean).join(' · ')}
                            </p>
                        </div>
                    )}
                </div>
                <div>
                    <Field label="العنوان" value={data.address} onChange={(e) => set('address', e.target.value)} />
                    {recentAddresses.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {recentAddresses.map((address) => (
                                <button
                                    key={address}
                                    type="button"
                                    onClick={() => set('address', address)}
                                    aria-pressed={data.address === address}
                                    className={`max-w-full truncate rounded-full border px-3 py-1 text-xs ${data.address === address ? 'bg-teal border-transparent text-white' : 'hover:bg-ink/5'}`}
                                >
                                    {address}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid items-start gap-3 sm:grid-cols-2">
                <div>
                    <Field label="تاريخ البطاقة" type="date" value={data.card_date} onChange={(e) => set('card_date', e.target.value)} error={errors.card_date} />
                    <p className="text-muted mt-1 text-xs">{expiry ? `تنتهي صلاحيتها ${expiry} (من الإعدادات)` : 'تاريخ الصلاحية يُحدَّد من الإعدادات'}</p>
                </div>
                {statusOptions && (
                    <SelectField label="الحالة" value={data.status} onChange={(e) => set('status', e.target.value)}>
                        {statusOptions.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </SelectField>
                )}
            </div>

            <TextAreaField label="أفراد العائلة" rows={2} value={data.family_name} onChange={(e) => set('family_name', e.target.value)} placeholder="أحمد، فاطمة" />

            <ContractField file={contract} onFile={onContract} error={contractError} progress={progress} existing={existingContract} onViewExisting={onViewContract} />

            {!statusOptions && (
                <WhatsAppField
                    type="card"
                    values={{ name: data.name, card: data.card_number }}
                    send={data.send_wa}
                    message={data.wa_message}
                    onSend={onSendWa}
                    onMessage={(message) => set('wa_message', message)}
                />
            )}

            <ModalFooter>
                <ToolbarButton type="button" onClick={onCancel}>
                    إلغاء
                </ToolbarButton>
                <ToolbarButton type="submit" primary disabled={saving || checking || !!cardError}>
                    {saving ? (progress !== null && contract ? `جارِ الرفع ${progress}%` : 'جارِ الحفظ…') : 'حفظ'}
                </ToolbarButton>
            </ModalFooter>
        </form>
    );
}
