import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
} from '@nestjs/common';
import { B2bCategoriesService } from './b2b-categories.service';
import { B2bCategory } from '../entities/b2b-category.entity';

@Controller('b2b/categories')
export class B2bCategoriesController {
  constructor(private readonly categoriesService: B2bCategoriesService) {}

  @Get()
  async findAll(): Promise<B2bCategory[]> {
    return this.categoriesService.findAll();
  }

  @Get('hierarchy')
  async getHierarchy(): Promise<B2bCategory[]> {
    return this.categoriesService.getHierarchy();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<B2bCategory | null> {
    return this.categoriesService.findOne(id);
  }

  @Post()
  async create(
    @Body() categoryData: Partial<B2bCategory>,
  ): Promise<B2bCategory> {
    return this.categoriesService.create(categoryData);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() categoryData: Partial<B2bCategory>,
  ): Promise<B2bCategory | null> {
    return this.categoriesService.update(id, categoryData);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    return this.categoriesService.remove(id);
  }
}
