import { InjectModel } from "@nestjs/mongoose";
import { IUser } from "../../common/interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { User } from "src/model";
import { Model } from "mongoose";

@Injectable()
export class UserRepository extends DatabaseRespository<IUser> {
    constructor(@InjectModel(User.name) protected readonly model: Model<IUser>) {
        super(model)
    }
}