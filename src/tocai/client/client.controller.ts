import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { AuthService } from "../auth/auth.service.js";
import { JwtAuthGuard, JwtPayload } from "../auth/jwt-auth.guard.js";
import { ClientService } from "./client.service.js";

@Controller("client")
export class ClientController {
  constructor(
    private readonly clientService: ClientService,
    private readonly authService: AuthService,
  ) {}

  // --- Conta do Cliente ---

  @Post("register")
  async register(
    @Body() body: { name: string; cpf?: string; email: string; password: string },
  ) {
    const client = await this.clientService.registerClient(body);
    const token = await this.authService.loginClient(client);
    return {
      message: "Conta criada com sucesso.",
      client,
      token,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Patch("me")
  async updateProfile(
    @Req() req: Request & { user: JwtPayload },
    @Body() body: { name: string },
  ) {
    const client = await this.clientService.updateClientName(req.user.sub, body.name);
    return { message: "Perfil atualizado.", client };
  }

  // --- Rotas Públicas do Fluxo no Bar (QR Code) ---

  @Get("bar/:barUuid/dashboard")
  async getBarDashboard(
    @Param("barUuid") barUuid: string,
    @Query("requesterId") requesterId?: string,
  ) {
    return this.clientService.getBarDashboard(barUuid, requesterId);
  }

  @Get("bar/:barUuid/history")
  async getBarHistory(@Param("barUuid") barUuid: string) {
    return this.clientService.getBarHistory(barUuid);
  }

  @Post("bar/:barUuid/verify-presence")
  async verifyPresence(
    @Param("barUuid") barUuid: string,
    @Body() body: { code?: string; latitude?: number; longitude?: number },
  ) {
    return this.clientService.verifyPresence(barUuid, body);
  }

  @Post("show/:showUuid/requests")
  async addSongRequest(
    @Param("showUuid") showUuid: string,
    @Body() body: { requesterId: string; title: string; artist?: string },
  ) {
    const request = await this.clientService.addSongRequest(showUuid, body);
    return { message: "Pedido enviado!", request };
  }

  @Delete("show/:showUuid/requests/:requestUuid")
  async cancelSongRequest(
    @Param("showUuid") showUuid: string,
    @Param("requestUuid") requestUuid: string,
    @Query("requesterId") requesterId: string,
  ) {
    return this.clientService.cancelSongRequest(showUuid, requestUuid, requesterId);
  }

  // --- Ação Autenticada (Hype exige login de cliente) ---

  @UseGuards(JwtAuthGuard)
  @Post("show/:showUuid/requests/:requestUuid/hype")
  async hypeSongRequest(
    @Req() req: Request & { user: JwtPayload },
    @Param("showUuid") showUuid: string,
    @Param("requestUuid") requestUuid: string,
  ) {
    return this.clientService.hypeSongRequest(showUuid, requestUuid, req.user.sub);
  }
}