import { Controller, Get, Param } from '@nestjs/common';
import { AppService } from './app.service';
import { MomoService } from './momo/momo.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly momoService: MomoService,
  ) {}

  @Get()
  async getHello() {
    const balance = await this.momoService.createDisbursement({
      amount: 500,
      recipientPhone: '2500000000',
    });

    return { balance, message: 'Hello World!' };
  }

  @Get(':refId')
  async getTransaction(@Param('refId') refId: string) {
    const status = await this.momoService.getTransferStatus(refId);

    return status;
  }
}
