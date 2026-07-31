import { InjectModel } from "@nestjs/mongoose";
import { ICart } from "../interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { Cart } from "src/model";
import { Model } from "mongoose";

@Injectable()
export class CartRepository extends DatabaseRespository<ICart> {
    constructor(@InjectModel(Cart.name) protected readonly model: Model<ICart>) {
        super(model)
    }
}