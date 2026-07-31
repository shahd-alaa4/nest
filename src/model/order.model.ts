import { MongooseModule, Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CurrencyTypeEnum, OrderStatusEnum, PaymentTypeEnum } from 'src/common/enums';
import { IBrand, ICoupon, IOrder, IOrderProduct, IProduct, IUser } from 'src/common/interfaces';


export type HOrderDocument = HydratedDocument<IOrder>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class Order implements IOrder {
    @Prop({
        type: raw({
            userId: { type: Types.ObjectId, ref: "User", required: true },
            time: { type: Date, required: true },
            note: { type: String, required: true },
        }),
        required: false
    })
    cancel?: { userId: Types.ObjectId | IUser; time: Date; note: string; } | undefined;
    @Prop({ type: String, enum: CurrencyTypeEnum, default: CurrencyTypeEnum.EGP })
    currency!: CurrencyTypeEnum;
    @Prop({ type: Number, enum: PaymentTypeEnum, default: PaymentTypeEnum.CASH })
    paymentType!: PaymentTypeEnum;
    @Prop({ type: Number, enum: OrderStatusEnum, default: OrderStatusEnum.PENDING })
    status!: OrderStatusEnum;

    @Prop([
        raw({
            productId: { type: Types.ObjectId, ref: "Product", required: true },
            quantity: { type: Number, min: 1, required: true },
            unitAmount: { type: Number, min: 0, required: true },
            total: { type: Number, min: 0, required: true },
        }),
    ])
    products!: IOrderProduct[];

    @Prop({ type: String })
    note?: string | undefined;
    @Prop({ type: String })
    intentId?: string | undefined;


    @Prop({ type: String, required: true })
    address!: string;
    @Prop({ type: String, required: true })
    phone!: string;
    @Prop({ type: String, required: true })
    orderId!: string;

    @Prop({ type: Number, min: 0, required: true })
    total!: number;
    @Prop({ type: Number, min: 0, default: 0 })
    discountPercent!: number;
    @Prop({ type: Number, min: 0, required: true })
    subtotal!: number;
    @Prop({ type: Types.ObjectId, ref: "Coupon" })
    couponId?: Types.ObjectId | ICoupon;
    @Prop({ type: Date })
    paidAt?: Date | undefined;
    @Prop({ type: Date })
    refundedAt?: Date | undefined;


    @Prop({ type: Types.ObjectId, ref: "User", required: true })
    createdBy!: Types.ObjectId | IUser;
    @Prop({ type: Types.ObjectId, ref: "User" })
    updatedBy?: Types.ObjectId | IUser | undefined;
    @Prop({ type: Types.ObjectId, ref: "Brand" })
    brandIds?: Types.ObjectId[] | IBrand[] | undefined;
    @Prop({ type: Date })
    deletedAt?: Date;
    @Prop({ type: Date })
    restoredAt?: Date;


}

const OrderSchema = SchemaFactory.createForClass(Order)


export const OrderModel = MongooseModule.forFeatureAsync([
    {
        name: Order.name,

        useFactory: () => {

            OrderSchema.pre(["findOne", "find"], function () {
                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })

                }
            })

            OrderSchema.pre(["updateOne", "findOneAndUpdate"], function () {

                const update = this.getUpdate() as HydratedDocument<IOrder>
                if (update.restoredAt) {
                    this.setUpdate({ ...update, $unset: { deletedAt: 1 } })
                    this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } })

                }

                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: false }, ...query })

                }
            })


            OrderSchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.setQuery === true) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })

                }
            })




            return OrderSchema;


        },

    },
])