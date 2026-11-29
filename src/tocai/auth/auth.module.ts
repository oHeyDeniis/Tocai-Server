// auth.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy.js';
import { AuthService } from './auth.service.js';
import { AppModule } from '../../app.module.js';
import { AuthController } from './auth.controller.js';

@Module({
  imports: [
    PassportModule,
    forwardRef(() => AppModule),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'SUA_CHAVE_SECRETA_SUPER_SECRETA',
      signOptions: { expiresIn: '30d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule { }