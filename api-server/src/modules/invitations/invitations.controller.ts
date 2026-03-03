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
import { InvitationsService } from './invitations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities';

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get('search')
  async searchLeaders(@Query('keyword') keyword: string) {
    return this.invitationsService.searchLeaders(keyword);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  async create(
    @Request() req: any,
    @Body() data: { leaderId: string; message?: string },
  ) {
    return this.invitationsService.create(
      req.user.id,
      data.leaderId,
      data.message,
    );
  }

  @Get('my-invitations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  async getMyInvitations(@Request() req: any) {
    return this.invitationsService.findByConsumer(req.user.id);
  }

  @Get('received')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async getReceivedInvitations(@Request() req: any) {
    return this.invitationsService.findByLeader(req.user.id);
  }

  @Put(':id/respond')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async respond(
    @Request() req: any,
    @Param('id') id: string,
    @Body() data: { accepted: boolean },
  ) {
    return this.invitationsService.respond(req.user.id, id, data.accepted);
  }
}
