import { useEffect, useRef } from 'react';
import { BookingRequestForm } from './BookingRequestForm';
import { CardCheckForm } from './CardCheckForm';
import { CardRequestForm } from './CardRequestForm';
import type { Message, Option } from './useConversation';

export function Chat({ messages, options, onReply }: { messages: Message[]; options: Option[]; onReply: (text: string) => void }) {
    const end = useRef<HTMLDivElement>(null);

    useEffect(() => {
        end.current?.scrollIntoView({ block: 'nearest' });
    }, [messages, options]);

    return (
        <div className="ha-chat" role="log" aria-live="polite">
            {messages.map((m) => (
                <div key={m.id} className={`ha-row ${m.kind === 'user' ? 'ha-row--user' : ''}`}>
                    {(m.kind === 'bot' || m.kind === 'user') && <div className="ha-bubble">{m.text}</div>}
                    {m.kind === 'doctors' && (
                        <ul className="ha-card ha-list">
                            {m.doctors.map((d) => (
                                <li key={d.name}>
                                    <b>{d.name}</b>
                                    <small>{d.specialty}</small>
                                    <button type="button" className="ha-locate" onClick={() => m.onBook(d.name)}>
                                        احجز موعد ←
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {m.kind === 'booking' && <BookingRequestForm doctors={m.doctors} doctor={m.doctor} onDone={onReply} />}
                    {m.kind === 'link' && (
                        <a className="ha-card" href={m.url} target="_blank" rel="noopener noreferrer">
                            {m.label} ←
                        </a>
                    )}
                    {m.kind === 'card_check' && <CardCheckForm onMissing={m.onMissing} />}
                    {m.kind === 'form' && <CardRequestForm onDone={onReply} />}
                </div>
            ))}
            <div className="ha-options">
                {options.map((o) => (
                    <button key={o.label} type="button" className={o.primary ? 'ha-primary' : ''} onClick={o.onClick}>
                        {o.label}
                    </button>
                ))}
            </div>
            <div ref={end} />
        </div>
    );
}
