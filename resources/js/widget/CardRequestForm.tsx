import { useState, type FormEvent } from 'react';
import { Turnstile } from './Turnstile';
import { api, ApiError, type CardRequest } from './api';

const FIELDS = [
    { name: 'name', label: 'الاسم', type: 'text', autoComplete: 'name', max: 120 },
    { name: 'phone', label: 'رقم الهاتف', type: 'tel', autoComplete: 'tel', max: 14 },
    { name: 'location', label: 'الموقع (المدينة / المنطقة)', type: 'text', autoComplete: 'address-level2', max: 255 },
    { name: 'address', label: 'العنوان بالتفصيل', type: 'text', autoComplete: 'street-address', max: 500 },
] as const;

export function CardRequestForm({ onDone }: { onDone: (message: string) => void }) {
    const [data, setData] = useState<CardRequest>({ name: '', phone: '', location: '', address: '', website: '' });
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
    const [failure, setFailure] = useState('');
    const [token, setToken] = useState('');
    const [attempt, setAttempt] = useState(0);

    const set = (name: keyof CardRequest, value: string) => setData((d) => ({ ...d, [name]: value }));

    const locate = () => {
        setFailure('');
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => set('location', `https://maps.google.com/?q=${coords.latitude.toFixed(6)},${coords.longitude.toFixed(6)}`),
            () => setFailure('تعذر تحديد موقعك، اكتبه يدوياً.'),
            { timeout: 10000 },
        );
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setState('sending');
        setErrors({});
        setFailure('');
        try {
            const { message } = await api.requestCard({ ...data, turnstile_token: token });
            setState('sent');
            onDone(message);
        } catch (error) {
            setState('idle');
            setAttempt((n) => n + 1);
            if (error instanceof ApiError && error.status === 422) setErrors(error.fields);
            else setFailure(error instanceof ApiError && error.status === 429 ? 'محاولات كثيرة، انتظر دقيقة.' : 'تعذر الإرسال، حاول مرة ثانية.');
        }
    };

    if (state === 'sent') return <div className="ha-card">تم إرسال الطلب ✓</div>;

    return (
        <form className="ha-card ha-form" onSubmit={submit}>
            {FIELDS.map((field) => (
                <label key={field.name}>
                    <span>{field.label}</span>
                    <input placeholder={field.name === 'phone' ? '07511077812' : undefined} type={field.type} autoComplete={field.autoComplete} maxLength={field.max} required value={data[field.name]} onChange={(e) => set(field.name, e.target.value)} />
                    {errors[field.name] && <em>{errors[field.name][0]}</em>}
                </label>
            ))}
            {'geolocation' in navigator && (
                <button type="button" className="ha-locate" onClick={locate}>
                    📍 استخدم موقعي الحالي
                </button>
            )}
            <input className="ha-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={data.website} onChange={(e) => set('website', e.target.value)} />
            <Turnstile attempt={attempt} onToken={setToken} />
            {errors.turnstile && <em role="alert">{errors.turnstile[0]}</em>}
            {failure && <em role="alert">{failure}</em>}
            <button type="submit" className="ha-submit" disabled={state === 'sending'}>
                {state === 'sending' ? 'جارِ الإرسال…' : 'أرسل الطلب'}
            </button>
        </form>
    );
}
