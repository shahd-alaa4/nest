import { Module } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';
import { BrandModel, CategoryModel, ProductModel } from 'src/model';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';

@Module({
  imports: [CategoryModel, BrandModel, ProductModel],
  controllers: [CategoryController],
  providers: [CategoryService, CategoryRepository, BrandRepository, S3Service, ProductRepository],
})
export class CategoryModule { }
