import { Body, Controller, HttpCode, HttpStatus, Patch, Post, Req, Res, UsePipes, ValidationPipe } from "@nestjs/common";
import { AuthenticationService } from "./authentication.service";
import { ConfirmEmailDto, LoginDto, ReSendConfirmEmailDto, SignupDto, SignupWithGmailDto } from "./dto/authentication.dto";
import type { Request, Response } from "express";
import { IUser } from "src/common/interfaces";
import { LoginResponse } from "./entites/authentication.entity";


@UsePipes(new ValidationPipe({
    stopAtFirstError: true,
    whitelist: true,
    forbidNonWhitelisted: true
}))
@Controller("auth")
export class AuthenticationController {
    constructor(private readonly authenticationService: AuthenticationService) { }

    @Post("signup")
    async signup(@Body() body: SignupDto): Promise<IUser> {
        return await this.authenticationService.signup(body)
    }

    @Patch("confirm-email")
    async confirmEmail(@Body() body: ConfirmEmailDto): Promise<void> {
        await this.authenticationService.confirmEmail(body)
        return;
    }

    @Patch("resend-confirm-email")
    async reSendConfirmEmail(@Body() body: ReSendConfirmEmailDto): Promise<void> {
        await this.authenticationService.reSendConfirmEmail(body)
        return;
    }


    @HttpCode(HttpStatus.OK)
    @Post("login")
    async login(
        @Req() req: Request,
        @Body() body: LoginDto
    ): Promise<LoginResponse> {
        return await this.authenticationService.login(body, `${req.protocol}://${req.host}`)

    }


    @Post("signup/gmail")
    async signupWithGmail(
        @Req() req: Request,
        @Res({ passthrough: true }) res: Response,
        @Body() body: { idToken: string }
    ): Promise<LoginResponse> {
        const { status, credentials } = await this.authenticationService.signupWithGmail(body.idToken, `${req.protocol}://${req.host}`)
        res.status(status)
        return credentials
    }
}