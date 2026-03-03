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
import { FeeCalculationService } from '../services/fee-calculation.service';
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
import { CalculateMonthlyFeeDto } from '../dtos/fee.dto';
import { MonthlyPlatformFeeStatus } from '../entities/monthly-platform-fee.entity';
import { ActivationFeeStatus } from '../entities/account-activation-fee.entity';

@ApiTags('finance-fees')
@ApiBearerAuth()
@Controller('finance/fees')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FeeController {
  constructor(private readonly feeCalculationService: FeeCalculationService) {}

  @Post('monthly')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '計算月平台費（管理員專用）' })
  @ApiResponse({ status: 201, description: '計算成功' })
  @ApiResponse({ status: 400, description: '計算失敗，參數錯誤' })
  async calculateMonthlyFee(@Body() calculateDto: CalculateMonthlyFeeDto) {
    return this.feeCalculationService.calculateMonthlyPlatformFee(
      calculateDto.userId,
      calculateDto.userType,
      calculateDto.month,
      calculateDto.orderTotal,
    );
  }

  @Post('activation/:userId')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '計算帳戶開通費（管理員專用）' })
  @ApiResponse({ status: 201, description: '計算成功' })
  @ApiResponse({ status: 400, description: '計算失敗，參數錯誤' })
  async calculateActivationFee(@Param('userId') userId: string) {
    const userType = UserRole.SUPPLIER;
    return this.feeCalculationService.calculateActivationFee(userId, userType);
  }

  @Post('monthly/:feeId/pay')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '支付月平台費' })
  @ApiResponse({ status: 200, description: '支付成功' })
  @ApiResponse({ status: 400, description: '支付失敗，餘額不足或參數錯誤' })
  async payMonthlyFee(@Param('feeId') feeId: string) {
    return this.feeCalculationService.payMonthlyFee(feeId);
  }

  @Post('activation/:feeId/pay')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '支付帳戶開通費' })
  @ApiResponse({ status: 200, description: '支付成功' })
  @ApiResponse({ status: 400, description: '支付失敗，餘額不足或參數錯誤' })
  async payActivationFee(@Param('feeId') feeId: string) {
    return this.feeCalculationService.payActivationFee(feeId);
  }

  @Get('monthly/my-fees')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取當前用戶月平台費' })
  @ApiResponse({ status: 200, description: '成功獲取費用列表' })
  async getMyMonthlyFees(
    @Request() req,
    @Query('status') status?: MonthlyPlatformFeeStatus,
    @Query('month') month?: string,
    @Query('startMonth') startMonth?: string,
    @Query('endMonth') endMonth?: string,
  ) {
    const filters = {
      userId: req.user.id,
      status,
      month,
      startMonth,
      endMonth,
    };

    return this.feeCalculationService.getMonthlyFees(filters);
  }

  @Get('activation/my-fees')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取當前用戶帳戶開通費' })
  @ApiResponse({ status: 200, description: '成功獲取費用列表' })
  async getMyActivationFees(
    @Request() req,
    @Query('status') status?: ActivationFeeStatus,
  ) {
    const filters = {
      userId: req.user.id,
      status,
    };

    return this.feeCalculationService.getActivationFees(filters);
  }

  @Get('monthly')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取所有月平台費（管理員專用）' })
  @ApiResponse({ status: 200, description: '成功獲取費用列表' })
  async getAllMonthlyFees(
    @Query('userId') userId?: string,
    @Query('userType') userType?: UserRole,
    @Query('status') status?: MonthlyPlatformFeeStatus,
    @Query('month') month?: string,
    @Query('startMonth') startMonth?: string,
    @Query('endMonth') endMonth?: string,
  ) {
    const filters = {
      userId,
      userType,
      status,
      month,
      startMonth,
      endMonth,
    };

    return this.feeCalculationService.getMonthlyFees(filters);
  }

  @Get('activation')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取所有帳戶開通費（管理員專用）' })
  @ApiResponse({ status: 200, description: '成功獲取費用列表' })
  async getAllActivationFees(
    @Query('userId') userId?: string,
    @Query('userType') userType?: UserRole,
    @Query('status') status?: ActivationFeeStatus,
  ) {
    const filters = {
      userId,
      userType,
      status,
    };

    return this.feeCalculationService.getActivationFees(filters);
  }

  @Get('stats')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取費用統計（管理員專用）' })
  @ApiResponse({ status: 200, description: '成功獲取統計信息' })
  async getFeeStats(@Query('month') month?: string) {
    return this.feeCalculationService.getFeeStats(month);
  }

  @Put('monthly/:feeId/mark-overdue')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '標記月平台費為逾期（管理員專用）' })
  @ApiResponse({ status: 200, description: '標記成功' })
  @ApiResponse({ status: 400, description: '標記失敗，參數錯誤' })
  async markMonthlyFeeAsOverdue(@Param('feeId') feeId: string) {
    return this.feeCalculationService.markMonthlyFeeAsOverdue(feeId);
  }

  @Post('check-overdue')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '檢查逾期費用（管理員專用）' })
  @ApiResponse({ status: 200, description: '檢查完成' })
  async checkOverdueFees() {
    return this.feeCalculationService.checkOverdueFees();
  }

  @Get('monthly/unpaid')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取當前用戶未支付月平台費' })
  @ApiResponse({ status: 200, description: '成功獲取未支付費用' })
  async getMyUnpaidMonthlyFees(@Request() req) {
    const filters = {
      userId: req.user.id,
      status: MonthlyPlatformFeeStatus.PENDING,
    };

    return this.feeCalculationService.getMonthlyFees(filters);
  }

  @Get('monthly/:feeId')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取指定月平台費詳情' })
  @ApiResponse({ status: 200, description: '成功獲取費用詳情' })
  @ApiResponse({ status: 404, description: '費用不存在' })
  async getMonthlyFeeDetail(@Param('feeId') feeId: string) {
    const fees = await this.feeCalculationService.getMonthlyFees();
    const fee = fees.find((f) => f.id === feeId);

    if (!fee) {
      throw new Error('Fee not found');
    }

    return fee;
  }
}
