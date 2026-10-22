import { NextRequest, NextResponse } from 'next/server';
import client from '@/lib/clients/client';

export async function POST(request: NextRequest) {
    // A assinatura `stripe-signature` não é validada aqui de propósito, por enquanto: esta rota é pública e
    // aceita evento forjado. Para validar, ler o corpo bruto (`request.text()`) e chamar
    // `stripe.webhooks.constructEvent` com o `whsec_...` do endpoint antes de repassar à API.
    const body = await request.json();
    const secret = process.env.NEXT_API_SECRET;

    if (secret) {
        client.addHeaders({ 'x-api-secret': secret });
    }

    await client.webhookService.processPayment(body);

    return NextResponse.json({ message: 'Webhook received' });
}
