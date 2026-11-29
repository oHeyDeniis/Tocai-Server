import { forwardRef, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { BarService } from '../bar/bar.service.js';
import { SingerService } from '../singer/singer.service.js';
import { ClientService } from '../client/client.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(forwardRef(() => BarService))
    private readonly barService: BarService,
    @Inject(forwardRef(() => SingerService))
    private readonly singerService: SingerService,
    @Inject(forwardRef(() => ClientService))
    private readonly clientService: ClientService,
  ) {}

  async loginClient(client: { uuid: string; email: string }) {
    const payload = {
      sub: client.uuid,
      email: client.email,
      role: 'client',
    };
    return this.jwtService.signAsync(payload);
  }
  // auth.service.ts
  async loginUnified(email: string, pass: string) {
    // 1. Tenta buscar na tabela de Bares
    const bar = await this.barService.getBarByEmail(email);
    if (bar) {
      if (bar.password !== pass) {
        throw new UnauthorizedException('E-mail ou senha inválidos.');
      }

      const { password, ...barWithoutPassword } = bar;
      const token = await this.jwtService.signAsync({
        sub: bar.uuid,
        email: bar.email,
        role: 'bar',
      });

      return {
        role: 'bar', // <-- Informa ao app o tipo de usuário
        token,
        bar: barWithoutPassword,
      };
    }

    // 2. Se não for bar, tenta buscar na tabela de Cantores
    const singer = await this.singerService.validateSinger(email, pass);
    if (singer) {
      const token = await this.loginSinger(singer);

      return {
        role: 'singer', // <-- Informa ao app o tipo de usuário
        token,
        singer,
      };
    }
    // 3. Tenta buscar na tabela de Clientes
  const client = await this.clientService.validateClient(email, pass);
  if (client) {
    const token = await this.loginClient(client);
    return {
      role: 'client',
      token,
      client,
    };
  }
    // 4. Não encontrou em nenhuma das duas tabelas
    throw new UnauthorizedException('E-mail ou senha inválidos.');
  }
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

    const token = await this.jwtService.signAsync(payload);

    return {
      message: 'Login bem-sucedido.',
      token, // <-- alterado de access_token para token
      bar,
    };
  }
  async loginBarOLD(email: string, pass: string) {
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
  async loginSinger(singer: { uuid: string; email: string }) {
    const payload = {
      sub: singer.uuid,
      email: singer.email,
      role: 'singer',
    };

    return this.jwtService.signAsync(payload);
  }
}