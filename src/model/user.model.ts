import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from '@nestjs/mongoose';
import { IUser } from '../common/interfaces/user.interface';
import { HydratedDocument } from 'mongoose';
import { GenderEnum, LanguageEnum, ProviderEnum, RoleEnum } from 'src/common/enums';
import { SecurityService } from 'src/common/service/security/security.service';
import { SecurityModule } from 'src/common/service/security/security.module';


export type HUserDocument = HydratedDocument<IUser>

@Schema({
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})
export class User implements IUser {
    @Prop({ type: String, enum: LanguageEnum, default: LanguageEnum.AR })
    lang!: LanguageEnum;
    @Prop({ type: String, required: true })
    firstname!: string;
    @Prop({ type: String, required: true })
    lastname!: string;

    @Virtual({
        set: function (this: HUserDocument, value: string) {
            const [firstname, lastname] = value.split(" ") || []
            this.set({ firstname, lastname })
        },
        get: function (this: any) {
            return `${this.firstname} ${this.lastname}`
        }
    })
    username?: string | undefined;

    @Prop({ type: String, required: true, unique: true })
    email!: string;
    @Prop({ type: String, required: function (this: HUserDocument) { return this.provider == ProviderEnum.SYSTEM } })
    password!: string;

    @Prop({ type: String, required: false })
    phone?: string;
    @Prop({ type: String, required: false })
    profilePicture?: string;
    @Prop({ type: [String], required: false })
    profileCoverPicture?: string[];

    @Prop({ type: Number, enum: GenderEnum, default: GenderEnum.MALE })
    gender!: GenderEnum;
    @Prop({ type: Number, enum: RoleEnum, default: RoleEnum.USER })
    role!: RoleEnum;
    @Prop({ type: Number, enum: ProviderEnum, default: ProviderEnum.SYSTEM })
    provider!: ProviderEnum;

    @Prop({ type: Date })
    changeCredentialsTime?: Date;
    @Prop({ type: Date })
    DOB?: Date;
    @Prop({ type: Date })
    confirmEmail?: Date;
    @Prop({ type: Date })
    deletedAt?: Date;
    @Prop({ type: Date })
    restoredAt?: Date;


}

export const userSchema = SchemaFactory.createForClass(User)
userSchema.pre('save', function () {
    console.log('Hello from  save one');

});
export const UserModel = MongooseModule.forFeatureAsync([
    {
        name: User.name,
        imports: [SecurityModule],
        inject: [SecurityService],
        useFactory: (securityService: SecurityService) => {

            userSchema.pre(["findOne", "find"], function () {
                const query = this.getQuery()
                if (query.paranoid === false) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })

                }
            })

            userSchema.pre(["updateOne", "findOneAndUpdate"], function () {

                const update = this.getUpdate() as HydratedDocument<IUser>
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


            userSchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.setQuery === true) {
                    this.setQuery({ ...query })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })

                }
            })


            userSchema.pre("save", async function (this: HydratedDocument<IUser> & { wasNew: boolean }) {


                if (this.isModified("password")) {
                    this.password = await securityService.generateHash({ plaintext: this.password })
                }

                if (this.phone && this.isModified("phone")) {
                    this.phone = await securityService.generateEncryption(this.phone)
                }

            })

            return userSchema;


        },
    },
])