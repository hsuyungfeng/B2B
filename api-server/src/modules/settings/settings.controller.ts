import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('settings')
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  async getAll() {
    return this.settingsService.findAll();
  }

  @Get(':key')
  async get(@Param('key') key: string) {
    const value = await this.settingsService.get(key);
    return { key, value };
  }

  @Put(':key')
  async set(@Param('key') key: string, @Body('value') value: string) {
    return this.settingsService.set(key, value);
  }

  @Put()
  async setAll(@Body() body: { settings: { key: string; value: string }[] }) {
    return this.settingsService.setMany(body.settings);
  }
}
