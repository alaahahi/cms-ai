import { useState, type FormEvent } from 'react';
import { api, ApiError } from './api';

export function CardCheckForm({ onMissing }: { onMissing: () => void }) {
    const [number, setNumber] = useState('');
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{ registered: boolean; name: string | null } | null>(null);
    const [failure, setFailure] = useState('');

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setFailure('');
        setResult(null);
        try {
            const found = await api.checkCard(number);
            setResult(found);
            if (!found.registered) onMissing();
        } catch (err) {
            if (err instanceof ApiError && err.status === 422) setFailure(err.fields.card_number?.[0] ?? 'رقم غير صحيح');
            else setFailure(err instanceof ApiError && err.status === 429 ? 'محاولات كثيرة، حاول لاحقاً.' : 'تعذر الفحص، حاول مرة ثانية.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="ha-card ha-form" onSubmit={submit}>
            <label>
                <span>رقم البطاقة</span>
                <input
                    inputMode="numeric"
                    required
                    maxLength={30}
                    value={number}
                    onChange={(e) => {
                        setNumber(e.target.value);
                        setResult(null);
                    }}
                />
            </label>
            {result?.registered && (
                <p role="status">
                    ✓ البطاقة مسجّلة{result.name && <> باسم <b>{result.name}</b></>}
                </p>
            )}
            {failure && <em role="alert">{failure}</em>}
            <button type="submit" className="ha-submit" disabled={busy}>
                {busy ? 'جارِ الفحص…' : 'تحقق'}
            </button>
        </form>
    );
}
