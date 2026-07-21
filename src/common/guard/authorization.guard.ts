import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { roleName } from "../decorator/role.decorator";
import { RoleEnum } from '../enums';
import { HUserDocument } from 'src/model';
import { IAuthReq } from '../interfaces';

@Injectable()
export class AuthorizationGuard implements CanActivate {

  constructor(private readonly reflector: Reflector) { }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {

    const roles = this.reflector.getAllAndOverride<RoleEnum[]>(
      roleName,
      [context.getHandler(), context.getClass()],
    ); let user!: HUserDocument;

    switch (context.getType()) {
      case "http":
        user = (context.switchToHttp().getRequest() as IAuthReq).credentials.user
        break;

    }


    return roles.includes(user.role);
  }
}
