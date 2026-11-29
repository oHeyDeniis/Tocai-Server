import { Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "crypto";
import { DatabaseService } from "../services/database.service.js";
import {
    RegisterSingerInput,
    SafeSinger,
    Singer,
} from "./types/singer.types.js";

@Injectable()
export class SingerService {
    constructor(private readonly db: DatabaseService) { }

  
    async registerSinger(data: RegisterSingerInput): Promise<SafeSinger> {
        const uuid = this.generateUUID();
        const desc = data.desc ?? "";

        const sql = `
      INSERT INTO singer (uuid, name, cpf, desc, password, email)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

        await this.db.run(sql, [
            uuid,
            data.name,
            data.cpf,
            desc,
            data.password,
            data.email,
        ]);

        return {
            uuid,
            name: data.name,
            cpf: data.cpf,
            desc,
            email: data.email,
        };
    }

    async getSingerByEmail(email: string): Promise<Singer | undefined> {
        const sql = "SELECT * FROM singer WHERE email = ?";
        const result = await this.db.all(sql, [email]);
        return result[0] as Singer | undefined;
    }

    async getSingerByUuid(uuid: string): Promise<SafeSinger> {
        const sql =
            "SELECT uuid, name, cpf, desc, email FROM singer WHERE uuid = ?";
        const result = await this.db.all(sql, [uuid]);

        if (!result || result.length === 0) {
            throw new NotFoundException("Cantor não encontrado.");
        }

        return result[0] as SafeSinger;
    }

    async hasSingerWithEmail(email: string): Promise<boolean> {
        const sql = "SELECT COUNT(*) as count FROM singer WHERE email = ?";
        const result = await this.db.all(sql, [email]);
        return Number(result[0]?.count ?? 0) > 0;
    }

    async hasSingerWithCpf(cpf: string): Promise<boolean> {
        const sql = "SELECT COUNT(*) as count FROM singer WHERE cpf = ?";
        const result = await this.db.all(sql, [cpf]);
        return Number(result[0]?.count ?? 0) > 0;
    }

    async validateSinger(
        email: string,
        password: string,
    ): Promise<SafeSinger | null> {
        const singer = await this.getSingerByEmail(email);
        if (!singer || singer.password !== password) {
            return null;
        }

        const { password: _, ...safeSinger } = singer;
        return safeSinger;
    }

    async getSingerShows(singerUuid: string): Promise<any[]> {
        await this.getSingerByUuid(singerUuid);

        const sql = `
      SELECT bs.*, b.name AS bar_name, b.address AS bar_address
      FROM bar_shows bs
      INNER JOIN bar b ON b.uuid = bs.bar_uuid
      WHERE bs.singer_uuid = ?
      ORDER BY bs.date DESC
    `;

        const rows = await this.db.all(sql, [singerUuid]);
        return rows ?? [];
    }
    async listSingers(): Promise<SafeSinger[]> {
        const sql = "SELECT uuid, name, cpf, desc, email FROM singer ORDER BY name ASC";
        const rows = await this.db.all(sql);
        return (rows ?? []) as SafeSinger[];
    }
    async getRepertoire(singerUuid: string): Promise<Array<{ uuid: string; title: string; artist: string }>> {
        await this.getSingerByUuid(singerUuid);
        const rows = await this.db.all(
            "SELECT uuid, title, artist FROM singer_repertoire WHERE singer_uuid = ? ORDER BY rowid DESC",
            [singerUuid],
        );
        return (rows ?? []) as Array<{ uuid: string; title: string; artist: string }>;
    }

    async addRepertoireSong(
        singerUuid: string,
        title: string,
        artist: string,
    ): Promise<{ uuid: string; title: string; artist: string }> {
        await this.getSingerByUuid(singerUuid);
        const uuid = this.generateUUID();
        const cleanArtist = artist ?? "";

        await this.db.run(
            "INSERT INTO singer_repertoire (uuid, singer_uuid, title, artist) VALUES (?, ?, ?, ?)",
            [uuid, singerUuid, title, cleanArtist],
        );

        return { uuid, title, artist: cleanArtist };
    }

    async removeRepertoireSong(singerUuid: string, songUuid: string): Promise<void> {
        const result = await this.db.run(
            "DELETE FROM singer_repertoire WHERE uuid = ? AND singer_uuid = ?",
            [songUuid, singerUuid],
        );
        if (!result || Number(result.changes ?? 0) === 0) {
            throw new NotFoundException("Música não encontrada no repertório.");
        }
    }
    async updateSinger(
        uuid: string,
        data: { name?: string; desc?: string; genres?: string },
    ): Promise<SafeSinger> {
        const current = await this.getSingerByUuid(uuid);

        const nextName = data.name ?? current.name;
        const nextDesc = data.desc ?? current.desc ?? "";

        await this.db.run(
            "UPDATE singer SET name = ?, desc = ? WHERE uuid = ?",
            [nextName, nextDesc, uuid],
        );

        const updated = await this.getSingerByUuid(uuid);
        return {
            ...updated,
            ...(data.genres !== undefined ? { genres: data.genres } : {}),
        } as SafeSinger;
    }
    generateUUID(): string {
        return randomUUID();
    }
}