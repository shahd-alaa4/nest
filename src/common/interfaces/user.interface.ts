import { Types } from "mongoose";
import { GenderEnum, LanguageEnum, ProviderEnum, RoleEnum } from "../enums";

export interface IUser {
    lang: LanguageEnum;
    firstname: string;
    lastname: string;
    username?: string;
    email: string;
    phone?: string;
    password: string;
    profilePicture?: string;
    profileCoverPicture?: string[];

    gender: GenderEnum;
    role: RoleEnum;
    provider: ProviderEnum;

    changeCredentialsTime?: Date;
    DOB?: Date;
    confirmEmail?: Date;

    creadedAt?: Date;
    updateAt?: Date;
    deletedAt?: Date;
    restoredAt?: Date;


}