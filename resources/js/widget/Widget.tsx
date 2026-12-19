import { useEffect, useState } from 'react';
import { Chat } from './Chat';
import { useConversation } from './useConversation';

export function Widget() {
    const [open, setOpen] = useState(false);
    const conversation = useConversation();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const toggle = () => {
        if (!open) void conversation.start();
        setOpen(!open);
    };

    return (
        <div className="ha-root" dir="rtl">
            {/* تبقى اللوحة في الصفحة حتى لا يضيع ما كتبه الزائر عند الإغلاق */}
            <section className="ha-panel" hidden={!open} aria-label={conversation.title}>
                <header>
                    <h2>{conversation.title}</h2>
                    <button type="button" aria-label="إغلاق" onClick={() => setOpen(false)}>✕</button>
                </header>
                <Chat messages={conversation.messages} options={conversation.options} onReply={conversation.reply} />
            </section>
            <button type="button" className="ha-launcher" aria-expanded={open} aria-label={open ? 'إغلاق المساعد' : 'افتح المساعد'} onClick={toggle}>
                {open ? (
                    '✕'
                ) : (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4.5 6.75A2.25 2.25 0 016.75 4.5h10.5a2.25 2.25 0 012.25 2.25v7.5a2.25 2.25 0 01-2.25 2.25H9.3l-4.8 3V6.75z" />
                        <path d="M9 10.5h.01M12 10.5h.01M15 10.5h.01" strokeWidth="2.6" strokeLinecap="round" />
                    </svg>
                )}
            </button>
        </div>
    );
}
