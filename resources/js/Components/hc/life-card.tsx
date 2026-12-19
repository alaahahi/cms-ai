import { cn } from '@/lib/utils';

export type LifeCardData = {
    number?: string | null;
    name?: string | null;
    phone?: string | null;
    address?: string | null;
    validUntil?: string | null;
    status?: string | null;
    family?: string[];
};

const FACES: Record<string, string> = {
    active: 'from-[#2f7f86] via-[#3c8f8d] to-[#6fae8f]',
    pending: 'from-[#a9762f] via-[#c08f45] to-[#d3b06a]',
    expired: 'from-[#59656d] via-[#6d7a82] to-[#8d999f]',
    cancelled: 'from-[#7c4a52] via-[#93606a] to-[#a98088]',
};

const groups = (n: string) => n.replace(/(.{4})(?=.)/g, '$1 ');
const monthYear = (date?: string | null) => (date ? `${date.slice(5, 7)}/${date.slice(2, 4)}` : '—');

/** شكل البطاقة: وجه فيه الرقم والاسم، وخلف فيه العائلة والتواصل */
export function LifeCard({ card, flipped = false, onClick, className }: { card: LifeCardData; flipped?: boolean; onClick?: () => void; className?: string }) {
    const face = cn('absolute inset-0 overflow-hidden rounded-[22px] bg-gradient-to-br p-4 text-white shadow-lg [backface-visibility:hidden]', FACES[card.status || 'active'] ?? FACES.active);

    return (
        <button type="button" onClick={onClick} aria-label={`بطاقة ${card.name || ''} ${card.number || ''}`} className={cn('block aspect-[1.586] w-full text-start [perspective:1000px]', className)}>
            <span className={cn('relative block size-full transition-transform duration-500 [transform-style:preserve-3d]', flipped && '[transform:rotateY(180deg)]')}>
                <span className={face}>
                    <span className="absolute -bottom-10 -left-6 size-40 rotate-45 rounded-3xl bg-white/10" />
                    <span className="absolute -top-16 left-16 h-72 w-px rotate-45 bg-white/25" />
                    <span className="relative flex h-full flex-col justify-between">
                        <span className="flex items-center justify-between">
                            <span className="h-7 w-9 rounded-md border border-amber-100/60 bg-gradient-to-br from-amber-100 to-amber-300" />
                            <span className="text-sm font-bold">بطاقة الحياة</span>
                        </span>
                        <span className="block">
                            <span className="block text-[10px] opacity-75">رقم البطاقة</span>
                            <span className="block text-right font-mono text-xl font-semibold tracking-widest" dir="ltr">
                                {card.number ? groups(card.number) : '—'}
                            </span>
                        </span>
                        <span className="flex items-end justify-between gap-3">
                            <span className="min-w-0">
                                <span className="block text-[10px] opacity-75">حامل البطاقة</span>
                                <span className="block truncate text-sm font-bold">{card.name || '—'}</span>
                            </span>
                            <span className="shrink-0 text-end">
                                <span className="block text-[10px] opacity-75">صالحة لغاية</span>
                                <span className="block text-sm font-bold" dir="ltr">
                                    {monthYear(card.validUntil)}
                                </span>
                            </span>
                        </span>
                    </span>
                </span>

                <span className={cn(face, '[transform:rotateY(180deg)]')}>
                    <span className="flex h-full flex-col justify-between text-xs">
                        <span className="block">
                            <span className="block text-[10px] opacity-75">أفراد العائلة</span>
                            <span className="line-clamp-3 font-semibold">{card.family?.length ? card.family.join('، ') : 'لا يوجد'}</span>
                        </span>
                        <span className="block">
                            <span className="block text-right" dir="ltr">
                                {card.phone || '—'}
                            </span>
                            <span className="block truncate">{card.address || ''}</span>
                        </span>
                    </span>
                </span>
            </span>
        </button>
    );
}
