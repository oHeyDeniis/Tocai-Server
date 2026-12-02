import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";

export type UserRole = "bar" | "singer" | "client";

export interface JwtPayload {
    sub: string;
    email: string;
    role: UserRole;
}

export interface AuthenticatedRequest extends Request {
    user: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) { }

    /**
     * Valida o token Bearer JWT e anexa o payload decodificado em request.user.
     */
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const token = this.extractBearerToken(request);

        if (!token) {
            throw new UnauthorizedException("Token não informado.");
        }

        try {
            const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
            request.user = payload;
            return true;
        } catch {
            throw new UnauthorizedException("Token inválido ou expirado.");
        }
    }

    /**
     * Extrai o token do cabeçalho Authorization no formato "Bearer <token>".
     */
    private extractBearerToken(request: Request): string | null {
        const authHeader = request.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        return authHeader.slice(7).trim();
    }
}