import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto, UpdateBrandParamsDto } from './dto/update-brand.dto';
import { S3Service } from './../../common/service/s3.service';
import { BrandRepository } from './../../common/repository/brand.repository';
import { HUserDocument } from 'src/model';
import { IBrand, IFile } from 'src/common/interfaces';
import { generateSlug } from "src/common/utils";
import { Types } from 'mongoose';
import { ProductRepository } from 'src/common/repository';

@Injectable()
export class BrandService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly brandRepository: BrandRepository,
    private readonly productRepository: ProductRepository,

  ) { }
  async create(
    { name }: CreateBrandDto,
    user: HUserDocument,
    file?: IFile,
  ): Promise<IBrand> {

    const checkDuplicated = await this.brandRepository.findOne({
      filter: { name, paranoid: false },
    });

    if (checkDuplicated) {
      throw new ConflictException("Brand Already Exist");
    }

    let image: string | undefined;

    if (file) {
      image = await this.s3Service.uploadAsset({
        file,
        path: "Brands",
      });
    }

    const brand = await this.brandRepository.createOne({
      data: {
        name,
        image,
        creadedBy: user._id,
      },
    });

    if (!brand) {
      if (image) {
        await this.s3Service.deleteAsset({
          Key: image,
        });
      }

      throw new BadRequestException("Fail to create this brand instance");
    }

    return brand.toJSON();
  }

  findAll() {
    return `This action returns all brand`;
  }

  findOne(id: number) {
    return `This action returns a #${id} brand`;
  }

  async update({ brandId }: UpdateBrandParamsDto, { name }: UpdateBrandDto, user: HUserDocument, file: IFile): Promise<IBrand> {

    brandId = new Types.ObjectId(brandId);

    const brand = await this.brandRepository.findOne({ filter: { _id: brandId } })
    if (!brand) throw new NotFoundException("Fail to find matching brand")

    if (name) {
      if (await this.brandRepository.findOne({ filter: { name, _id: { $ne: brandId }, paranoid: false } })) {
        throw new ConflictException("Brand with same already exist")
      }

      brand.name = name;
      brand.slug = generateSlug(brand.name)
    }

    let oldImage!: string;
    if (file) {
      brand.image = await this.s3Service.uploadAsset({ file, path: "Brands" })
    }

    brand.updatedBy = user._id;
    await brand.save()

    if (oldImage) {
      await this.s3Service.deleteAsset({ Key: oldImage })
    }
    return brand.toJSON()
  }

async remove({ brandId }: UpdateBrandParamsDto, user: HUserDocument): Promise<IBrand> {

    const brand = await this.brandRepository.findOneAndUpdate({
        filter:{
            _id:brandId
        },
        update:{
            deletedAt:new Date(),
            updatedBy:user._id
        }
    })

    if(!brand){
        throw new NotFoundException("Brand not Exist")
    }

    await this.productRepository.updateMany({
        filter:{
            brandId
        },
        update:{
            deletedAt:new Date()
        }
    })

    return brand.toJSON()
}
}
