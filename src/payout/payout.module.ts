import { Module } from '@nestjs/common';
import { PayoutController } from './payout.controller';
import { PayoutService } from './payout.service';
import { MomoModule } from 'src/momo/momo.module';

@Module({
  controllers: [PayoutController],
  providers: [PayoutService],
  imports: [MomoModule],
})
export class PayoutModule {}
