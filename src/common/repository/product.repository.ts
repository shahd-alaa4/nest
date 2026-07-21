import { InjectModel } from "@nestjs/mongoose";
import { IProduct } from "../interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { Product } from "src/model";
import { Model } from "mongoose";

@Injectable()
export class ProductRepository extends DatabaseRespository<IProduct> {
    constructor(@InjectModel(Product.name) protected readonly model: Model<IProduct>) {
        super(model)
    }
}