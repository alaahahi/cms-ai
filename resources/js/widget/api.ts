export type NodeKind = 'category' | 'answer' | 'link' | 'doctors' | 'request_card' | 'booking' | 'card_check';

export type WidgetNode = {
    id: number;
    kind: NodeKind;
    label: string;
    body: string | null;
    url: string | null;
    items: { name: string; detail: string }[];
};

export type Doctor = { name: string; specialty: string; slots: string[] };

export type Bootstrap = { title: string; welcome: string; nodes: WidgetNode[]; doctors: Doctor[] };

export type BookingRequest = { name: string; phone: string; card_number: string; doctor_name: string; date: string; slot: string; website: string };

export type CardRequest = { name: string; phone: string; location: string; address: string; website: string };

export class ApiError extends Error {
    constructor(public status: number, public fields: Record<string, string[]> = {}) {
        super('request failed');
    }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch(`/api/widget/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(response.status, data.errors);
    return data as T;
}

export const api = {
    bootstrap: () => request<Bootstrap>('bootstrap'),
    children: (id: number) => request<{ nodes: WidgetNode[] }>(`nodes/${id}`),
    requestAppointment: (payload: BookingRequest) => request<{ message: string }>('appointment-request', payload),
    checkCard: (card_number: string) => request<{ registered: boolean; name: string | null }>('card-check', { card_number }),
    requestCard: (payload: CardRequest) => request<{ message: string }>('card-request', payload),
};
