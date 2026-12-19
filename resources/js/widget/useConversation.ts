import { useRef, useState } from 'react';
import { api, type Bootstrap, type Doctor, type WidgetNode } from './api';

export type Option = { label: string; onClick: () => void; primary?: boolean };

export type Message =
    | { id: number; kind: 'bot'; text: string }
    | { id: number; kind: 'user'; text: string }
    | { id: number; kind: 'doctors'; doctors: Doctor[]; onBook: (name: string) => void }
    | { id: number; kind: 'booking'; doctors: Doctor[]; doctor: string }
    | { id: number; kind: 'link'; label: string; url: string }
    | { id: number; kind: 'form' }
    | { id: number; kind: 'card_check'; onMissing: () => void };

type Draft = Message extends infer M ? (M extends Message ? Omit<M, 'id'> : never) : never;

export function useConversation() {
    const [boot, setBoot] = useState<Bootstrap | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [options, setOptions] = useState<Option[]>([]);
    const nextId = useRef(1);
    const loading = useRef(false);

    const push = (...drafts: Draft[]) => {
        const added = drafts.map((d) => ({ ...d, id: nextId.current++ }) as Message);
        setMessages((list) => [...list, ...added]);
    };

    const nodeOptions = (nodes: WidgetNode[], data: Bootstrap): Option[] => nodes.map((node) => ({ label: node.label, onClick: () => void open(node, data) }));

    const home = (data: Bootstrap) => setOptions(nodeOptions(data.nodes, data));

    const backHome = (data: Bootstrap): Option => ({
        label: 'القائمة الرئيسية',
        primary: true,
        onClick: () => {
            push({ kind: 'user', text: 'القائمة الرئيسية' });
            home(data);
        },
    });

    async function open(node: WidgetNode, data: Bootstrap) {
        push({ kind: 'user', text: node.label });
        setOptions([]);

        if (node.kind === 'category') {
            try {
                const { nodes } = await api.children(node.id);
                push({ kind: 'bot', text: nodes.length ? node.label : 'لا توجد أسئلة هنا بعد.' });
                setOptions([...nodeOptions(nodes, data), backHome(data)]);
            } catch {
                push({ kind: 'bot', text: 'تعذر التحميل، حاول مرة ثانية.' });
                setOptions([{ label: 'إعادة المحاولة', onClick: () => void open(node, data) }, backHome(data)]);
            }
            return;
        }

        if (node.body) push({ kind: 'bot', text: node.body });
        if (node.kind === 'doctors') push({ kind: 'doctors', doctors: data.doctors, onBook: (name) => book(data, name) });
        if (node.kind === 'link' && node.url) push({ kind: 'link', label: node.label, url: node.url });
        if (node.kind === 'request_card') push({ kind: 'bot', text: 'املأ المعلومات وسنتواصل معك.' }, { kind: 'form' });
        if (node.kind === 'card_check') push({ kind: 'card_check', onMissing: () => push({ kind: 'bot', text: 'هذا الرقم غير مسجّل. اطلب بطاقتك من هنا:' }, { kind: 'form' }) });
        if (node.kind === 'booking') push({ kind: 'booking', doctors: data.doctors, doctor: '' });
        setOptions([backHome(data)]);
    }

    function book(data: Bootstrap, doctor: string) {
        push({ kind: 'user', text: `حجز موعد عند ${doctor}` }, { kind: 'booking', doctors: data.doctors, doctor });
        setOptions([backHome(data)]);
    }

    async function start() {
        if (boot || loading.current) return;
        loading.current = true;
        setOptions([]);
        try {
            const data = await api.bootstrap();
            setBoot(data);
            setMessages([]);
            push({ kind: 'bot', text: data.welcome });
            home(data);
        } catch {
            setMessages([]);
            push({ kind: 'bot', text: 'تعذر الاتصال، تأكد من الإنترنت.' });
            setOptions([{ label: 'إعادة المحاولة', primary: true, onClick: () => void start() }]);
        } finally {
            loading.current = false;
        }
    }

    return { title: boot?.title || 'المساعد', messages, options, start, reply: (text: string) => push({ kind: 'bot', text }) };
}
