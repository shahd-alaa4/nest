import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { IBrand, IUser } from 'src/common/interfaces';
import { generateSlug } from 'src/common/utils';


export type HBrandDocument = HydratedDocument<IBrand>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class Brand implements IBrand {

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

}

const BrandSchema = SchemaFactory.createForClass(Brand)


export const BrandModel = MongooseModule.forFeatureAsync([
    {
        name: Brand.name,

        useFactory: () => {

            BrandSchema.pre(["findOne", "find"], function () {
                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })

                }
            })

            BrandSchema.pre(["updateOne", "findOneAndUpdate"], function () {

                const update = this.getUpdate() as HydratedDocument<IBrand>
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


            BrandSchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.setQuery === true) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })

                }
            })


            BrandSchema.pre("save", async function (this: HydratedDocument<IBrand> & { wasNew: boolean }) {


                if (this.isModified("name")) {
                    this.slug = generateSlug(this.name)
                }

            })

            return BrandSchema;


        },

    },
])