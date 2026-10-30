import { Body, Controller, Inject, Post } from '@nestjs/common';

import { ProcessPaymentDTO } from './dto/processPayment.dto';
import { ProcessPaymentService } from './processPayment.service';

import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';

@Controller('/webhook/payment/process-payment')
export class ProcessPaymentController {
  constructor(
    private readonly useCase: ProcessPaymentService,
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
  ) {}

  @Post()
  async handle(@Body() body: ProcessPaymentDTO): Promise<void> {
    /** @todo: validate the webhook signature */
    if (body?.data?.object?.id) {
      await this.transactionManager.run(() => this.useCase.execute(body));
    }
  }
}
