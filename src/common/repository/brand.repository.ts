import { InjectModel } from "@nestjs/mongoose";
import { IBrand } from "../interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { Brand } from "src/model";
import { Model } from "mongoose";

@Injectable()
export class BrandRepository extends DatabaseRespository<IBrand> {
    constructor(@InjectModel(Brand.name) protected readonly model: Model<IBrand>) {
        super(model)
    }
}