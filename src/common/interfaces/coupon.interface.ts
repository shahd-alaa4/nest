import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { CouponEnum } from "../enums";

export interface ICoupon {

  type: CouponEnum;
  discount: number;

  usedBy: { userId: Types.ObjectId, orderId: Types.ObjectId, time: Date }[];
  startDate: Date;
  endDate: Date;
  duration: number;
  name: string;
  slug: string;
  image?: string;
  deletedAt?: Date;
  restoredAt?: Date;

  creadedAt?: Date;
  updatedAt?: Date;


  createdBy?: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;

}