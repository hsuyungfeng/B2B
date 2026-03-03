import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import {
  User,
  SupplierProfile,
  LeaderProfile,
  ConsumerProfile,
} from './entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      SupplierProfile,
      LeaderProfile,
      ConsumerProfile,
    ]),
  ],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
