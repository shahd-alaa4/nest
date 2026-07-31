import { InjectModel } from "@nestjs/mongoose";
import { ICoupon } from "../interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { Model } from "mongoose";
import { Coupon } from "src/model/coupon.model";

@Injectable()
export class CouponRepository extends DatabaseRespository<ICoupon> {
    constructor(@InjectModel(Coupon.name) protected readonly model: Model<ICoupon>) {
        super(model)
    }
}