import { MiddlewareConsumer, Module } from "@nestjs/common";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";
import { preAthMiddleware } from "src/common/middleware";
import { S3Service } from "src/common/service";


@Module({
    imports: [],
    exports: [],
    controllers: [UserController],
    providers: [UserService, S3Service]
})

export class UserMudule {
    constructor() { }
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(preAthMiddleware)
            .forRoutes("user");
    }
}