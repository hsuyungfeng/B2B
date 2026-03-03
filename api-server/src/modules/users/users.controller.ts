import {
  Controller,
  Get,
  Param,
  Query,
  Post,
  Put,
  Delete,
  Body,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getAllUsers(
    @Query('role') role?: string,
    @Query('status') status?: string,
  ) {
    return this.usersService.findAll({ role, status });
  }

  @Post()
  async createUser(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get('leaders/nearby')
  async getNearbyLeaders(
    @Query('lat') lat: string,
    @Query('lon') lon: string,
    @Query('radius') radius: string = '5',
  ) {
    return this.usersService.getLeadersWithinRadius(
      parseFloat(lat),
      parseFloat(lon),
      parseFloat(radius),
    );
  }

  @Get('leaders/search')
  async searchLeaders(
    @Query('name') name?: string,
    @Query('area') area?: string,
  ) {
    if (name) {
      return this.usersService.findLeadersByName(name);
    }
    if (area) {
      return this.usersService.findLeadersByArea(area);
    }
    return this.usersService.findAllLeaders();
  }

  @Get(':id')
  async getUser(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Put(':id')
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  async deleteUser(@Param('id') id: string) {
    return this.usersService.delete(id);
  }
}
