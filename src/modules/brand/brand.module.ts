import { Module } from '@nestjs/common';
import { BrandService } from './brand.service';
import { BrandController } from './brand.controller';
import { BrandRepository, ProductRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';
import { BrandModel, ProductModel } from 'src/model';

@Module({
  imports: [BrandModel, ProductModel],
  controllers: [BrandController],
  providers: [BrandService, BrandRepository, S3Service, ProductRepository],
})
export class BrandModule { }
