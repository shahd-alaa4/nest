import { applyDecorators, UseGuards } from "@nestjs/common";
import { RoleEnum, TokenTypeEnum } from "../enums";
import { Token } from "./token.decorator";
import { Role } from "./role.decorator";
import { AuthenticationGuard, AuthorizationGuard } from "../guard";


export const Auth = (
  roles: RoleEnum[],
  type: TokenTypeEnum = TokenTypeEnum.ACCESS
) => {
  return applyDecorators(
    Token(type),
    Role(roles),
    UseGuards(AuthenticationGuard, AuthorizationGuard)
  );
};