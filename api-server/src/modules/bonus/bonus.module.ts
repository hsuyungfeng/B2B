import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BonusService } from './bonus.service';
import { BonusController } from './bonus.controller';
import { BonusLog } from './entities/bonus-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BonusLog])],
  providers: [BonusService],
  controllers: [BonusController],
  exports: [BonusService],
})
export class BonusModule {}
