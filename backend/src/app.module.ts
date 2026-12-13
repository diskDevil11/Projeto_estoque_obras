import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { MaterialsModule } from './materials/materials.module';
import { User } from './users/user.entity';
import { Material } from './materials/material.entity';
import { Movement } from './materials/movement.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: 5432,
      username: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB,
      entities: [User, Material, Movement],
      synchronize: true, // apenas protótipo: trocar por migrations
    }),
    AuthModule,
    MaterialsModule,
  ],
})
export class AppModule {}
