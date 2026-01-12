import { Module } from '@nestjs/common';
import { MomoService } from './momo.service';

@Module({
  providers: [MomoService],
})
export class MomoModule {}
