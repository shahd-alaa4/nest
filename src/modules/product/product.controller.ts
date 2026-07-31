import { Controller, Get, Post, Body, Patch, Param, Delete, UseInterceptors, UploadedFiles, Query } from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto, UpdateProductParamsDto } from './dto/update-product.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { cloudMulter, fileFieldValidation } from 'src/common/utils';
import { Auth, User } from 'src/common/decorator';
import { RoleEnum } from 'src/common/enums';
import type { HUserDocument } from 'src/model';
import { IFile, IPaginate, IProduct } from 'src/common/interfaces';
import { CustomCacheInterceptor } from 'src/common/interceptor/cache.interceptor';
import { paginateDto } from 'src/common/dto';

@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) { }


  @UseInterceptors(FileFieldsInterceptor([
    { name: "image", maxCount: 1 },
    { name: "gallery", maxCount: 3 }],
    cloudMulter({ validation: fileFieldValidation.image })))
  @Auth([RoleEnum.ADMIN])
  @Post()
  async create(
    @Body() createProductDto: CreateProductDto,
    @User() user: HUserDocument,

    @UploadedFiles()
    files?: {
      image?: IFile[];
      gallery?: IFile[];
    }) {
    return await this.productService.create(createProductDto, user, files);
  }

  @UseInterceptors(CustomCacheInterceptor)
  @Get()
  async findAll(@Query() query: paginateDto): Promise<IPaginate<IProduct>> {
    return await this.productService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productService.findOne(+id);
  }

  @UseInterceptors(FileFieldsInterceptor([
    { name: "image", maxCount: 1 },
    { name: "gallery", maxCount: 3 }],
    cloudMulter({ validation: fileFieldValidation.image })))
  @Auth([RoleEnum.ADMIN])
  @Patch(':productId')
  update(
    @Param() params: UpdateProductParamsDto,
    @Body() updateProductDto: UpdateProductDto,
    @User() user: HUserDocument,

    @UploadedFiles()
    files?: {
      image?: IFile[];
      gallery?: IFile[];
    }) {
    return this.productService.update(params, updateProductDto, user, files);
  }

  @Delete(':productId')
  @Auth([RoleEnum.ADMIN])
  remove(
    @User() user: HUserDocument,
    @Param() params: UpdateProductParamsDto,
  ) {
    return this.productService.remove(params, user);
  }
}
