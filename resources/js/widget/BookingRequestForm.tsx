import { useState, type FormEvent } from 'react';
import { Turnstile } from './Turnstile';
import { api, ApiError, type BookingRequest, type Doctor } from './api';

const day = (offset: number) => {
    const d = new Date(Date.now() + offset * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const slotText = (slot: string) => slot.replace('-', ' إلى ');

export function BookingRequestForm({ doctors, doctor, onDone }: { doctors: Doctor[]; doctor: string; onDone: (message: string) => void }) {
    const [data, setData] = useState<BookingRequest>({ name: '', phone: '', card_number: '', doctor_name: doctor, date: day(0), slot: '', website: '' });
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
    const [failure, setFailure] = useState('');
    const [token, setToken] = useState('');
    const [attempt, setAttempt] = useState(0);

    const set = (name: keyof BookingRequest, value: string) => setData((d) => ({ ...d, [name]: value }));
    const slots = doctors.find((d) => d.name === data.doctor_name)?.slots ?? [];
    const error = (name: string) => errors[name] && <em>{errors[name][0]}</em>;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!data.slot) {
            setErrors({ slot: ['اختر الوقت'] });
            return;
        }
        setState('sending');
        setErrors({});
        setFailure('');
        try {
            const { message } = await api.requestAppointment({ ...data, turnstile_token: token });
            setState('sent');
            onDone(message);
        } catch (err) {
            setState('idle');
            setAttempt((n) => n + 1);
            if (err instanceof ApiError && err.status === 422) setErrors(err.fields);
            else setFailure(err instanceof ApiError && err.status === 429 ? 'محاولات كثيرة، انتظر دقيقة.' : 'تعذر الإرسال، حاول مرة ثانية.');
        }
    };

    if (state === 'sent') return <div className="ha-card">تم إرسال طلب الحجز ✓</div>;

    return (
        <form className="ha-card ha-form" onSubmit={submit}>
            <label>
                <span>الطبيب</span>
                <select required value={data.doctor_name} onChange={(e) => setData((d) => ({ ...d, doctor_name: e.target.value, slot: '' }))}>
                    <option value="" disabled>
                        اختر الطبيب
                    </option>
                    {doctors.map((d) => (
                        <option key={d.name} value={d.name}>
                            {d.name} — {d.specialty}
                        </option>
                    ))}
                </select>
                {error('doctor_name')}
            </label>
            <label>
                <span>اليوم</span>
                <input type="date" required min={day(0)} max={day(60)} value={data.date} onChange={(e) => set('date', e.target.value)} />
                {error('date')}
            </label>
            {data.doctor_name && (
                <div className="ha-slots" role="group" aria-label="الوقت">
                    {slots.map((slot) => (
                        <button key={slot} type="button" aria-pressed={data.slot === slot} onClick={() => set('slot', slot)}>
                            {slotText(slot)}
                        </button>
                    ))}
                    {!slots.length && <em>لا توجد أوقات متاحة لهذا الطبيب</em>}
                </div>
            )}
            {error('slot')}
            <label>
                <span>الاسم</span>
                <input autoComplete="name" required maxLength={120} value={data.name} onChange={(e) => set('name', e.target.value)} />
                {error('name')}
            </label>
            <label>
                <span>رقم الهاتف</span>
                <input type="tel" placeholder="07511077812" autoComplete="tel" required maxLength={14} value={data.phone} onChange={(e) => set('phone', e.target.value)} />
                {error('phone')}
            </label>
            <label>
                <span>رقم البطاقة (إن وجدت)</span>
                <input inputMode="numeric" maxLength={30} value={data.card_number} onChange={(e) => set('card_number', e.target.value)} />
                {error('card_number')}
            </label>
            <input className="ha-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={data.website} onChange={(e) => set('website', e.target.value)} />
            <Turnstile attempt={attempt} onToken={setToken} />
            {error('turnstile')}
            {failure && <em role="alert">{failure}</em>}
            <button type="submit" className="ha-submit" disabled={state === 'sending'}>
                {state === 'sending' ? 'جارِ الإرسال…' : 'أرسل طلب الحجز'}
            </button>
        </form>
    );
}
