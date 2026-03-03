import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { B2bCategory } from '../entities/b2b-category.entity';

@Injectable()
export class B2bCategoriesService {
  constructor(
    @InjectRepository(B2bCategory)
    private readonly categoriesRepository: Repository<B2bCategory>,
  ) {}

  async findAll(): Promise<B2bCategory[]> {
    return this.categoriesRepository.find({
      order: { sortOrder: 'ASC', name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<B2bCategory | null> {
    return this.categoriesRepository.findOne({ where: { id } });
  }

  async create(categoryData: Partial<B2bCategory>): Promise<B2bCategory> {
    const category = this.categoriesRepository.create(categoryData);
    return this.categoriesRepository.save(category);
  }

  async update(
    id: string,
    categoryData: Partial<B2bCategory>,
  ): Promise<B2bCategory | null> {
    await this.categoriesRepository.update(id, categoryData);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.categoriesRepository.delete(id);
  }

  async getHierarchy(): Promise<B2bCategory[]> {
    const categories = await this.categoriesRepository.find({
      order: { level: 'ASC', sortOrder: 'ASC', name: 'ASC' },
    });

    const categoryMap = new Map<string, B2bCategory>();
    const rootCategories: B2bCategory[] = [];

    categories.forEach((category) => {
      category.children = [];
      categoryMap.set(category.id, category);
    });

    categories.forEach((category) => {
      if (category.parentId) {
        const parent = categoryMap.get(category.parentId);
        if (parent) {
          parent.children.push(category);
        }
      } else {
        rootCategories.push(category);
      }
    });

    return rootCategories;
  }
}
