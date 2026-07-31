import { InjectModel } from "@nestjs/mongoose";
import { IOrder } from "../interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { Injectable } from "@nestjs/common";
import { Order } from "src/model";
import { Model } from "mongoose";

@Injectable()
export class OrderRepository extends DatabaseRespository<IOrder> {
    constructor(@InjectModel(Order.name) protected readonly model: Model<IOrder>) {
        super(model)
    }
}