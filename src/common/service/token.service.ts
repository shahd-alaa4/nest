import jwt, { JwtPayload, SignOptions } from "jsonwebtoken"
import { RoleEnum, TokenTypeEnum } from "../enums"
import { HydratedDocument, Types } from "mongoose"
import { IUser } from "../interfaces"
import { randomUUID } from "crypto"
import { JwtService } from "@nestjs/jwt"
import { ConfigService } from "@nestjs/config"
import { CacheService } from "./cache.service"
import { UserRepository } from "../repository"
import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common"

@Injectable()
export class TokenService {
    private ACCESS_TOKEN_EXPIRES_IN: number;
    private REFRESH_TOKEN_EXPIRES_IN: number;
    private SYSTEM_REFRESH_TOKEN_SIGNATURE: string;
    private SYSTEM_ACCESS_TOKEN_SIGNATURE: string;
    private USER_ACCESS_TOKEN_SIGNATURE: string;
    private USER_REFRESH_TOKEN_SIGNATURE: string;
    constructor(
        private readonly userRepository: UserRepository,
        private readonly redis: CacheService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService
    ) {
        this.ACCESS_TOKEN_EXPIRES_IN = Number(this.configService.get("ACCESS_TOKEN_EXPIRES_IN"))
        this.REFRESH_TOKEN_EXPIRES_IN = Number(this.configService.get("REFRESH_TOKEN_EXPIRES_IN"))
        this.SYSTEM_REFRESH_TOKEN_SIGNATURE = this.configService.get("SYSTEM_REFRESH_TOKEN_SIGNATURE") as string
        this.SYSTEM_ACCESS_TOKEN_SIGNATURE = this.configService.get("SYSTEM_ACCESS_TOKEN_SIGNATURE") as string
        this.USER_ACCESS_TOKEN_SIGNATURE = this.configService.get("USER_ACCESS_TOKEN_SIGNATURE") as string
        this.USER_REFRESH_TOKEN_SIGNATURE = this.configService.get("USER_REFRESH_TOKEN_SIGNATURE") as string

    }

    async sign({
        payload,
        secret = this.USER_ACCESS_TOKEN_SIGNATURE,
        options
    }: {
        payload: object,
        secret?: string,
        options?: SignOptions
    }): Promise<string> {
        return this.jwtService.signAsync(payload, { secret, ...options })
    }

    async verify({
        token,
        secret = this.USER_ACCESS_TOKEN_SIGNATURE,

    }: {
        token: string,
        secret?: string,
    }): Promise<JwtPayload> {
        return this.jwtService.verifyAsync(token, { secret }) as JwtPayload
    }


    detectSignatureLevel = async (role: RoleEnum): Promise<{
        accessSignature: string;
        refreshSignature: string;
    }> => {

        let signature: {
            accessSignature: string;
            refreshSignature: string;
        }
        switch (role) {
            case RoleEnum.ADMIN:
                signature = {
                    accessSignature: this.SYSTEM_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: this.SYSTEM_REFRESH_TOKEN_SIGNATURE
                }
                break;

            default:
                signature = {
                    accessSignature: this.USER_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: this.USER_REFRESH_TOKEN_SIGNATURE
                }
                break;
        }
        return signature
    }




    getSignature = async (tokenType = TokenTypeEnum.ACCESS, SignatureLevel: RoleEnum): Promise<string> => {

        const signatures = await this.detectSignatureLevel(SignatureLevel)
        let signature: string;

        switch (tokenType) {
            case TokenTypeEnum.REFRESH:
                signature = signatures.refreshSignature
                break;

            default:
                signature = signatures.accessSignature
                break;
        }
        return signature
    }



    createLoginCredentials = async (
        user: HydratedDocument<IUser>,
        issuer: string
    ): Promise<{ access_token: string; refresh_token: string }> => {

        const { accessSignature, refreshSignature } =
            await this.detectSignatureLevel(user.role)

        const jwtid = randomUUID()

        const access_token = await this.sign({
            payload: { sub: user._id },
            secret: accessSignature,
            options: {
                issuer,
                audience: [TokenTypeEnum.ACCESS as unknown as string, user.role as unknown as string],
                expiresIn: this.ACCESS_TOKEN_EXPIRES_IN,
                jwtid
            }
        })

        const refresh_token = await this.sign({
            payload: { sub: user._id },
            secret: refreshSignature,
            options: {
                issuer,
                audience: [TokenTypeEnum.REFRESH as unknown as string, user.role as unknown as string],
                expiresIn: this.REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            }
        })

        return { access_token, refresh_token }
    }





    decodeToken = async ({ token, tokenType = TokenTypeEnum.ACCESS }:
        { token: string, tokenType?: TokenTypeEnum }): Promise<{
            user: HydratedDocument<IUser>,
            decoded: JwtPayload
        }> => {
        const decoded = jwt.decode(token) as JwtPayload

        if (!decoded?.aud?.length) {
            throw new BadRequestException("fail to decode this token")
        }

        const [tokenApproach, signatureLevel] = decoded.aud;
        if (tokenApproach == undefined || signatureLevel == undefined) {
            throw new BadRequestException("Missing token audience")
        }

        if (tokenType !== tokenApproach as unknown as TokenTypeEnum) {
            throw new BadRequestException("Invalid token type")
        }

        if (decoded.jti && await this.redis.get(this.redis.revokeTokenKey({
            userId: decoded.sub as string,
            jti: decoded.jti
        }))) {
            throw new UnauthorizedException("Invalid login session")
        }




        const secret = await this.getSignature(tokenApproach as unknown as TokenTypeEnum, signatureLevel as unknown as RoleEnum)

        const verifedData = await this.verify({
            token,
            secret
        })

        if (!verifedData?.sub) {
            throw new BadRequestException("Invalid token payload")
        }


        const user = await this.userRepository.findOne({
            filter: {
                _id: verifedData.sub
            }
        })

        if (!user) {
            throw new NotFoundException("Not Register account")

        }

        if (user.changeCredentialsTime && user.changeCredentialsTime?.getTime() >= (decoded.iat as number || 0) * 1000) {
            throw new UnauthorizedException("Not Register account")


        }


        return { user, decoded }

    }


    createRevokeToken = async ({ userId, jti, ttl }: { userId: Types.ObjectId | string, jti: string, ttl: number }) => {

        await this.redis.set({
            key: this.redis.revokeTokenKey({ userId, jti }),
            value: jti,
            ttl
        })

        return;
    }

}