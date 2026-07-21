import { Injectable, Req } from "@nestjs/common";
import { User } from "src/common/decorator";
import { S3Service } from './../../common/service/s3.service';
import { IFile, IUser } from "src/common/interfaces";
import { HUserDocument } from "src/model";


@Injectable()
export class UserService {
    constructor(private readonly s3Service: S3Service) { }

    profile(@Req() req: any, @User() user: any) {

        return { message: "Done", data: { user } };
    }

    async profileImage(file: IFile, user: HUserDocument): Promise<IUser> {
        const oldImage = user.profilePicture;
        user.profilePicture = await this.s3Service.uploadAsset({ file, path: `Users/${user._id.toString()}` })
        await user.save();
        if (oldImage) {
            await this.s3Service.deleteAsset({ Key: oldImage })
        }
        return user.toJSON()
    }
}
