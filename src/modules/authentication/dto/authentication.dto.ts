import { IsEmail, IsNotEmpty, IsOptional, IsString, IsStrongPassword, Matches, matches, MaxLength, MinLength, ValidateIf } from "class-validator";

export class ReSendConfirmEmailDto {
    @IsEmail({}, { message: "email is required" })
    email!: string;

}

export class ConfirmEmailDto extends ReSendConfirmEmailDto {
    @Matches(/^\d{6}$/)
    otp!: string;

}

export class LoginDto extends ReSendConfirmEmailDto {

    @IsStrongPassword({ minLength: 3, minUppercase: 1, minLowercase: 1, minSymbols: 1 })
    password!: string;
    @IsOptional()

    @IsString()
    FCM?: string;

}

export class SignupDto extends LoginDto {
    @MaxLength(55)
    @MinLength(2, { message: "min is 2 char" })

    @IsNotEmpty()
    username!: string;

    @IsOptional()
    @IsString()
    phone?: string;

    @ValidateIf((data: any) => {
        return Boolean(data.password)
    })
    confirmPassword!: string;
}

export class SignupWithGmailDto {
    @IsString()
    @IsNotEmpty()
    idToken!: string
}