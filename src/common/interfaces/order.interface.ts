import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { IProduct } from "./product.interface";
import { CurrencyTypeEnum, OrderStatusEnum, PaymentTypeEnum } from "../enums";
import { IBrand } from "./brand.interface";
import { ICoupon } from "./coupon.interface";

export interface IOrderProduct {
  productId: Types.ObjectId | IProduct;
  quantity: number;
  unitAmount: number;
  total: number;
}

export interface IOrder {
  couponId?: Types.ObjectId | ICoupon

  intentId?: string;
  orderId: string;

  address: string;
  phone: string;
  note?: string;

  total: number;
  discountPercent: number;
  subtotal: number;

  status: OrderStatusEnum;
  paymentType: PaymentTypeEnum;
  currency: CurrencyTypeEnum;

  cancel?: { userId: Types.ObjectId | IUser, time: Date, note: string };

  paidAt?: Date;
  refundedAt?: Date;

  products: IOrderProduct[];



  createdBy?: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;
  brandIds?: Types.ObjectId[] | IBrand[] | undefined;
  deletedAt?: Date;
  restoredAt?: Date;


}