import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable, of } from "rxjs";
import { tap } from "rxjs/operators";
import { CacheService } from "../service";
import { personalCacheName, ttlName } from "../decorator";
import { Reflector } from "@nestjs/core";
import { CxtType } from "../interfaces";
import { GqlExecutionContext } from "@nestjs/graphql";


@Injectable()
export class CustomCacheInterceptor implements NestInterceptor {
    constructor(
        private readonly redis: CacheService,
        private readonly reflector: Reflector,
    ) { }
    async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {

        const ttl: number = this.reflector.getAllAndOverride<number>(ttlName, [context.getHandler(), context.getClass]) ?? 10
        const usePersonalUser: boolean = this.reflector.getAllAndOverride<boolean>(personalCacheName, [context.getHandler(), context.getClass]) ?? false
        let url!: string
        let userId!: string


        switch (context.getType<CxtType>()) {
            case 'http':
                url = context.switchToHttp().getRequest().url
                break;
            case 'graphql':
                const ctx = GqlExecutionContext.create(context)
                url = JSON.stringify({
                    key: ctx.getInfo().path.key,
                    typename: ctx.getInfo().path.typename,
                    args: ctx.getArgs(),
                })
                break;

            default:
                break;
        }

        const cacheKey = await this.redis.getCachKey(url, usePersonalUser ? userId : undefined)
        const data = await this.redis.get(cacheKey)

        if (data) {
            return of(data)
        }

        return next
            .handle()
            .pipe(

                tap(async (value) => {
                    await this.redis.set({ key: cacheKey, value, ttl })
                })
            );

    }
}