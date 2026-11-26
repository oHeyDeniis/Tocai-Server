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
} from "@nestjs/common";
import { Request } from "express";

import { JwtAuthGuard, JwtPayload } from "../auth/jwt-auth.guard.js";

import { AuthService } from "../auth/auth.service.js";

@Controller("user")
export class UserController{
    
}
