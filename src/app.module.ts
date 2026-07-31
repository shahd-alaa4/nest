import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserMudule } from './modules/user/user.module';
import { ProductModule } from './modules/product/product.module';
import { CategoryModule } from './modules/category/category.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { AuthenticationMudule } from './modules/authentication/authentication.module';
import { SharedAuthenticationModule } from './common/modules';
import { S3Service } from './common/service';
import { BrandModule } from './modules/brand/brand.module';
import { CacheModule } from '@nestjs/cache-manager';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { CouponModule } from './modules/coupon/coupon.module';
import { OrderModule } from './modules/order/order.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { CartModule } from './modules/cart/cart.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env.development', '.env.production'],
      isGlobal: true
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],

      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('DB_URI'),
        onConnectionCreate: (connection: Connection) => {
          connection.on('connected', () => console.log('DB Is Connected'));
          connection.on('open', () => console.log('DB CONNECTION IS OPEN'));
          connection.on('disconnected', () => console.log('disconnected'));
          connection.on('reconnected', () => console.log('reconnected'));
          connection.on('disconnecting', () => console.log('disconnecting'));

          return connection
        }
      }),
      inject: [ConfigService],
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      graphiql: true
    }),
    CacheModule.register({
      isGlobal: true,
      ttl: 10000
    }),
    RealtimeModule,
    OrderModule,
    CouponModule,
    SharedAuthenticationModule,
    AuthenticationMudule,
    UserMudule,
    ProductModule,
    CategoryModule,
    BrandModule,
    CartModule
  ],
  controllers: [AppController],
  providers: [AppService, S3Service],
})
export class AppModule { }
