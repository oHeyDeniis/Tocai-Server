import { Body, Controller, Post } from "@nestjs/common";
import { BarService } from "../bar/bar.service.js";
import { AuthService } from "./auth.service.js";
import { SingerService } from "../singer/singer.service.js";

@Controller("auth")
export class AuthController {
    constructor(
        private readonly barService: BarService,
        private readonly singerService: SingerService,
        private readonly authService: AuthService,
    ) {

    }
    // auth.controller.ts
    @Post('login')
    async login(@Body() body: { email: string; password: string }) {
        console.log(body);
        return this.authService.loginUnified(body.email, body.password);
    }
}