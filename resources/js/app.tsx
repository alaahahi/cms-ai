import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import React, { Component, ReactNode } from 'react';

const appName = document.title || 'Hayat Card';

class RootErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
    state = { error: null as Error | null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    render() {
        if (this.state.error) {
            return (
                <div style={{ padding: 24, fontFamily: 'sans-serif', direction: 'rtl' }}>
                    <h1 style={{ color: '#b91c1c' }}>خطأ في الواجهة</h1>
                    <pre style={{ whiteSpace: 'pre-wrap', background: '#fef2f2', padding: 12 }}>
                        {this.state.error.message}
                        {'\n'}
                        {this.state.error.stack}
                    </pre>
                </div>
            );
        }
        return this.props.children;
    }
}

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(`./Pages/${name}.tsx`, import.meta.glob('./Pages/**/*.tsx')),
    setup({ el, App, props }) {
        createRoot(el).render(
            <RootErrorBoundary>
                <App {...props} />
            </RootErrorBoundary>,
        );
    },
    progress: {
        color: '#1f7a68',
    },
});
