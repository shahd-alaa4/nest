import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto, UpdateCategoryParamsDto } from './dto/update-category.dto';
import { S3Service } from 'src/common/service';
import { BrandRepository, ProductRepository } from 'src/common/repository';
import { CategoryRepository } from './../../common/repository/category.repository';
import { HUserDocument } from 'src/model';
import { ICategory, IFile } from 'src/common/interfaces';
import { Types } from 'mongoose';
import { generateSlug } from 'src/common/utils';
import { toObjectId } from 'src/common/utils/objectId';

@Injectable()
export class CategoryService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly brandRepository: BrandRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly productRepository: ProductRepository,
  ) { }

  async create({ name, brandIds }: CreateCategoryDto, user: HUserDocument, file?: IFile): Promise<ICategory> {
    brandIds = brandIds?.map(ele => toObjectId(ele as unknown as string),) ?? []

    const checkDuplicated = await this.categoryRepository.findOne({ filter: { name, paranoid: false } })
    if (checkDuplicated) {
      throw new ConflictException("Category Already Exist")
    }

    if (brandIds?.length != (await this.brandRepository.find({ filter: { _id: { $in: brandIds } } })).length) {
      throw new NotFoundException("Missing some or all of mentioned brands")
    }

    let image: string | undefined;

    if (file) {
      image = await this.s3Service.uploadAsset({
        file,
        path: "Categories",
      });
    } const category = await this.categoryRepository.createOne({
      data: {
        name,
        image,
        brandIds,
        createdBy: user._id
      }
    })

    if (!category) {
      if (image) {
        await this.s3Service.deleteAsset({
          Key: image,
        });
      } throw new BadRequestException("Fail to create this Category instance")
    }

    return category.toJSON();
  }

  findAll() {
    return `This action returns all category`;
  }

  findOne(id: number) {
    return `This action returns a #${id} category`;
  }

  async update(
    { categoryId }: UpdateCategoryParamsDto,
    { name, brandIds = [], removeBrandIds = [] }: UpdateCategoryDto,
    user: HUserDocument,
    file?: IFile
  ): Promise<ICategory> {


    categoryId = toObjectId(categoryId as unknown as string);

    brandIds = brandIds.map(ele => toObjectId(ele as unknown as string));

    if (name) {
      const checkDuplicated = await this.categoryRepository.findOne({
        filter: { name, _id: { $ne: categoryId }, paranoid: false }
      });

      if (checkDuplicated) {
        throw new ConflictException("Category Already Exist");
      }
    }

    if (
      brandIds.length !=
      (await this.brandRepository.find({
        filter: { _id: { $in: brandIds } }
      })).length
    ) {
      throw new NotFoundException("Missing some or all of mentioned brands");
    }

    let image: string | undefined;

    if (file) {
      image = await this.s3Service.uploadAsset({
        file,
        path: "Categories",
      });
    }

    const category = await this.categoryRepository.findOneAndUpdate({
      filter: { _id: categoryId },
      update: [
        {
          $set: {
            updatedBy: user._id,
            ...(name && { name, slug: generateSlug(name) }),
            ...(image && { image }),
            brandIds: {
              $setUnion: [
                {
                  $setDifference: [
                    "$brandIds",
                    removeBrandIds.map(ele => new Types.ObjectId(ele))
                  ]
                },
                brandIds
              ]
            }
          }
        }
      ],
      options: { new: false }
    });

    if (!category) {
      if (image) {
        await this.s3Service.deleteAsset({ Key: image });
      }
      throw new BadRequestException("Fail to update");
    }

    if (image && category.image) {
      await this.s3Service.deleteAsset({
        Key: category.image,
      });
    }

    if (image) {
      category.image = image;
    }

    return category.toJSON();
  }



  async remove({ categoryId }: UpdateCategoryParamsDto, user: HUserDocument): Promise<ICategory> {
    const category = await this.categoryRepository.findOneAndUpdate({
      filter: {
        _id: new Types.ObjectId(categoryId)
      },
      update: {
        deletedAt: new Date(),
        updatedBy: user._id
      }
    });

    if (!category) {
      throw new NotFoundException("Category not found");
    }

    this.productRepository.updateMany({
      filter: {
        categoryId: category._id
      },
      update: {
        deletedAt: new Date(),
        updatedBy: user._id
      }
    });

    return category.toJSON();

  }
}
