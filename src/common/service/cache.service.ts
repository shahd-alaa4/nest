import { Inject, Injectable } from "@nestjs/common";
import type { RedisClientType } from "redis";
import { EmailEnum } from "../enums";
import { Types } from "mongoose";



type keyType = { email: string, subject?: EmailEnum }

@Injectable()
export class CacheService {
    constructor(
        @Inject("REDIS_CLIENT") private readonly client: RedisClientType
    ) {
        this.handelEvents()
    }


    getCachKey(value: string, userId?: string) {
        return userId ? `REQUEST::${value}::${userId}` : `REQUEST::${value}`
    }

    private handelEvents() {
        this.client.on("error", (error) => { console.log(`Redise error ${error}`); })
        this.client.on("ready", () => { console.log(`Redise is ready`); })

    }

    public async connect() {
        await this.client.connect()
        console.log(`Redis is connected`);

    }






    baseRevokeTokenKey = (userId: Types.ObjectId | string): string => {


        return `RevokeToken::${userId.toString()}`
    }

    revokeTokenKey = ({ userId, jti }: { userId: Types.ObjectId | string, jti: string }): string => {
        return `this.RevokeToken::${userId}::${jti}`
    }
    otpKey = ({ email, subject = EmailEnum.CONFIRM_EMAIL }: keyType): string => {
        return `OTP::User::${email}::${subject}`
    }

    maxAttemptOtpKey = ({ email, subject = EmailEnum.CONFIRM_EMAIL }: keyType): string => {
        return `${this.otpKey({ email, subject })}::Request`
    }

    otpBlokKey = ({ email, subject = EmailEnum.CONFIRM_EMAIL }: keyType): string => {
        return `${this.otpKey({ email, subject })}::Block`
    }


    set = async ({
        key,
        value,
        ttl
    }: {
        key: string,
        value: any,
        ttl?: number | undefined
    }): Promise<string | null> => {
        try {
            let data = typeof value === 'string' ? value : JSON.stringify(value)
            return ttl ? await this.client.set(key, data, { EX: ttl }) : await this.client.set(key, data)
        } catch (error) {
            console.log(`Fail in set operation ${error}`);

        }
        return null
    }


    update = async ({
        key,
        value,
        ttl
    }: {
        key: string,
        value: any,
        ttl?: number | undefined
    }): Promise<string | number | null> => {
        try {
            if (!await this.client.exists(key)) {
                return 0
            }
            return await this.set({ key, value, ttl })

        } catch (error) {
            console.log(`Fail in update operation ${error}`);

        }
        return null
    }


    increment = async (key: string): Promise<number> => {
        try {
            if (!await this.client.exists(key)) {
                return 0
            }
            return this.client.incr(key)

        } catch (error) {
            console.log(`Fail in increment operation ${error}`);
            return -2
        }
    }

    get = async (key: string): Promise<any> => {
        try {
            try {
                return JSON.parse(await this.client.get(key) as string)
            } catch (error) {
                return await this.client.get(key)
            }

        } catch (error) {
            console.log(`Fail in get operation ${error}`);

        }
    }

    exists = async (key: string): Promise<number> => {
        try {

            return await this.client.exists(key)

        } catch (error) {
            console.log(`Fail in exists operation ${error}`);
            return -2
        }
    }

    expire = async ({ key, ttl }: { key: string, ttl: number }): Promise<number> => {
        try {

            return await this.client.expire(key, ttl)

        } catch (error) {
            console.log(`Fail in expire operation ${error}`);
            return 0
        }
    }

    mGet = async (keys: string[]): Promise<string[] | number | null> => {
        try {
            if (!keys.length) {
                return 0
            }
            return await this.client.mGet(keys) as string[]

        } catch (error) {
            console.log(`Fail in mget operation ${error}`);
            return []
        }
    }

    keys = async (prefix: string): Promise<string[]> => {
        try {

            return await this.client.keys(`${prefix}`)

        } catch (error) {
            console.log(`Fail in keys operation ${error}`);
            return []
        }
    }

    ttl = async (key: string): Promise<number> => {
        try {

            return await this.client.ttl(key)

        } catch (error) {
            console.log(`Fail in ttl operation ${error}`);
            return -2
        }
    }

    deleteKey = async (key: string | string[]): Promise<number> => {
        try {

            return await this.client.del(key)

        } catch (error) {
            console.log(`Fail in dell operation ${error}`);
            return 0
        }
    }

    FCM_key(userId: Types.ObjectId | string) {
        return `user:FCM:${userId}`;
    }
    async addFCM(userId: Types.ObjectId | string, FCMToken: string) {
        return await this.client.sAdd(this.FCM_key(userId), FCMToken);
    }

    async removeFCM(userId: Types.ObjectId | string, FCMToken: string) {
        return await this.client.sRem(this.FCM_key(userId), FCMToken);
    }

    async getFCMs(userId: Types.ObjectId | string) {
        return await this.client.sMembers(this.FCM_key(userId));
    }

    async hasFCMs(userId: Types.ObjectId | string) {
        return await this.client.sCard(this.FCM_key(userId));
    }

    async removeFCMUser(userId: Types.ObjectId | string) {
        return await this.client.del(this.FCM_key(userId));
    }

    socketKey(userId: Types.ObjectId | string) {
        return `user:sockets:${userId.toString()}`
    }
    async addSocket(userId: Types.ObjectId | string, socketId: string) {
        return await this.client.sAdd(this.socketKey(userId), socketId)
    }
    async removeSocket(userId: Types.ObjectId | string, socketId: string) {
        return await this.client.sRem(this.socketKey(userId), socketId)
    }
    async getSocket(userId: Types.ObjectId | string) {
        return await this.client.sMembers(this.socketKey(userId))
    }
    async hasSocket(userId: Types.ObjectId | string) {
        return await this.client.sCard(this.socketKey(userId))
    }
    async removeUser(userId: Types.ObjectId | string) {
        return await this.client.del(this.socketKey(userId))
    }



}