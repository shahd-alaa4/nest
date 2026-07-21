import type { NextFunction, Request, Response } from "express";
import { TokenTypeEnum } from "../enums";
import { Injectable, NestMiddleware } from "@nestjs/common";
import { TokenService } from 'src/common/service';


export const preAthMiddleware = (req: Request & { tokenType: TokenTypeEnum }, res: Response, next: NextFunction) => {
    if (!req.headers['authorization']) {
        return res.status(401).json({ message: "missing authorization" })
    }
    next()
}

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
    constructor(private readonly tokenService: TokenService) { }
    async use(req: Request & { tokenType: TokenTypeEnum }, res: Response, next: NextFunction) {
        const [key, token] = req.headers['authorization']?.split(" ") as string[]
        const { user, decoded } = await this.tokenService.decodeToken({ token, tokenType: req.tokenType })

        next()
    }
}