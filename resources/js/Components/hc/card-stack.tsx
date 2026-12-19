import { LifeCard, type LifeCardData } from '@/Components/hc/life-card';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';

/** بطاقات متراكبة يتم التنقل بينها بالأسهم */
export function CardStack({ cards }: { cards: LifeCardData[] }) {
    const [at, setAt] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const move = (step: number) => {
        setAt((i) => (i + step + cards.length) % cards.length);
        setFlipped(false);
    };
    const arrow = 'bg-ink/5 hover:bg-ink/10 grid size-9 place-items-center rounded-full';

    return (
        <div>
            <div className="relative mx-auto mb-4 max-w-sm px-3 pt-6">
                {cards.length > 2 && <div className="bg-rail/20 absolute inset-x-10 top-0 h-10 rounded-t-[22px]" />}
                {cards.length > 1 && <div className="bg-rail/40 absolute inset-x-6 top-3 h-10 rounded-t-[22px]" />}
                <LifeCard card={cards[at] ?? cards[0]} flipped={flipped} onClick={() => setFlipped((v) => !v)} className="relative" />
            </div>
            <div className="flex items-center justify-center gap-2">
                <button type="button" aria-label="البطاقة السابقة" className={arrow} onClick={() => move(-1)}>
                    <ChevronRight className="size-4" />
                </button>
                <button type="button" className="bg-ink/5 hover:bg-ink/10 flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold" onClick={() => setFlipped((v) => !v)}>
                    <RefreshCw className="size-3.5" />
                    قلب
                </button>
                <button type="button" aria-label="البطاقة التالية" className={arrow} onClick={() => move(1)}>
                    <ChevronLeft className="size-4" />
                </button>
            </div>
        </div>
    );
}
