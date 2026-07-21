import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto, UpdateProductParamsDto } from './dto/update-product.dto';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';
import { HUserDocument } from 'src/model';
import { IFile, IProduct } from 'src/common/interfaces';
import { Types } from 'mongoose';
import { randomUUID } from 'crypto';
import { generateSlug } from 'src/common/utils';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly s3Service: S3Service,
    private readonly brandRepository: BrandRepository,
    private readonly categoryRepository: CategoryRepository,
  ) { }

  private async deleteAttachments(gallery: string[] = [], image?: string) {
    let Keys: { Key: string }[] = [];

    if (image) {
      Keys.push({ Key: image });
    }

    if (gallery.length) {
      Keys.push(...gallery.map(ele => ({ Key: ele })));
    }

    if (!Keys.length) return;

    await this.s3Service.deleteAssets({ Keys });
  }

  async create(
    { brandId, categoryId, description, name, originalPrice, salePrice, discountPercent = 0, stock }: CreateProductDto,
    user: HUserDocument,
    files?: {
      image?: IFile[];
      gallery?: IFile[];
    }

  ): Promise<IProduct> {
    brandId = new Types.ObjectId(brandId)
    categoryId = new Types.ObjectId(categoryId)

    const category = await this.categoryRepository.findOne({ filter: { _id: categoryId } })
    if (!category) throw new NotFoundException("brand not Exist")

    const brand = await this.brandRepository.findOne({ filter: { _id: brandId } })
    if (!brand) throw new NotFoundException("brand not Exist")

    const finalPrice: number = Number((salePrice - (salePrice * (discountPercent / 100))).toFixed(2))

    const productId: string = randomUUID().slice(0, 6)

    let image: string | undefined;

    if (files?.image?.length) {
      image = await this.s3Service.uploadAsset({
        file: files.image[0],
        path: `Products/${productId}`
      });
    }

    let gallery: string[] = [];

    if (files?.gallery?.length) {
      gallery = await this.s3Service.uploadAssets({
        files: files.gallery,
        path: `Products/${productId}/gallery`
      });
    }

    const product = await this.productRepository.createOne({
      data: {
        brandId, categoryId, description,
        name, originalPrice, salePrice, discountPercent,
        finalPrice, stock, productId, image, gallery,
        creadedBy: user._id
      }
    })

    if (!product) {
      if (image || gallery.length) {
        await this.s3Service.deleteFolderByPrefix({
          prefix: `Products/${productId}`,
        });
      }

      throw new BadRequestException("Fail to create this product");
    }
    return product.toJSON();
  }

  findAll() {
    return `This action returns all product`;
  }

  findOne(id: number) {
    return `This action returns a #${id} product`;
  }



  async update({ productId }: UpdateProductParamsDto, {
    removeGallery = [], brandId, categoryId, description, name,
    originalPrice, salePrice, discountPercent, stock }: UpdateProductDto, user: HUserDocument,
    files?: {
      image?: IFile[];
      gallery?: IFile[];
    }): Promise<IProduct> {

    const checkDuplicated = await this.productRepository.findOne({
      filter: {
        name,
        _id: { $ne: productId },
        paranoid: false,
      },
    });

    if (checkDuplicated) {
      throw new BadRequestException("Product already exists");
    }

    const product = await this.productRepository.findOne({
      filter: {
        _id: productId
      }
    })
    if (!product) throw new NotFoundException("product not Exist")

    if (brandId) {
      const brand = await this.brandRepository.findOne({ filter: { _id: brandId, paranoid: false } })
      if (!brand) throw new NotFoundException("brand not Exist")
    }

    if (categoryId) {
      const category = await this.categoryRepository.findOne({ filter: { _id: categoryId, paranoid: false } })
      if (!category) throw new NotFoundException("brand not Exist")
    }


    let finalPrice: number = product.finalPrice
    if (originalPrice || discountPercent || salePrice) {
      originalPrice ??= product.originalPrice
      discountPercent ??= product.discountPercent
      salePrice ??= product.salePrice

      if (salePrice < originalPrice) {
        throw new BadRequestException("sale  price cannot be lower than orginial price")
      }

      finalPrice = Number((salePrice - (salePrice * (discountPercent / 100))).toFixed(2))
    }

    let image: string | undefined;

    if (files?.image?.length) {
      image = await this.s3Service.uploadAsset({
        file: files.image[0],
        path: `Products/${productId}`
      });
    }
    let gallery: string[] = [];

    if (files?.gallery?.length) {
      gallery = await this.s3Service.uploadAssets({
        files: files.gallery,
        path: `Products/${productId}/gallery`
      });
    }
    const updateProduct = await this.productRepository.findOneAndUpdate({
      filter: { _id: productId },
      update: [{
        $set: {
          ...(name ? { name, slug: generateSlug(name) } : {}),
          ...(description ? { description } : {}),
          ...(brandId ? { brandId } : {}),
          ...(categoryId ? { categoryId } : {}),
          ...(stock ? { stock } : {}),

          originalPrice, salePrice, discountPercent,
          finalPrice, image,
          gallery: {
            $setUnion: [
              {
                $setDifference: ["$gallery", removeGallery]
              },
              gallery
            ]
          }

        }

      }],
      options: {
        new: true,
      },
    })

    if (!updateProduct) {
      await this.deleteAttachments(gallery, files?.image?.length ? image : undefined)
      throw new BadRequestException("Fail to update this product")
    }

    if (removeGallery.length || files?.image?.length) {
      await this.deleteAttachments(
        removeGallery,
        files?.image?.length ? product.image : undefined,
      );
    }

    return updateProduct.toJSON();
  }

 async remove({ productId }: UpdateProductParamsDto, user: HUserDocument): Promise<IProduct> {

    const product = await this.productRepository.findOneAndUpdate({
        filter: {
            _id: productId
        },
        update: {
            deletedAt: new Date(),
            updatedBy: user._id
        }
    })

    if (!product) {
        throw new NotFoundException("Product not Exist")
    }

    return product.toJSON()
}
}
