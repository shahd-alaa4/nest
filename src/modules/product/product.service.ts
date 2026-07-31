import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto, UpdateProductParamsDto } from './dto/update-product.dto';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';
import { HUserDocument } from 'src/model';
import { IFile, IPaginate, IProduct } from 'src/common/interfaces';
import { randomUUID } from 'crypto';
import { generateSlug } from 'src/common/utils';
import { paginateDto } from 'src/common/dto';
import { toObjectId } from 'src/common/utils/objectId';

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

    brandId = toObjectId(brandId as unknown as string)
    categoryId = toObjectId(categoryId as unknown as string);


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
        createdBy: user._id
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

  async findAll({ page, size, search }: paginateDto): Promise<IPaginate<IProduct>> {

    const result = await this.productRepository.paginate({
      page,
      size,
      filter: {

        ...(search ? {
          $or: [
            { name: { $regex: search, options: "i" } },
            { slug: { $regex: search, options: "i" } },
            { description: { $regex: search, options: "i" } },
          ]
        } : {})
      },
      options: {
        populate: [{ path: "createdBy" }]
      }
    })

    return result;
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
