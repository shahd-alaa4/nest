import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfirmEmailDto, LoginDto, ReSendConfirmEmailDto, SignupDto } from "./dto/authentication.dto";;
import { IUser } from "src/common/interfaces";
import { UserRepository } from './../../common/repository/user.repository';
import { CacheService } from "src/common/service/cache.service";
import { EmailService } from './../../common/service/email.service';
import { EmailEnum, ProviderEnum } from "src/common/enums";
import { SecurityService } from './../../common/service/security/security.service';
import { createNumberOtp } from "src/common/utils";
import { emailEmitter } from "src/common/event";
import { TokenService } from './../../common/service/token.service';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { JwtService } from "@nestjs/jwt";
import { LoginResponse } from "./entites/authentication.entity";


@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly redis: CacheService,
    private readonly emailService: EmailService,
    private readonly securityService: SecurityService,
    private readonly tokenService: TokenService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,

  ) { }



  async signup({ email, username, password, phone }: SignupDto): Promise<IUser> {
    const checkUserExist = await this.userRepository.findOne({
      filter: { email },
      projection: "email",
      options: { lean: false }
    })
    if (checkUserExist) {
      checkUserExist._id
      throw new ConflictException("Email exist")
    }

    const result = await this.userRepository.createOne({
      data: {
        email,
        username,
        password,
        phone: phone as string,
        provider: ProviderEnum.SYSTEM

      }
    })
    if (!result) {
      throw new BadRequestException("Fail")
    }


    this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Verify account"
    })


    return result.toJSON()
  }

  async sendEmailOtp({ title, subject, email }: { title: string, subject: EmailEnum, email: string }): Promise<void> {
    const blockOtpTTl = await this.redis.ttl(this.redis.otpBlokKey({ email, subject }))
    if (blockOtpTTl > 0) {
      throw new BadRequestException(`Sorry we cannot request new otp while current otp is blocked ${blockOtpTTl}`)
    }

    const currentOtpTTL = await this.redis.ttl(this.redis.otpKey({ email, subject }))
    if (currentOtpTTL > 0) {
      throw new BadRequestException(`Sorry we cannot request new otp while current otp is  ${currentOtpTTL}`)
    }


    if (await this.redis.get(this.redis.maxAttemptOtpKey({ email, subject })) >= 3) {
      await this.redis.set({
        key: this.redis.otpBlokKey({ email, subject }),
        value: 1,
        ttl: 300
      })
      throw new BadRequestException(`Sorry we cannot request new otp while current otp is blocked${300}seconds`);
    }

    const code = await createNumberOtp()
    await this.redis.set({
      key: this.redis.otpKey({ email, subject }),
      value: await this.securityService.generateHash({ plaintext: `${code}` }),
      ttl: 120
    })

    emailEmitter.emit("sendEmail", async () => {
      await this.emailService.sendEmail({
        to: email,
        subject,
        html: this.emailService.emailTemplate({ code, title })
      })

      await this.redis.increment(this.redis.maxAttemptOtpKey({ email, subject }))

    })

    return;

  }

  async confirmEmail({ email, otp }: ConfirmEmailDto): Promise<void> {


    const account = await this.userRepository.findOne({

      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM
      }
    });
    if (!account) {
      throw new NotFoundException("Fail to find matching account");
    }

    const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL }))
    if (!hashOtp) {
      throw new NotFoundException("Expired otp");
    }
    if (!await this.securityService.compareHash({ plaintext: otp, cipherText: hashOtp })) {
      throw new ConflictException("Invalid otp");
    }

    account.confirmEmail = new Date()
    await account.save()

    await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email })))
    console.log("email:", email);
    return;
  };

  async reSendConfirmEmail({ email }: ReSendConfirmEmailDto) {

    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM
      }
    });

    if (!account) {
      throw new NotFoundException("Fail to find matching account");
    }


    const remainingTime = await this.redis.ttl(
      this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL })
    )

    if (remainingTime > 0) {
      throw new ConflictException(`Sorry we cannot provide new otp until one is expired you can try again later after ${remainingTime}`);
    }
    await this.sendEmailOtp({ title: "verify_Email", subject: EmailEnum.CONFIRM_EMAIL, email })

    return;
  };

  async login({ email, password, FCM }: LoginDto, issuer: string): Promise<LoginResponse> {
    console.log("Email:", email)
    const user = await this.userRepository.findOne({
      filter: {
        email, provider: ProviderEnum.SYSTEM,
        // confirmEmail: { $exists: true } 
      },

    })

    if (!user) {
      throw new BadRequestException("Invalid login credentials ")
    }


    if (! await this.securityService.compareHash({ plaintext: password, cipherText: user.password })) {
      throw new NotFoundException("Invalid login credentials");
    }


    return await this.tokenService.createLoginCredentials(user, issuer)
  }

  async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();

    const ticket = await client.verifyIdToken({
      idToken,
      audience: this.configService.get("CLIENT_IDS"),
    });
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      throw new BadRequestException("fail to verify by google")
    }
    return payload

  }

  async loginWithGmail(idToken: string, issuer: string): Promise<LoginResponse> {

    const payload = await this.verifyGoogleAccount(idToken)

    const user = await this.userRepository.findOne({
      filter: {
        email: payload.email as string,
        provider: ProviderEnum.GOOGLE
      }
    })

    if (!user) {
      throw new NotFoundException("Not registered account")
    }


    return await this.tokenService.createLoginCredentials(user, issuer);

  }

  async signupWithGmail(idToken: string, issuer: string): Promise<{ status: number, credentials: LoginResponse }> {

    const payload = await this.verifyGoogleAccount(idToken)
    const checkExist = await this.userRepository.findOne({

      filter: { email: payload.email as string }
    })

    if (checkExist) {
      if (checkExist.provider != ProviderEnum.GOOGLE) {
        throw new ConflictException("Invalid Login provider")
      }
      return { status: 200, credentials: await this.loginWithGmail(idToken, issuer) }

    }

    const user = await this.userRepository.createOne({

      data: {
        firstname: payload.given_name as string,
        lastname: payload.family_name as string,
        email: payload.email as string,
        profilePicture: payload.picture as string,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      }
    })
    return { status: 201, credentials: await this.tokenService.createLoginCredentials(user, issuer) }

  }

}