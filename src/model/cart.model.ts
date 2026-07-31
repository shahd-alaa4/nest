import { MongooseModule, Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { ICart, ICartProduct, IUser } from 'src/common/interfaces';



export type HCartDocument = HydratedDocument<ICart>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class Cart implements ICart {


    @Prop({ type: Types.ObjectId, ref: "User", required: true })
    createdBy!: Types.ObjectId | IUser;

    @Prop([
        raw({
            productId: { type: Types.ObjectId, ref: "Product", required: true },
            quantity: { type: Number, min: 1, required: true }
        })
    ])
    products!: ICartProduct[]

}

const CartSchema = SchemaFactory.createForClass(Cart)


export const CartModel = MongooseModule.forFeature([{ name: Cart.name, schema: CartSchema }])