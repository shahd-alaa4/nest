import { BadRequestException, CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { TokenService } from 'src/common/service';
import { TokenTypeEnum } from '../enums';
import { tokenTypeName } from './../decorator/token.decorator';

@Injectable()
export class AuthenticationGuard implements CanActivate {

  constructor(private readonly tokenService: TokenService,
    private readonly reflector: Reflector) { }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {

    try {
      const tokenType = this.reflector.getAllAndOverride<TokenTypeEnum>("tokenTypeName", [context.getHandler(), context.getClass()]) ?? TokenTypeEnum.ACCESS
      let req!: Request;
      let authorization!: string;

      switch (context.getType()) {
        case "http":
          req = context.switchToHttp().getRequest()
          authorization = req.headers['authorization'] as string
          break;

        case "ws":
          req = context.switchToWs().getClient()
          authorization = req.headers['authorization'] as string
          break;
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
      throw new BadRequestException(error.message || "Fail in  authentication")
    }
  }
}
