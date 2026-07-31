import { MongooseModule, Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CouponEnum } from 'src/common/enums';
import { ICoupon, IUser } from 'src/common/interfaces';
import { generateSlug } from 'src/common/utils';


export type HCouponDocument = HydratedDocument<ICoupon>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class Coupon implements ICoupon {
    @Prop({ type: Number, min: 0, required: true })
    discount!: number;
    @Prop({ type: Number, enum: CouponEnum, default: CouponEnum.PERCENTAGE })
    type!: CouponEnum;
    @Prop({ type: Number, min: 0, default: 1 })
    duration!: number;
    @Prop({ type: Date, required: true })
    startDate!: Date;
    @Prop({ type: Date, required: true })
    endDate!: Date;
    @Prop({
        type: [
            raw({
                userId: { type: Types.ObjectId, ref: "User", required: true },
                orderId: { type: Types.ObjectId, ref: "Order", required: true },
                time: { type: Date, required: true },
            }),
        ],
        required: false,
    })
    usedBy!: { userId: Types.ObjectId; orderId: Types.ObjectId; time: Date; }[];

    @Prop({ type: String, required: true, unique: true, minLength: 2, maxLength: 50 })
    name!: string;
    @Prop({ type: String })
    slug!: string;
    @Prop({ type: String })
    image?: string;


    @Prop({ type: Date })
    deletedAt?: Date;
    @Prop({ type: Date })
    restoredAt?: Date;
    @Prop({ type: Types.ObjectId, ref: "User", required: true })
    createdBy!: Types.ObjectId | IUser;
    @Prop({ type: Types.ObjectId, ref: "User" })
    updatedBy?: Types.ObjectId | IUser | undefined;

}

const CouponSchema = SchemaFactory.createForClass(Coupon)


export const CouponModel = MongooseModule.forFeatureAsync([
    {
        name: Coupon.name,

        useFactory: () => {

            CouponSchema.pre(["findOne", "find"], function () {
                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })

                }
            })

            CouponSchema.pre(["updateOne", "findOneAndUpdate"], function () {

                const update = this.getUpdate() as HydratedDocument<ICoupon>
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


            CouponSchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.setQuery === true) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })

                }
            })


            CouponSchema.pre("save", async function (this: HydratedDocument<ICoupon> & { wasNew: boolean }) {


                if (this.isModified("name")) {
                    this.slug = generateSlug(this.name)
                }

            })

            return CouponSchema;


        },

    },
])