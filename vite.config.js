import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import os from 'os';

const herdCertDir = path.join(os.homedir(), '.config', 'herd', 'config', 'valet', 'Certificates');
const herdKey = path.join(herdCertDir, 'cms-ai.test.key');
const herdCrt = path.join(herdCertDir, 'cms-ai.test.crt');
const hasHerdCerts = fs.existsSync(herdKey) && fs.existsSync(herdCrt);

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx', 'resources/js/widget/main.tsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@': path.resolve('resources/js'),
        },
    },
    esbuild: {
        jsx: 'automatic',
    },
    server: {
        host: '127.0.0.1',
        port: 5173,
        strictPort: true,
        https: hasHerdCerts
            ? {
                  key: fs.readFileSync(herdKey),
                  cert: fs.readFileSync(herdCrt),
              }
            : false,
        hmr: {
            host: '127.0.0.1',
            protocol: hasHerdCerts ? 'wss' : 'ws',
        },
    },
});
