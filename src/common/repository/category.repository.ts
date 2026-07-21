import { InjectModel } from "@nestjs/mongoose";
import { ICategory } from "../interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { Category } from "src/model";
import { Model } from "mongoose";

@Injectable()
export class CategoryRepository extends DatabaseRespository<ICategory> {
    constructor(@InjectModel(Category.name) protected readonly model: Model<ICategory>) {
        super(model)
    }
}