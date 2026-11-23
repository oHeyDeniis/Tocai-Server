import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { BarService } from '../bar/bar.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly barService: BarService,
  ) {}

  async validateBar(email: string, pass: string) {
    const bar = await this.barService.getBarByEmail(email);

    if (!bar) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    // Se usar hash (ex.: bcrypt.compare(pass, bar.password)), troque a linha abaixo
    const isMatch = bar.password === pass;

    if (!isMatch) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const { password, ...barWithoutPassword } = bar;
    return barWithoutPassword;
  }

  async loginBar(email: string, pass: string) {
    const bar = await this.validateBar(email, pass);

    const payload = {
      sub: bar.uuid,
      email: bar.email,
      role: 'bar',
    };

    const access_token = await this.jwtService.signAsync(payload);

    return {
      message: 'Login bem-sucedido.',
      access_token,
      bar,
    };
  }
}