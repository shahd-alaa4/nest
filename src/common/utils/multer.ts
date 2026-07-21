import { BadRequestException } from "@nestjs/common"
import { randomUUID } from "crypto"
import type { Request } from "express"
import { diskStorage, memoryStorage } from "multer"
import { IFile } from "../interfaces"
import { storageApproachEnum } from "../enums"
import { tmpdir } from "os"

export const fileFieldValidation = {
    image: ['image/jpeg', 'image/jpg', 'image/png'],
    video: ['video/mp4']
}


export const cloudMulter = (
    {
        storageApproach = storageApproachEnum.MEMORY,
        validation = [],
        folder = "public",
        fileSize = 2
    }: {
        storageApproach?: storageApproachEnum,
        validation?: string[],
        folder?: string,
        fileSize?: number
    }
) => {
    return {
        storage: storageApproach === storageApproachEnum.MEMORY ? memoryStorage() : diskStorage({
            destination(req: Request, file: Express.Multer.File,
                callback: (error: Error | null, destination: string) => void) {
                callback(null, tmpdir())
            },
            filename(req: Request, file: Express.Multer.File,
                callback: (error: Error | null, destination: string) => void) {
                callback(null, `${randomUUID()}__${file.originalname}`)
            },
        }),
        fileFilter(req: Request, file: IFile, callback: Function) {
            if (!validation.includes(file.mimetype)) {
                return callback(new BadRequestException("invalid file format"))
            }
            return callback(null, true)
        },
        limits: { fileSize: fileSize * 1024 * 1024 }
    }
}



// export const localMulter = (
//     {
//         validation = [],
//         folder = "public",
//         fileSize = 2
//     }: {
//         validation?: string[],
//         folder?: string,
//         fileSize?: number
//     }
// )