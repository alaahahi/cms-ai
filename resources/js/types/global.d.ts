import type { AxiosInstance } from 'axios';

declare global {
    interface Window {
        axios: AxiosInstance;
        Ziggy?: unknown;
    }

    function route(): { current(name?: string): boolean | string | undefined };
    function route(name: string, params?: unknown, absolute?: boolean): string;
}

export {};
