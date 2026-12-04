import { buildSuccessUrl } from './stripe';

import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';

describe('buildSuccessUrl', () => {
  const originalUrl = process.env.SUCCESS_EVENT_PAYMENT_URL;

  afterEach(() => {
    process.env.SUCCESS_EVENT_PAYMENT_URL = originalUrl;
  });

  it('should replace the event id in the configured url when no path is given', () => {
    process.env.SUCCESS_EVENT_PAYMENT_URL = 'https://app.test/painel/eventos/{eventId}/acessos';
    const event = fakeEvent();

    expect(buildSuccessUrl(event)).toBe(`https://app.test/painel/eventos/${event.id.toValue()}/acessos`);
  });

  it('should use the given path on the configured origin', () => {
    process.env.SUCCESS_EVENT_PAYMENT_URL = 'https://app.test/painel/eventos';
    const event = fakeEvent();

    expect(buildSuccessUrl(event, '/painel/eventos/{eventId}/pronto')).toBe(
      `https://app.test/painel/eventos/${event.id.toValue()}/pronto`,
    );
  });

  it('should keep the query string of the given path', () => {
    process.env.SUCCESS_EVENT_PAYMENT_URL = 'https://app.test/painel/eventos';
    const event = fakeEvent();

    expect(buildSuccessUrl(event, '/criar-evento?evento={eventId}')).toBe(
      `https://app.test/criar-evento?evento=${event.id.toValue()}`,
    );
  });

  it('should not leave the configured origin when the path is an absolute url', () => {
    process.env.SUCCESS_EVENT_PAYMENT_URL = 'https://app.test/painel/eventos';

    expect(new URL(buildSuccessUrl(fakeEvent(), '//evil.test/x')).origin).toBe('https://app.test');
  });

  it('should throw when the success url is not configured', () => {
    delete process.env.SUCCESS_EVENT_PAYMENT_URL;

    expect(() => buildSuccessUrl(fakeEvent())).toThrow('SUCCESS_EVENT_PAYMENT_URL is not set');
  });
});
