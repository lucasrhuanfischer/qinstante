import { NextRequest, NextResponse } from 'next/server';
import { getTokenPayload } from './shared/utils/helpers/token';
import { UserTokenPayload } from './shared/types/dtos/user/auth';

interface PublicRoute {
    path: string;
    whenAuthenticated: 'next' | 'redirect';
    isPrefix?: boolean;
}

export const publicRoutes: PublicRoute[] = [
    { path: '/', whenAuthenticated: 'next' },
    { path: '/entrar', whenAuthenticated: 'redirect' },
    { path: '/cadastro', whenAuthenticated: 'redirect' },
    { path: '/criar-evento', whenAuthenticated: 'next' },
    { path: '/termos-de-uso', whenAuthenticated: 'next' },
    { path: '/politica-de-privacidade', whenAuthenticated: 'next' },
    { path: '/evento', whenAuthenticated: 'next', isPrefix: true },
];

const PUBLIC_REDIRECT_URL_WHEN_AUTHENTICATED = '/painel';
const REDIRECT_URL_WHEN_UNAUTHENTICATED = '/entrar';

export default function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // if (pathname.startsWith('/evento')) {
    //     return EventMiddleware(request);
    // }

    // Skip proxy for API routes
    if (pathname.startsWith('/api/')) {
        return NextResponse.next();
    }

    // Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
        return new NextResponse(null, {
            status: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization, refresh-token, event-token',
            },
        });
    }

    const authToken = request.cookies.get('accessToken')?.value;
    const tokenPayload = getTokenPayload<UserTokenPayload>(authToken);
    const isAuthenticated = !!authToken && !!tokenPayload?.sub;

    const publicRoute = publicRoutes.find(route => {
        if (route.isPrefix) {
            return pathname.startsWith(route.path);
        }
        return route.path === pathname;
    });

    if (!isAuthenticated && publicRoute) {
        return NextResponse.next();
    }

    if (!isAuthenticated && !publicRoute) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = REDIRECT_URL_WHEN_UNAUTHENTICATED;

        // Adicionar redirect param com a URL original (pathname + search) para redirecionar após login
        // searchParams.set() já faz a codificação automaticamente, não precisa encodeURIComponent
        const originalUrl = request.nextUrl.pathname + request.nextUrl.search;
        redirectUrl.searchParams.set('redirect', originalUrl);

        return NextResponse.redirect(redirectUrl);
    }

    if (isAuthenticated && publicRoute?.whenAuthenticated === 'redirect') {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = PUBLIC_REDIRECT_URL_WHEN_AUTHENTICATED;

        return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico, sitemap.xml, robots.txt, manifest.webmanifest (metadata files)
         * - images/ (assets públicos em /public/images — favicon/OG/manifest icon)
         *
         * Sem essas exceções o middleware redirecionava /manifest.webmanifest e os
         * ícones para /entrar quando o usuário está deslogado — quebrando PWA/favicon
         * para visitantes anônimos e crawlers (público de SEO).
         */
        '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|images/).*)',
    ],
};
