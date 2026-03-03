import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformSetting } from './entities/platform-setting.entity';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(PlatformSetting)
    private settingsRepository: Repository<PlatformSetting>,
  ) {}

  async findAll(): Promise<PlatformSetting[]> {
    return this.settingsRepository.find();
  }

  async findByKey(key: string): Promise<PlatformSetting | null> {
    return this.settingsRepository.findOne({ where: { key } });
  }

  async get(key: string): Promise<string> {
    const setting = await this.findByKey(key);
    if (!setting) {
      throw new NotFoundException(`Setting ${key} not found`);
    }
    return setting.value;
  }

  async set(key: string, value: string): Promise<PlatformSetting> {
    let setting = await this.findByKey(key);
    if (setting) {
      setting.value = value;
    } else {
      setting = this.settingsRepository.create({ key, value });
    }
    return this.settingsRepository.save(setting);
  }

  async setMany(
    settings: { key: string; value: string }[],
  ): Promise<PlatformSetting[]> {
    const results: PlatformSetting[] = [];
    for (const s of settings) {
      const setting = await this.set(s.key, s.value);
      results.push(setting);
    }
    return results;
  }
}
