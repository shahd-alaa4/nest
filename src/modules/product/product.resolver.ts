import { Args, Query, Resolver } from '@nestjs/graphql';
import { ProductService } from './product.service';
import { Auth, User } from 'src/common/decorator';
import { RoleEnum } from 'src/common/enums';
import { paginateProductResponse, SayHiResponse } from './entities/product.entity';
import { SayHiInputsDto } from './dto/create-product.dto';
import type { HUserDocument } from 'src/model';
import { paginateGQLDto } from 'src/common/dto';
import { IPaginate, IProduct } from 'src/common/interfaces';
import { UseInterceptors } from '@nestjs/common';
import { CustomCacheInterceptor } from 'src/common/interceptor/cache.interceptor';

@Resolver()
export class ProductResolver {
    constructor(private readonly productService: ProductService) { }

    @UseInterceptors(CustomCacheInterceptor)
    @Query(() => paginateProductResponse)
    async allProducts(
        @Args() args: paginateGQLDto
    ): Promise<IPaginate<IProduct>> {
        const result = await this.productService.findAll(args)
        return result
    }




    @Auth([RoleEnum.ADMIN])
    @Query(() => [SayHiResponse], { description: "FIRST API", nullable: false })

    sayHi(
        @Args({ type: () => SayHiInputsDto, nullable: true }) data: SayHiInputsDto,
        @User() user: HUserDocument
    ): { message: string, age?: number }[] {
        return [{ message: data?.name ?? "Hi", age: data?.age }]
    }

}