import { Transform } from "class-transformer";
import { ArgsType, Field, Int } from "@nestjs/graphql";
import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class paginateDto {
    @Transform(({ value }) => Number(value))
    @IsInt()
    @Min(1)
    @IsOptional()
    page?: number;

    @Transform(({ value }) => Number(value))
    @IsInt()
    @Min(1)
    @IsOptional()
    size?: number;

    @IsString()
    @IsOptional()
    search?: string;
}


@ArgsType()
export class paginateGQLDto {
    @Field(() => Int, { nullable: true })
    @IsInt()
    @Min(1)
    @IsOptional()
    page?: number;

    @Field(() => Int, { nullable: true })
    @IsInt()
    @Min(1)
    @IsOptional()
    size?: number;

    @Field(() => Int, { nullable: true })
    @IsString()
    @IsOptional()
    search?: string;
}