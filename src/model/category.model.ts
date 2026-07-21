import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { IBrand, ICategory, IUser } from 'src/common/interfaces';
import { generateSlug } from 'src/common/utils';


export type HCategoryDocument = HydratedDocument<ICategory>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class Category implements ICategory {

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
    @Prop({ type: Types.ObjectId, ref: "USERS", required: true })
    creadedBy!: Types.ObjectId | IUser;
    @Prop({ type: Types.ObjectId, ref: "USERS" })
    updatedBy?: Types.ObjectId | IUser | undefined;
    @Prop([{ type: Types.ObjectId, ref: "Brand" }])
    brandIds?: Types.ObjectId[] | IBrand[] | undefined;

}

const CategorySchema = SchemaFactory.createForClass(Category)


export const CategoryModel = MongooseModule.forFeatureAsync([
    {
        name: Category.name,

        useFactory: () => {

            CategorySchema.pre(["findOne", "find"], function () {
                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })

                }
            })

            CategorySchema.pre(["updateOne", "findOneAndUpdate"], function () {

                const update = this.getUpdate() as HydratedDocument<ICategory>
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


            CategorySchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.setQuery === true) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })

                }
            })


            CategorySchema.pre("save", async function (this: HydratedDocument<ICategory> & { wasNew: boolean }) {


                if (this.isModified("name")) {
                    this.slug = generateSlug(this.name)
                }

            })

            return CategorySchema;


        },

    },
])