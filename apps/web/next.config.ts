import path from 'node:path';

import type { NextConfig } from 'next';

// Raiz do monorepo (pnpm workspaces): o Turbopack/output tracing precisam enxergar o node_modules da raiz.
const monorepoRoot = path.join(__dirname, '../..');

const nextConfig: NextConfig = {
    /* config options here */
    // Configuração para uploads grandes
    serverExternalPackages: [],

    // Configuração para aumentar limite de body size
    experimental: {
        // Aumentar limite de tamanho do body para uploads
        serverActions: {
            bodySizeLimit: '50mb',
        },
    },
    async headers() {
        return [
            {
                source: '/api/:path*',
                headers: [
                    { key: 'Access-Control-Allow-Origin', value: '*' },
                    { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
                    {
                        key: 'Access-Control-Allow-Headers',
                        value: 'Content-Type, Authorization, refresh-token, event-token',
                    },
                ],
            },
            {
                // Em rota dinâmica o Next 16 só põe a metadata no <head> para os robôs de `htmlLimitedBots`
                // (preview de link, Bingbot); o Googlebot recebe o `noindex` por streaming no <body>. O
                // cabeçalho chega antes do HTML, para qualquer robô.
                source: '/evento/:path*',
                headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
            },
        ];
    },

    outputFileTracingRoot: monorepoRoot,

    // Configuração do Turbopack (Next.js 16 usa Turbopack por padrão)
    turbopack: {
        root: monorepoRoot,
        rules: {
            '*.svg': {
                loaders: ['@svgr/webpack'],
                as: '*.js',
            },
        },
    },

    // Mantém webpack config para builds de produção (fallback)
    webpack(config) {
        config.module.rules.push({
            test: /\.svg$/,
            use: ['@svgr/webpack'],
        });
        return config;
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'event-mvp.s3.us-east-1.amazonaws.com',
            },
            {
                protocol: 'https',
                hostname: 'acapra.s3.us-east-1.amazonaws.com',
            },
        ],
    },
};

export default nextConfig;
