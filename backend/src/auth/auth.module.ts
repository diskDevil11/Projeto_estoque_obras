import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { AuthController } from './auth.controller';
import { RolesGuard } from './roles';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: '7d' } }), // RNF: token de 7 dias
  ],
  controllers: [AuthController],
  providers: [RolesGuard],
  exports: [JwtModule, RolesGuard],
})
export class AuthModule {}
