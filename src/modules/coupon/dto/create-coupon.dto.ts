import { Transform } from "class-transformer";
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsString, MaxLength, Min, MinLength } from "class-validator";
import { IsDateGte, IsDateGteNow, IsValidDiscount } from "src/common/decorator";
import { CouponEnum } from "src/common/enums";
import { ICoupon } from "src/common/interfaces";


export class CreateCouponDto implements Partial<ICoupon> {
    @MaxLength(5000)
    @MinLength(2)
    @IsString()
    @IsNotEmpty()
    name?: string;
    @IsDateString()
    @IsDateGteNow()
    startDate!: Date;
    @IsDateString()
    @IsDateGte(['startDate'])
    endDate!: Date;
    @Transform(({ value }) => { return Number(value) })
    @Min(1)
    @IsInt()
    duration!: number;
    @Transform(({ value }) => { return Number(value) })
    @IsEnum(CouponEnum)
    type!: CouponEnum;
    @Transform(({ value }) => { return Number(value) })
    @Min(1)
    @IsNumber()
    @IsValidDiscount()
    discount!: number;

}
