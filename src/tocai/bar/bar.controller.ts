import {
    Controller,
    Post,
    Get,
    Param,
    Body,
    ConflictException,
    Req,
    UseGuards,
    Query,
    Patch,
} from "@nestjs/common";
import { Request } from "express";
import { BarService } from "./bar.service.js";
import { JwtAuthGuard, JwtPayload } from "../auth/jwt-auth.guard.js";
import type { RegisterShowInput } from "./types/bar.types.js";
import { AuthService } from "../auth/auth.service.js";

@Controller("bar")
export class BarController {
    constructor(
        private readonly barService: BarService,
        private readonly authService: AuthService,
    ) { }

    @UseGuards(JwtAuthGuard)
    @Post("register-show")
    async registerShow(
        @Req() req: Request & { user: JwtPayload },
        @Body() body: RegisterShowInput,
    ) {
        const show = await this.barService.registerShow(req.user.sub, body);
        return {
            message: "Show cadastrado com sucesso.",
            show,
        };
    }

    @UseGuards(JwtAuthGuard)
    @Get("show/:uuid")
    async getShow(
        @Req() req: Request & { user: JwtPayload },
        @Param("uuid") uuid: string,
    ) {
        const show = await this.barService.getShow(uuid, req.user.sub);
        return { show };
    }
    @UseGuards(JwtAuthGuard)
    @Get("shows")
    async getShows(
        @Req() req: Request & { user: JwtPayload },
        @Query("singerUuid") singerUuid?: string,
        @Query("date") date?: string,
    ) {
        const shows = await this.barService.getShows(req.user.sub, {
            singerUuid,
            date,
        });
        return { shows };
    }
    @Post("register")
    async register(@Body() req: {
        name: string;
        owner: string;
        cnpj: string;
        address: string;
        latitude: number;
        longitude: number;
        password: string;
        email: string;
    }) {
        if (await this.barService.hasBarWithEmail(req.email)) {
            throw new ConflictException("Bar com este email já existe.");
        }

        await this.barService.registerBar(req);

        // Já autentica e retorna { message, access_token, bar }
        const authData = await this.authService.loginBar(req.email, req.password);

        return {
            ...authData,
            message: "Bar registrado com sucesso.",
        };
    }
    @Post("registerOLD")
    async registerOLD(@Body() req: {
        name: string;
        owner: string;
        cnpj: string;
        address: string;
        latitude: number;
        longitude: number;
        password: string;
        email: string;
    }) {
        if (await this.barService.hasBarWithEmail(req.email)) {
            throw new ConflictException("Bar com este email já existe.");
        }

        await this.barService.registerBar(req);
        return { message: "Bar registrado com sucesso." };
    }

    @Post("login")
    async login(@Body() req: { email: string; password: string }) {
        console.log(req);
        return this.authService.loginBar(req.email, req.password);
    }
    @UseGuards(JwtAuthGuard)
    @Get("me")
    async getMyBar(@Req() req: Request & { user: JwtPayload }) {
        const bar = await this.barService.getBarByUuid(req.user.sub);
        return { bar };
    }

    @UseGuards(JwtAuthGuard)
    @Patch("me")
    async updateMyBar(
        @Req() req: Request & { user: JwtPayload },
        @Body()
        body: {
            name?: string;
            owner?: string;
            cnpj?: string;
            address?: string;
            latitude?: number;
            longitude?: number;
        },
    ) {
        const bar = await this.barService.updateBar(req.user.sub, body);
        return { message: "Perfil atualizado com sucesso.", bar };
    }
    @UseGuards(JwtAuthGuard)
    @Patch("show/:uuid/status")
    async updateShowStatus(
        @Req() req: Request & { user: JwtPayload },
        @Param("uuid") uuid: string,
        @Body() body: { is_finished: boolean },
    ) {
        const show = await this.barService.updateShowStatus(
            uuid,
            req.user.sub,
            Boolean(body?.is_finished),
        );
        return { show };
    }
}