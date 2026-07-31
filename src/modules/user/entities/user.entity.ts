import { Field, ID, ObjectType, registerEnumType } from "@nestjs/graphql";
import { Types } from "mongoose";
import { GenderEnum, LanguageEnum, ProviderEnum, RoleEnum } from "src/common/enums";
import { IUser } from "src/common/interfaces";

registerEnumType(GenderEnum, { name: "GenderEnum" })
registerEnumType(ProviderEnum, { name: "ProviderEnum" })
registerEnumType(RoleEnum, { name: "RoleEnum" })
registerEnumType(LanguageEnum, { name: "LanguageEnum" })

@ObjectType()
export class OneUserResponse implements Partial<IUser> {
    @Field(() => ID)
    _id!: Types.ObjectId
    @Field(() => String, { nullable: false })
    creadedAt!: Date;
    @Field(() => String, { nullable: true })
    DOB?: Date | undefined;
    @Field(() => String, { nullable: true })
    updateAt?: Date | undefined;
    @Field(() => String, { nullable: true })
    changeCredentialsTime?: Date | undefined;
    @Field(() => String, { nullable: true })
    deletedAt?: Date | undefined;
    @Field(() => String, { nullable: true })
    confirmEmail?: Date | undefined;
    @Field(() => String, { nullable: true })
    restoredAt?: Date | undefined;

    @Field(() => String, { nullable: true })
    phone?: string | undefined;
    @Field(() => String, { nullable: false })
    email!: string;
    @Field(() => String, { nullable: false })
    firstname!: string;
    @Field(() => String, { nullable: false })
    lastname!: string;
    @Field(() => String, { nullable: false })
    username!: string;
    @Field(() => String, { nullable: true })
    password?: string | undefined;

    @Field(() => GenderEnum)
    gender!: GenderEnum;
    @Field(() => ProviderEnum)
    provider!: ProviderEnum;
    @Field(() => RoleEnum)
    role!: RoleEnum;
    @Field(() => LanguageEnum)
    lang!: LanguageEnum;


    @Field(() => [String], { nullable: true })
    profileCoverPicture?: string[] | undefined;
    @Field(() => String, { nullable: true })
    profilePicture?: string | undefined;
}
