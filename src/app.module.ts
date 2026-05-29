import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService, ConfigType } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import configuration from './config/configuration';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RolesModule } from './modules/roles/roles.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { AddressesModule } from './modules/addresses/addresses.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { AttributesModule } from './modules/attributes/attributes.module';
import { ProductsModule } from './modules/products/products.module';
import { SubscriptionPlansModule } from './modules/subscription-plans/subscription-plans.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { CartsModule } from './modules/carts/carts.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import environments from './environments';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath:
        environments[process.env.NODE_ENV as keyof typeof environments] ||
        '.env.dev',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigType<typeof configuration>) => {
        const db = configService.database ?? {};
        console.log('db', db);
        return {
          database: db.database,
          type: db.type,
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          synchronize: db.synchronize,
          logging: db.logging,
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
        };
      },
      inject: [configuration.KEY],
    }),
    RolesModule,
    UsersModule,
    AuthModule,
    AddressesModule,
    CategoriesModule,
    AttributesModule,
    ProductsModule,
    SubscriptionPlansModule,
    SubscriptionsModule,
    CartsModule,
    OrdersModule,
    PaymentsModule,
    CouponsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
