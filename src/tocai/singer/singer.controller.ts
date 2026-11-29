import {
    Body,
    ConflictException,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Req,
    UnauthorizedException,
    UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { AuthService } from "../auth/auth.service.js";
import { JwtAuthGuard, JwtPayload } from "../auth/jwt-auth.guard.js";
import { SingerService } from "./singer.service.js";
import type { LoginSingerInput, RegisterSingerInput } from "./types/singer.types.js";


@Controller("singer")
export class SingerController {
    constructor(
        private readonly singerService: SingerService,
        private readonly authService: AuthService,
    ) { }
    @Post("register")
    async register(@Body() body: RegisterSingerInput) {
        const emailExists = await this.singerService.hasSingerWithEmail(body.email);
        if (emailExists) {
            throw new ConflictException("Já existe um cantor cadastrado com este e-mail.");
        }

        const cpfExists = await this.singerService.hasSingerWithCpf(body.cpf);
        if (cpfExists) {
            throw new ConflictException("Já existe um cantor cadastrado com este CPF.");
        }

        const singer = await this.singerService.registerSinger(body);
        const token = await this.authService.loginSinger(singer);

        return {
            message: "Cantor cadastrado com sucesso.",
            singer,
            token,
        };
    }

    @Post("login")
    async login(@Body() body: LoginSingerInput) {
        console.log("singer" + body)
        const singer = await this.singerService.validateSinger(
            body.email,
            body.password,
        );

        if (!singer) {
            throw new UnauthorizedException("E-mail ou senha inválidos.");
        }

        const token = await this.authService.loginSinger(singer);

        return {
            singer,
            token,
        };
    }
    @Post("registerOLD")
    async registerOLD(@Body() body: RegisterSingerInput) {
        const emailExists = await this.singerService.hasSingerWithEmail(body.email);
        if (emailExists) {
            throw new ConflictException("Já existe um cantor cadastrado com este e-mail.");
        }

        const cpfExists = await this.singerService.hasSingerWithCpf(body.cpf);
        if (cpfExists) {
            throw new ConflictException("Já existe um cantor cadastrado com este CPF.");
        }

        const singer = await this.singerService.registerSinger(body);
        return {
            message: "Cantor cadastrado com sucesso.",
            singer,
        };
    }

    @Post("loginOLD")
    async loginOLD(@Body() body: LoginSingerInput) {
        const singer = await this.singerService.validateSinger(
            body.email,
            body.password,
        );

        if (!singer) {
            throw new UnauthorizedException("E-mail ou senha inválidos.");
        }

        const payload: JwtPayload = {
            sub: singer.uuid,
            email: singer.email,
            role: "singer",
        } as JwtPayload;

        const token = await (this.authService as any).login
            ? (this.authService as any).login(payload)
            : payload;

        return {
            singer,
            token,
        };
    }

    @UseGuards(JwtAuthGuard)
    @Get("me")
    async getProfile(@Req() req: Request & { user: JwtPayload }) {
        const singerUuid = req.user.sub;
        return this.singerService.getSingerByUuid(singerUuid);
    }

    @UseGuards(JwtAuthGuard)
    @Get("me/shows")
    async getMyShows(@Req() req: Request & { user: JwtPayload }) {
        const singerUuid = req.user.sub;
        return this.singerService.getSingerShows(singerUuid);
    }


    @Get()
    async listAll() {
        const singers = await this.singerService.listSingers();
        return { singers };
    }
    @UseGuards(JwtAuthGuard)
    @Get("me/repertoire")
    async getMyRepertoire(@Req() req: Request & { user: JwtPayload }) {
        const songs = await this.singerService.getRepertoire(req.user.sub);
        return { songs };
    }
    @Get(":uuid")
    async getByUuid(@Param("uuid") uuid: string) {
        return this.singerService.getSingerByUuid(uuid);
    }
    @UseGuards(JwtAuthGuard)
    @Post("me/repertoire")
    async addMyRepertoireSong(
        @Req() req: Request & { user: JwtPayload },
        @Body() body: { title: string; artist?: string },
    ) {
        const song = await this.singerService.addRepertoireSong(
            req.user.sub,
            body.title,
            body.artist ?? "",
        );
        return { song };
    }

    @UseGuards(JwtAuthGuard)
    @Delete("me/repertoire/:songUuid")
    async removeMyRepertoireSong(
        @Req() req: Request & { user: JwtPayload },
        @Param("songUuid") songUuid: string,
    ) {
        await this.singerService.removeRepertoireSong(req.user.sub, songUuid);
        return { message: "Música removida do repertório." };
    }
    @UseGuards(JwtAuthGuard)
    @Patch("me")
    async updateProfile(
        @Req() req: Request & { user: JwtPayload },
        @Body() body: { name?: string; desc?: string; genres?: string },
    ) {
        const singer = await this.singerService.updateSinger(req.user.sub, body);
        return { message: "Perfil atualizado com sucesso.", singer };
    }

}