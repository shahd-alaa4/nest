import { BadRequestException, CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { TokenService } from 'src/common/service';
import { TokenTypeEnum } from '../enums';
import { CxtType, IAuthReq, IAuthSocket } from '../interfaces';
import { GqlExecutionContext } from '@nestjs/graphql';
import { getAuthSocket } from '../utils';


@Injectable()
export class AuthenticationGuard implements CanActivate {

  constructor(private readonly tokenService: TokenService,
    private readonly reflector: Reflector) { }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {

    try {
      const tokenType = this.reflector.getAllAndOverride<TokenTypeEnum>("tokenTypeName", [context.getHandler(), context.getClass()]) ?? TokenTypeEnum.ACCESS
      let req!: IAuthReq | IAuthSocket;
      let authorization!: string;

      switch (context.getType<CxtType>()) {

        case "http":
          req = context.switchToHttp().getRequest() as IAuthReq
          authorization = req.headers['authorization'] as string
          break;

        case "graphql":
          req = GqlExecutionContext.create(context).getContext().req as IAuthReq
          authorization = req.headers['authorization'] as string
          break;

        case "ws":
          req = context.switchToWs().getClient() as IAuthSocket
          authorization = "Bearer" + getAuthSocket(req)
          break;
      }
      if (!authorization) {
        return false
      }

      const [key, credential] = authorization.split(" ") || [];
      if (!key || !credential) {
        throw new UnauthorizedException('Missing authorization')

      }
      switch (key) {
        case 'Basic':
          const [username, password] = Buffer.from(credential, 'base64').toString().split(":")
          break;
        default:

          (req as any).credentials = await this.tokenService.decodeToken({
            token: credential,
            tokenType,
          });

          break;
      }
      return true;
    } catch (error: any) {
      return false
    }
  }
}
