import { MiddlewareConsumer, Module, RequestMethod } from "@nestjs/common";
import { AuthenticationService } from "./authentication.service";
import { AuthenticationController } from "./authentication.controller";
import { EmailService, TokenService } from "src/common/service";
import { SecurityService } from "src/common/service/security/security.service";
import { defaultLanguage } from "src/common/middleware";


@Module({
    imports: [],
    exports: [],
    controllers: [AuthenticationController],
    providers: [
        AuthenticationService,
        EmailService,
        SecurityService,
    ]
})

export class AuthenticationMudule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(defaultLanguage)
            .forRoutes(
                { path: "auth/", method: RequestMethod.ALL }
            );
    }
}