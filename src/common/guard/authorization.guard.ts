import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { roleName } from "../decorator/role.decorator";
import { RoleEnum } from '../enums';
import { HUserDocument } from 'src/model';
import { CxtType, IAuthReq, IAuthSocket } from '../interfaces';
import { GqlExecutionContext } from '@nestjs/graphql';

@Injectable()
export class AuthorizationGuard implements CanActivate {

  constructor(private readonly reflector: Reflector) { }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {

    const roles = this.reflector.getAllAndOverride<RoleEnum[]>(
      roleName,
      [context.getHandler(), context.getClass()],
    );
    let user!: HUserDocument;

    switch (context.getType<CxtType>()) {
      case "http":
        user = (context.switchToHttp().getRequest() as IAuthReq).credentials.user
        break;
      case "graphql":
        user = (GqlExecutionContext.create(context).getContext().req as IAuthReq).credentials.user
        break;
      case "ws":
        user = (context.switchToWs().getClient() as IAuthSocket).credentials.user
        break;

    }


    return roles.includes(user.role);
  }
}
