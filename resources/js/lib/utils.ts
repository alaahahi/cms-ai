import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function money(n: number | string | null | undefined) {
    return new Intl.NumberFormat('en-US').format(Number(n) || 0);
}

/** Local calendar date as YYYY-MM-DD (toISOString() is UTC and shows yesterday after midnight). */
export function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const slotLabel = (slot: string) => {
    const [a, b] = String(slot).split('-');
    return `${a} إلى ${b}`;
};

/** أرقام فقط (تُقبل العربية)، والصفر الأول يُحذف من صيغة 07… */
export const onlyDigits = (value: string) => value.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf)).replace(/\D/g, '');
export const phoneDigits = (value: string) => onlyDigits(value).replace(/^(00964|964|0)(?=7\d{9}$)/, '').slice(0, 14);

/** «اليوم»، «غداً»، «بعد 4 أيام» */
export function dayLabel(date: string) {
    const days = Math.round((new Date(`${date.slice(0, 10)}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000);
    if (days === 0) return 'اليوم';
    if (days === 1) return 'غداً';
    if (days === 2) return 'بعد يومين';
    return days > 2 && days <= 10 ? `بعد ${days} أيام` : `بعد ${days} يوماً`;
}
