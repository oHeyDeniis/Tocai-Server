import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";

export interface JwtPayload {
    sub: string;
    email: string;
    role: "bar" | "singer";
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<Request>();
        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedException("Token não informado.");
        }

        const token = authHeader.slice(7).trim();

        try {
            const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
            if (payload.role !== "bar") {
                throw new ForbiddenException("Acesso permitido apenas para bares.");
            }
            (request as Request & { user: JwtPayload }).user = payload;
            return true;
        } catch (err) {
            if (err instanceof ForbiddenException) {
                throw err;
            }
            throw new UnauthorizedException("Token inválido ou expirado.");
        }
    }
}