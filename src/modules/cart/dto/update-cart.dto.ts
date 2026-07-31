import { PartialType } from '@nestjs/mapped-types';
import { CreateCartDto } from './create-cart.dto';
import { ArrayUnique, IsArray, IsMongoId } from 'class-validator';
import { Types } from 'mongoose';

export class UpdateCartDto extends PartialType(CreateCartDto) { }
export class RemoveItemsFromCart {
    @IsMongoId({ each: true })
    @IsArray()
    @ArrayUnique()
    productIds!: Types.ObjectId[]
}
