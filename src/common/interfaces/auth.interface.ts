import { Request } from "express";
import { JwtPayload } from "jsonwebtoken";
import { HUserDocument } from "src/model";


export interface IAuthReq extends Request {
    credentials: { user: HUserDocument, decoded: JwtPayload }
}