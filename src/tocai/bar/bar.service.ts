import { Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { randomUUID } from "crypto";
import { DatabaseService } from "../services/database.service.js";
import { Bar, BarShow, RegisterShowInput } from "./types/bar.types.js";

@Injectable()
export class BarService implements OnModuleInit {
    constructor(private readonly db: DatabaseService) { }

    async onModuleInit() {
        await this.createTables();
    }

    async createTables(): Promise<void> {
        // As tabelas são centralizadas no DatabaseService
    }

    // =========================================================================
    // 1. CADASTRO E CONSULTA DE BARES
    // =========================================================================

    async registerBar(data: {
        name: string;
        owner: string;
        cnpj: string;
        address: string;
        latitude: number;
        longitude: number;
        password: string;
        email: string;
    }): Promise<void> {
        const sql = `
            INSERT INTO bar (uuid, owner, name, cnpj, address, latitude, longitude, password, email)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await this.db.run(sql, [
            this.generateUuid(),
            data.owner.trim(),
            data.name.trim(),
            data.cnpj.trim(),
            data.address.trim(),
            data.latitude,
            data.longitude,
            data.password,
            data.email.trim().toLowerCase(),
        ]);
    }

    async getBarByEmail(email: string): Promise<Bar | undefined> {
        const sql = "SELECT * FROM bar WHERE email = ?";
        const result = await this.db.all(sql, [email.trim().toLowerCase()]);
        return result[0] as Bar | undefined;
    }

    async getBarByUuid(uuid: string): Promise<Omit<Bar, "password">> {
        const sql = `
            SELECT uuid, owner, name, cnpj, address, email, latitude, longitude
            FROM bar
            WHERE uuid = ?
        `;
        const rows = await this.db.all(sql, [uuid]);

        if (!rows || rows.length === 0) {
            throw new NotFoundException("Bar não encontrado.");
        }

        return rows[0] as Omit<Bar, "password">;
    }

    async hasBarWithEmail(email: string): Promise<boolean> {
        const sql = "SELECT COUNT(*) AS count FROM bar WHERE email = ?";
        const result = await this.db.all(sql, [email.trim().toLowerCase()]);
        return Number(result[0]?.count ?? 0) > 0;
    }

    async updateBar(
        uuid: string,
        data: {
            name?: string;
            owner?: string;
            cnpj?: string;
            address?: string;
            latitude?: number;
            longitude?: number;
        },
    ): Promise<Omit<Bar, "password">> {
        const current = await this.getBarByUuid(uuid);

        const nextName = data.name ?? current.name;
        const nextOwner = data.owner ?? current.owner;
        const nextCnpj = data.cnpj ?? current.cnpj;
        const nextAddress = data.address ?? current.address;
        const nextLatitude = data.latitude ?? current.latitude;
        const nextLongitude = data.longitude ?? current.longitude;

        const sql = `
            UPDATE bar
            SET name = ?, owner = ?, cnpj = ?, address = ?, latitude = ?, longitude = ?
            WHERE uuid = ?
        `;

        await this.db.run(sql, [
            nextName,
            nextOwner,
            nextCnpj,
            nextAddress,
            nextLatitude,
            nextLongitude,
            uuid,
        ]);

        return this.getBarByUuid(uuid);
    }

    // =========================================================================
    // 2. GESTÃO DE SHOWS DO BAR
    // =========================================================================

    async registerShow(barUuid: string, data: RegisterShowInput): Promise<BarShow> {
        const singerExists = await this.db.all(
            "SELECT uuid FROM singer WHERE uuid = ?",
            [data.singer_uuid],
        );

        if (!singerExists || singerExists.length === 0) {
            throw new NotFoundException("Cantor não encontrado.");
        }

        const uuid = this.generateUuid();
        const show: BarShow = {
            uuid,
            is_finished: false,
            bar_uuid: barUuid,
            singer_uuid: data.singer_uuid,
            date: data.date,
            mode: data.mode,
            hype_limit: data.hype_limit,
            email: data.email ?? "",
            code: data.code ?? "",
        };

        const sql = `
            INSERT INTO bar_shows (uuid, is_finished, bar_uuid, singer_uuid, date, mode, hype_limit, email, code)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await this.db.run(sql, [
            show.uuid,
            show.is_finished,
            show.bar_uuid,
            show.singer_uuid,
            show.date,
            show.mode,
            show.hype_limit,
            show.email,
            show.code,
        ]);

        return show;
    }

    async getShow(showUuid: string, barUuid?: string): Promise<BarShow> {
        const sql = barUuid
            ? "SELECT * FROM bar_shows WHERE uuid = ? AND bar_uuid = ?"
            : "SELECT * FROM bar_shows WHERE uuid = ?";
        const params = barUuid ? [showUuid, barUuid] : [showUuid];

        const rows = await this.db.all(sql, params);
        if (!rows || rows.length === 0) {
            throw new NotFoundException("Show não encontrado.");
        }

        const show = rows[0] as BarShow;
        return {
            ...show,
            is_finished: Boolean(show.is_finished),
        };
    }

    async getShows(
        barUuid: string,
        filters?: { singerUuid?: string; date?: string },
    ): Promise<BarShow[]> {
        let sql = "SELECT * FROM bar_shows WHERE bar_uuid = ?";
        const params: unknown[] = [barUuid];

        if (filters?.singerUuid) {
            sql += " AND singer_uuid = ?";
            params.push(filters.singerUuid);
        }

        if (filters?.date) {
            sql += " AND date = ?";
            params.push(filters.date);
        }

        sql += " ORDER BY date DESC";

        const rows = await this.db.all(sql, params);
        return (rows ?? []).map((row) => ({
            ...(row as BarShow),
            is_finished: Boolean((row as BarShow).is_finished),
        }));
    }

    async updateShowStatus(
        showUuid: string,
        barUuid: string,
        isFinished: boolean,
    ): Promise<BarShow> {
        const show = await this.getShow(showUuid, barUuid);

        // No PostgreSQL, is_finished é BOOLEAN (true/false)
        await this.db.run(
            "UPDATE bar_shows SET is_finished = ? WHERE uuid = ? AND bar_uuid = ?",
            [Boolean(isFinished), showUuid, barUuid],
        );

        return {
            ...show,
            is_finished: Boolean(isFinished),
        };
    }

    // =========================================================================
    // 3. UTILITÁRIOS
    // =========================================================================

    private generateUuid(): string {
        return randomUUID();
    }
}