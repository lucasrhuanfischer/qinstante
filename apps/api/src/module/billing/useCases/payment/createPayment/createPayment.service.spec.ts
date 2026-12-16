import { CreatePaymentService } from './createPayment.service';

import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { makePaymentGatewayByType } from '@/shared/infra/paymentGateway/factories/paymentGateway';

jest.mock('@/shared/infra/paymentGateway/factories/paymentGateway');

describe('CreatePaymentService', () => {
  const paymentRepo = { create: jest.fn() };
  const gateway = { createPaymentLink: jest.fn(), getPaymentLinkStatus: jest.fn() };
  const service = new CreatePaymentService(paymentRepo as never);
  const plan = fakePlan({ price: 14990 } as never);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(makePaymentGatewayByType).mockReturnValue(gateway);
    gateway.createPaymentLink.mockResolvedValue({ integratorId: 'cs_test', paymentUrl: 'https://pay' });
    paymentRepo.create.mockImplementation(async (payment) => payment);
  });

  it('should charge the plan price when there is no coupon', async () => {
    const payment = await service.execute({ event: fakeEvent(), plan });

    expect(gateway.createPaymentLink).toHaveBeenCalledWith(expect.objectContaining({ amount: 14990 }));
    expect(payment.amount).toBe(14990);
  });

  it('should charge the plan price minus the coupon discount', async () => {
    const payment = await service.execute({
      event: fakeEvent(),
      plan,
      coupon: fakeCoupon({ discountAmount: 5000 }),
    });

    expect(gateway.createPaymentLink).toHaveBeenCalledWith(expect.objectContaining({ amount: 9990 }));
    expect(payment.amount).toBe(9990);
  });

  it('should skip the checkout when the coupon covers the price', async () => {
    const payment = await service.execute({
      event: fakeEvent(),
      plan,
      coupon: fakeCoupon({ discountAmount: 20000 }),
    });

    expect(payment).toBeNull();
    expect(gateway.createPaymentLink).not.toHaveBeenCalled();
  });
});
