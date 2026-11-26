import { Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { randomUUID } from "crypto";
import { DatabaseService } from "../services/database.service.js";


@Injectable()
export class UserService implements OnModuleInit {
    constructor(private readonly db: DatabaseService) { }

    async onModuleInit() {
        await this.createTables();
    }

    async createTables(): Promise<void> {
        // Garante que foreign keys funcionem no SQLite (se for Postgres/MySQL, o banco já impõe por padrão)
        
    }

}