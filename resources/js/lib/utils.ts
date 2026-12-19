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
