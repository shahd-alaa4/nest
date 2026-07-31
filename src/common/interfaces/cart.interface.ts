import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { IProduct } from "./product.interface";

export interface ICartProduct {
  productId: Types.ObjectId | IProduct;
  quantity: number
}
export interface ICart {

  creadedAt?: Date;
  updatedAt?: Date;
  products: ICartProduct[];
  createdBy: Types.ObjectId | IUser;

}