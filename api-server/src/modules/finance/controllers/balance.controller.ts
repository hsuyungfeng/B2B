import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { BalanceService } from '../services/balance.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities/user-role.enum';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TopupBalanceDto } from '../dtos/balance.dto';
import { DeductBalanceDto } from '../dtos/balance.dto';
import { UpdateSafetyBalanceDto } from '../dtos/balance.dto';
import { TransactionType } from '../entities/prepaid-transaction.entity';

@ApiTags('finance-balance')
@ApiBearerAuth()
@Controller('finance/balance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Get('my-balance')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取當前用戶餘額' })
  @ApiResponse({ status: 200, description: '成功獲取餘額信息' })
  @ApiResponse({ status: 404, description: '餘額記錄不存在' })
  async getMyBalance(@Request() req) {
    return this.balanceService.getBalance(req.user.id);
  }

  @Get('my-balance/summary')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取當前用戶餘額摘要' })
  @ApiResponse({ status: 200, description: '成功獲取餘額摘要' })
  @ApiResponse({ status: 404, description: '餘額記錄不存在' })
  async getMyBalanceSummary(@Request() req) {
    return this.balanceService.getBalanceSummary(req.user.id);
  }

  @Post('topup')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '充值預付餘額' })
  @ApiResponse({ status: 201, description: '充值成功' })
  @ApiResponse({ status: 400, description: '充值失敗，參數錯誤' })
  async topupBalance(@Request() req, @Body() topupDto: TopupBalanceDto) {
    return this.balanceService.topupBalance(
      req.user.id,
      topupDto.amount,
      topupDto.referenceId,
      topupDto.description,
    );
  }

  @Post('deduct')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '扣除預付餘額' })
  @ApiResponse({ status: 201, description: '扣款成功' })
  @ApiResponse({ status: 400, description: '扣款失敗，餘額不足或參數錯誤' })
  async deductBalance(@Request() req, @Body() deductDto: DeductBalanceDto) {
    return this.balanceService.deductBalance(
      req.user.id,
      deductDto.amount,
      deductDto.referenceId,
      deductDto.referenceType,
      deductDto.description,
    );
  }

  @Get('my-transactions')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取當前用戶交易記錄' })
  @ApiResponse({ status: 200, description: '成功獲取交易記錄' })
  async getMyTransactions(
    @Request() req,
    @Query('transactionType') transactionType?: TransactionType,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const filters = {
      transactionType,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    };

    return this.balanceService.getTransactions(req.user.id, filters);
  }

  @Put('safety-balance')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '更新安全餘額' })
  @ApiResponse({ status: 200, description: '安全餘額更新成功' })
  @ApiResponse({ status: 400, description: '更新失敗，參數錯誤' })
  async updateSafetyBalance(
    @Request() req,
    @Body() updateDto: UpdateSafetyBalanceDto,
  ) {
    return this.balanceService.updateSafetyBalance(
      req.user.id,
      updateDto.safetyBalance,
    );
  }

  @Get('check-sufficiency/:amount')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '檢查餘額是否足夠' })
  @ApiResponse({ status: 200, description: '檢查成功' })
  @ApiResponse({ status: 404, description: '餘額記錄不存在' })
  async checkBalanceSufficiency(
    @Request() req,
    @Param('amount') amount: string,
  ) {
    const isSufficient = await this.balanceService.checkBalanceSufficiency(
      req.user.id,
      amount,
    );

    return {
      isSufficient,
      message: isSufficient ? '餘額充足' : '餘額不足',
    };
  }

  @Get('admin/low-balance-users')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取餘額不足的用戶列表（管理員專用）' })
  @ApiResponse({ status: 200, description: '成功獲取列表' })
  async getUsersWithLowBalance() {
    return this.balanceService.getUsersWithLowBalance();
  }

  @Get(':userId')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取指定用戶餘額（管理員專用）' })
  @ApiResponse({ status: 200, description: '成功獲取餘額信息' })
  @ApiResponse({ status: 404, description: '餘額記錄不存在' })
  async getUserBalance(@Param('userId') userId: string) {
    return this.balanceService.getBalance(userId);
  }

  @Get(':userId/transactions')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取指定用戶交易記錄（管理員專用）' })
  @ApiResponse({ status: 200, description: '成功獲取交易記錄' })
  async getUserTransactions(
    @Param('userId') userId: string,
    @Query('transactionType') transactionType?: TransactionType,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const filters = {
      transactionType,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    };

    return this.balanceService.getTransactions(userId, filters);
  }
}
