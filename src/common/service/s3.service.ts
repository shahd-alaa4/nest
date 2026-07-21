import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, GetObjectCommandOutput, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { storageApproachEnum, UploadApproachEnum } from "../enums";
import { createReadStream } from "node:fs";
import { ConfigService } from '@nestjs/config';
import { BadRequestException, Injectable } from "@nestjs/common";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";


@Injectable()
export class S3Service {

    private APPLICATION_NAME: string;
    private AWS_ACCESS_KEY_ID: string;
    private AWS_BUCKET_NAME: string;
    private AWS_EXPIRES_IN: number;
    private AWS_REGION: string;
    private AWS_SECRET_ACCESS_KEY: string;
    private client: S3Client

    constructor(
        private configService: ConfigService
    ) {

        this.APPLICATION_NAME = this.configService.get<string>("APPLICATION_NAME") as string,
            this.AWS_ACCESS_KEY_ID = this.configService.get<string>("AWS_ACCESS_KEY_ID") as string,
            this.AWS_BUCKET_NAME = this.configService.get<string>("AWS_BUCKET_NAME") as string,
            this.AWS_EXPIRES_IN = this.configService.get<number>("AWS_EXPIRES_IN") as number,
            this.AWS_REGION = this.configService.get<string>("AWS_REGION") as string,
            this.AWS_SECRET_ACCESS_KEY = this.configService.get<string>("AWS_SECRET_ACCESS_KEY") as string,

            this.client = new S3Client({
                region: this.AWS_REGION,
                credentials: {
                    accessKeyId: this.AWS_ACCESS_KEY_ID,
                    secretAccessKey: this.AWS_SECRET_ACCESS_KEY
                }

            })
    }

    async uploadAsset({
        storageApproach = storageApproachEnum.MEMORY,
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",
        file,
        ACL = ObjectCannedACL.private,
        ContentType
    }: {
        storageApproach?: storageApproachEnum,
        Bucket?: string,
        path?: string,
        file: Express.Multer.File,
        ACL?: ObjectCannedACL,
        ContentType?: string | undefined
    }): Promise<string> {
        const command = new PutObjectCommand({
            Bucket,
            Key: `${this.APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
            ACL,
            Body: storageApproach == storageApproachEnum.MEMORY ? file.buffer : createReadStream(file.path),
            ContentType: file.mimetype || ContentType
        })
        if (!command.input?.Key) {
            throw new BadRequestException("Fail to upload this asset")
        }
        await this.client.send(command)
        return command.input?.Key
    }

    async uploadLargeAsset({
        storageApproach = storageApproachEnum.DISK,
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",
        ACL = ObjectCannedACL.private,
        ContentType,
        file,
        partSize = 5
    }: {
        storageApproach?: storageApproachEnum,
        Bucket?: string,
        path?: string,
        file: Express.Multer.File,
        ACL?: ObjectCannedACL,
        ContentType?: string | undefined,
        partSize?: number
    }): Promise<CompleteMultipartUploadCommandOutput> {
        const uploadFile = new Upload({
            client: this.client,
            params: {
                Bucket,
                Key: `${this.APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
                ACL,
                Body: storageApproach == storageApproachEnum.MEMORY ? file.buffer : createReadStream(file.path),
                ContentType: file.mimetype || ContentType
            },
            partSize: partSize * 1204 * 1204
        })

        uploadFile.on("httpUploadProgress", (progress) => {
            console.log(progress);

        })

        return await uploadFile.done()
    }


    async uploadAssets({
        UploadApproach = UploadApproachEnum.SMALL,
        storageApproach = storageApproachEnum.MEMORY,
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",
        files,
        ACL = ObjectCannedACL.private,
        ContentType
    }: {
        UploadApproach?: UploadApproachEnum,
        storageApproach?: storageApproachEnum,
        Bucket?: string,
        path?: string,
        files: Express.Multer.File[],
        ACL?: ObjectCannedACL,
        ContentType?: string
    }): Promise<string[]> {



        let urls: string[] = []

        if (UploadApproach === UploadApproachEnum.LARGE) {
            const data = await Promise.all(
                files.map((file) => {
                    return this.uploadLargeAsset({
                        storageApproach,
                        file,
                        ACL,
                        Bucket,
                        ContentType,
                        path
                    })
                })
            )

            urls = data.map(ele => ele.Key as string)
        } else {
            urls = await Promise.all(
                files.map((file) => {
                    return this.uploadAsset({
                        storageApproach,
                        file,
                        ACL,
                        Bucket,
                        ContentType,
                        path
                    })
                })
            )
        }

        return urls
    }


    async createPreSinedUploadLink({
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",
        expiresIn = this.AWS_EXPIRES_IN,
        ContentType,
        Originalname
    }: {
        Bucket?: string,
        path?: string,
        expiresIn?: number,
        ContentType: string,
        Originalname: string
    }): Promise<{ url: string, Key: string }> {
        const command = new PutObjectCommand({
            Bucket,
            Key: `${this.APPLICATION_NAME}/${path}/${randomUUID()}__${Originalname}`,
            ContentType
        })
        if (!command.input?.Key) {
            throw new BadRequestException("Fail to upload this asset")
        }


        const url = await getSignedUrl(this.client, command, { expiresIn })
        return { url, Key: command.input.Key }
    }


    async createPreSinedFitchLink({
        Bucket = this.AWS_BUCKET_NAME,
        Key,
        expiresIn = this.AWS_EXPIRES_IN,
        filename,
        download
    }: {
        Bucket?: string,
        Key: string,
        expiresIn?: number,
        filename?: string | undefined,
        download?: string | undefined

    }): Promise<string> {
        const command = new GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download === "true" ? `attachment; filename="${filename || Key.split("/").pop()}"` : undefined,
        })


        const url = await getSignedUrl(this.client, command, { expiresIn })
        return url
    }



    async getAsset({
        Bucket = this.AWS_BUCKET_NAME,
        Key
    }: {
        Bucket?: string,
        Key: string,

    }): Promise<GetObjectCommandOutput> {
        const command = new GetObjectCommand({
            Bucket,
            Key
        })


        return await this.client.send(command)

    }


    async deleteAssets({
        Bucket = this.AWS_BUCKET_NAME,
        Keys
    }: {
        Bucket?: string,
        Keys: { Key: string }[],
    }): Promise<DeleteObjectsCommandOutput> {

        if (!Keys?.length) {
            return {} as DeleteObjectsCommandOutput;
        }

        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys,
                Quiet: false
            }
        });

        return await this.client.send(command);
    }

    async deleteAsset({
        Bucket = this.AWS_BUCKET_NAME,
        Key
    }: {
        Bucket?: string,
        Key: string,

    }): Promise<DeleteObjectCommandOutput> {
        const command = new DeleteObjectCommand({
            Bucket,
            Key
        })


        return await this.client.send(command)

    }



    async listFolderDir({
        Bucket = this.AWS_BUCKET_NAME,
        prefix
    }: {
        Bucket?: string,
        prefix: string,

    }): Promise<ListObjectsV2CommandOutput> {
        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: `${this.APPLICATION_NAME}/${prefix}`
        })


        return await this.client.send(command)

    }

    async deleteFolderByPrefix({
        Bucket = this.AWS_BUCKET_NAME,
        prefix,
    }: {
        Bucket?: string,
        prefix: string,

    }): Promise<DeleteObjectsCommandOutput> {

        const result = await this.listFolderDir({ Bucket, prefix });

        const Keys =
            result.Contents?.map(ele => ({ Key: ele.Key! })) ?? [];

        if (!Keys.length) {
            return {} as DeleteObjectsCommandOutput;
        }

        return await this.deleteAssets({ Bucket, Keys });
    }

}

