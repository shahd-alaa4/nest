import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { IBrand, ICategory, IProduct, IUser } from 'src/common/interfaces';
import { generateSlug } from 'src/common/utils';


export type HProductDocument = HydratedDocument<IProduct>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class Product implements IProduct {

    @Prop({ type: String, required: true, minLength: 2, maxLength: 50 })
    name!: string;
    @Prop({ type: String, required: true, unique: true, minLength: 2, maxLength: 50000 })
    description!: string;
    @Prop({ type: String })
    slug!: string;

    @Prop({ type: String, required: true })
    productId!: string;

    @Prop({ type: String })
    image?: string;
    @Prop({ type: [String] })
    gallery?: string[];
    @Prop({ type: Types.ObjectId, ref: "USERS", required: true })
    creadedBy!: Types.ObjectId | IUser;
    @Prop({ type: Types.ObjectId, ref: "USERS" })
    updatedBy?: Types.ObjectId | IUser | undefined;
    @Prop([{ type: Types.ObjectId, ref: "USERS" }])
    notifyUsers?: Types.ObjectId[] | IUser[] | undefined;
    @Prop({ type: Date })
    deletedAt?: Date;
    @Prop({ type: Date })
    restoredAt?: Date;

    @Prop({ type: Types.ObjectId, ref: "Brand", required: true })
    brandId!: Types.ObjectId | IBrand;
    @Prop({ type: Types.ObjectId, ref: "Category", required: true })
    categoryId!: Types.ObjectId | ICategory;

    @Prop({ type: Number, default: 0, min: 0, max: 100 })
    discountPercent!: number;
    @Prop({ type: Number, required: true, min: 0 })
    finalPrice!: number;
    @Prop({ type: Number, required: true, min: 0 })
    originalPrice!: number;
    @Prop({ type: Number, required: true, min: 0 })
    salePrice!: number;

    @Prop({ type: Number, required: true, min: 0 })
    stock!: number;
    @Prop({ type: Number, max: 5, min: 0 })
    rating?: number;




}

const ProductSchema = SchemaFactory.createForClass(Product)


export const ProductModel = MongooseModule.forFeatureAsync([
    {
        name: Product.name,

        useFactory: () => {

            ProductSchema.pre(["findOne", "find"], function () {
                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })

                }
            })

            ProductSchema.pre(["updateOne", "findOneAndUpdate"], function () {

                const update = this.getUpdate() as HydratedDocument<IProduct>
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


            ProductSchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.setQuery === true) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })

                }
            })


            ProductSchema.pre("save", async function (this: HydratedDocument<IProduct> & { wasNew: boolean }) {


                if (this.isModified("name")) {
                    this.slug = generateSlug(this.name)
                }

            })

            return ProductSchema;


        },

    },
])