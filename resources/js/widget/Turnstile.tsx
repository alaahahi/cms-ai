import { useEffect, useRef } from 'react';
import { turnstileKey } from './api';

type Api = { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
declare global {
    interface Window {
        turnstile?: Api;
    }
}

let loading: Promise<void> | null = null;
const load = () =>
    (loading ||= new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.onload = () => resolve();
        script.onerror = () => {
            loading = null;
            reject(new Error('turnstile'));
        };
        document.head.appendChild(script);
    }));

/** الرمز يُستعمل مرة واحدة: غيّر attempt بعد كل إرسال ليصدر رمز جديد */
export function Turnstile({ attempt, onToken }: { attempt: number; onToken: (token: string) => void }) {
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!turnstileKey) return;
        let id: string | undefined;
        let gone = false;
        onToken('');
        load()
            .then(() => {
                if (gone || !box.current || !window.turnstile) return;
                id = window.turnstile.render(box.current, {
                    sitekey: turnstileKey,
                    language: 'ar',
                    size: 'flexible',
                    callback: onToken,
                    'expired-callback': () => onToken(''),
                });
            })
            .catch(() => {});
        return () => {
            gone = true;
            if (id) window.turnstile?.remove(id);
        };
    }, [attempt]);

    return turnstileKey ? <div ref={box} /> : null;
}
