import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { DatabaseService } from "../services/database.service.js";

@Injectable()
export class ClientService {
    constructor(private readonly db: DatabaseService) { }

    // =========================================================================
    // 1. CONTA DO CLIENTE (CADASTRO, BUSCA E PERFIL)
    // =========================================================================

    async registerClient(data: {
        name: string;
        cpf?: string;
        email: string;
        password: string;
    }) {
        const normalizedEmail = data.email.trim().toLowerCase();
        const existing = await this.getClientByEmail(normalizedEmail);
        if (existing) {
            throw new ConflictException("Já existe uma conta cadastrada com este e-mail.");
        }

        const uuid = randomUUID();
        await this.db.run(
            `INSERT INTO client (uuid, name, cpf, email, password) VALUES (?, ?, ?, ?, ?)`,
            [uuid, data.name.trim(), data.cpf ?? "", normalizedEmail, data.password],
        );

        return { uuid, name: data.name.trim(), email: normalizedEmail };
    }

    async getClientByEmail(email: string) {
        const rows = await this.db.all(`SELECT * FROM client WHERE email = ?`, [
            email.trim().toLowerCase(),
        ]);
        return rows[0];
    }

    async validateClient(email: string, password: string) {
        const client = await this.getClientByEmail(email);
        if (!client || client.password !== password) {
            return null;
        }
        const { password: _, ...safeClient } = client;
        return safeClient;
    }

    async updateClientName(clientUuid: string, name: string) {
        await this.db.run(`UPDATE client SET name = ? WHERE uuid = ?`, [name.trim(), clientUuid]);
        const rows = await this.db.all(
            `SELECT uuid, name, email FROM client WHERE uuid = ?`,
            [clientUuid],
        );
        if (!rows[0]) {
            throw new NotFoundException("Cliente não encontrado.");
        }
        return rows[0];
    }

    // =========================================================================
    // 2. DADOS DO ESTABELECIMENTO, SHOW ATIVO E FILA DE MÚSICAS
    // =========================================================================

    async getBarDashboard(barUuid: string, requesterId?: string) {
        const bars = await this.db.all(
            `SELECT uuid, name, address, email, latitude, longitude FROM bar WHERE uuid = ?`,
            [barUuid],
        );
        const bar = bars[0];
        if (!bar) {
            throw new NotFoundException("Estabelecimento não encontrado.");
        }

        // Busca o show ativo (is_finished = false) mais recente deste bar
        const shows = await this.db.all(
            `SELECT bs.*, s.name AS singer_name, s.email AS singer_email
       FROM bar_shows bs
       INNER JOIN singer s ON s.uuid = bs.singer_uuid
       WHERE bs.bar_uuid = ? AND bs.is_finished = false
       ORDER BY bs.date ASC
       LIMIT 1`,
            [barUuid],
        );

        const activeShow = shows[0] ?? null;
        if (!activeShow) {
            return {
                bar,
                activeShow: null,
                repertoire: [],
                queue: [],
                usedHypes: 0,
            };
        }

        // Repertório do cantor deste show
        const repertoire = await this.db.all(
            `SELECT uuid, title, artist FROM singer_repertoire WHERE singer_uuid = ? ORDER BY title ASC`,
            [activeShow.singer_uuid],
        );

        // Fila de pedidos com contagem de hypes e flag indicando se o usuário atual já deu hype
        const queue = await this.db.all(
            `SELECT
         r.uuid,
         r.requester_id,
         r.title,
         r.artist,
         r.created_at,
         COUNT(h.uuid)::int AS hype_count,
         BOOL_OR(h.client_uuid = ?) AS user_hyped
       FROM show_song_requests r
       LEFT JOIN show_request_hypes h ON h.request_uuid = r.uuid
       WHERE r.show_uuid = ?
       GROUP BY r.uuid, r.requester_id, r.title, r.artist, r.created_at
       ORDER BY hype_count DESC, r.created_at ASC`,
            [requesterId ?? "", activeShow.uuid],
        );

        // Quantos hypes este cliente já gastou neste show
        let usedHypes = 0;
        if (requesterId) {
            const countRows = await this.db.all(
                `SELECT COUNT(*)::int AS total FROM show_request_hypes WHERE show_uuid = ? AND client_uuid = ?`,
                [activeShow.uuid, requesterId],
            );
            usedHypes = Number(countRows[0]?.total ?? 0);
        }

        return {
            bar,
            activeShow: {
                ...activeShow,
                is_finished: Boolean(activeShow.is_finished),
                hype_limit: Number(activeShow.hype_limit || 2),
            },
            repertoire,
            queue: queue.map((item) => ({
                ...item,
                hype_count: Number(item.hype_count ?? 0),
                user_hyped: Boolean(item.user_hyped),
            })),
            usedHypes,
        };
    }

    async getBarHistory(barUuid: string) {
        const shows = await this.db.all(
            `SELECT bs.*, s.name AS singer_name, b.name AS bar_name, b.address AS bar_address
       FROM bar_shows bs
       INNER JOIN singer s ON s.uuid = bs.singer_uuid
       INNER JOIN bar b ON b.uuid = bs.bar_uuid
       WHERE bs.bar_uuid = ? AND bs.is_finished = true
       ORDER BY bs.date DESC`,
            [barUuid],
        );

        return {
            shows: (shows ?? []).map((show) => ({
                ...show,
                is_finished: Boolean(show.is_finished),
            })),
        };
    }

    // =========================================================================
    // 3. VALIDAÇÃO DE PRESENÇA (CÓDIGO DO SHOW OU GPS)
    // =========================================================================

    async verifyPresence(
        barUuid: string,
        payload: { code?: string; latitude?: number; longitude?: number },
    ) {
        const bars = await this.db.all(
            `SELECT uuid, latitude, longitude FROM bar WHERE uuid = ?`,
            [barUuid],
        );
        const bar = bars[0];
        if (!bar) {
            throw new NotFoundException("Estabelecimento não encontrado.");
        }

        // Validação por código da apresentação ativa
        if (payload.code && payload.code.trim().length > 0) {
            const shows = await this.db.all(
                `SELECT uuid FROM bar_shows WHERE bar_uuid = ? AND is_finished = false AND UPPER(code) = UPPER(?)`,
                [barUuid, payload.code.trim()],
            );
            if (shows.length === 0) {
                throw new BadRequestException("Código inválido para a apresentação atual.");
            }
            return { confirmed: true, method: "code" };
        }

        // Validação por geolocalização (raio de 200m)
        if (payload.latitude !== undefined && payload.longitude !== undefined) {
            if (!bar.latitude || !bar.longitude) {
                throw new BadRequestException(
                    "Este bar ainda não possui coordenadas cadastradas. Use o código.",
                );
            }

            const distanceMeters = this.calculateDistanceMeters(
                payload.latitude,
                payload.longitude,
                Number(bar.latitude),
                Number(bar.longitude),
            );

            if (distanceMeters > 200) {
                throw new BadRequestException(
                    `Você parece estar longe do bar (${Math.round(distanceMeters)} m).`,
                );
            }

            return {
                confirmed: true,
                method: "location",
                distanceMeters: Math.round(distanceMeters),
            };
        }

        throw new BadRequestException("Informe o código ou a localização.");
    }

    private calculateDistanceMeters(
        lat1: number,
        lon1: number,
        lat2: number,
        lon2: number,
    ): number {
        const toRad = (deg: number) => (deg * Math.PI) / 180;
        const earthRadiusMeters = 6371000;
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        return earthRadiusMeters * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }

    // =========================================================================
    // 4. PEDIDOS DE MÚSICA E HYPES
    // =========================================================================

    async addSongRequest(
        showUuid: string,
        data: { requesterId: string; title: string; artist?: string },
    ) {
        const cleanTitle = data.title.trim();
        const cleanArtist = (data.artist ?? "").trim();

        // Impede duplicar a mesma música na fila do mesmo show
        const duplicates = await this.db.all(
            `SELECT uuid FROM show_song_requests
       WHERE show_uuid = ? AND LOWER(title) = LOWER(?) AND LOWER(artist) = LOWER(?)`,
            [showUuid, cleanTitle, cleanArtist],
        );

        if (duplicates.length > 0) {
            throw new ConflictException("Essa música já está na fila. Dê um hype nela!");
        }

        const uuid = randomUUID();
        await this.db.run(
            `INSERT INTO show_song_requests (uuid, show_uuid, requester_id, title, artist)
       VALUES (?, ?, ?, ?, ?)`,
            [uuid, showUuid, data.requesterId, cleanTitle, cleanArtist],
        );

        return {
            uuid,
            show_uuid: showUuid,
            title: cleanTitle,
            artist: cleanArtist,
        };
    }

    async cancelSongRequest(showUuid: string, requestUuid: string, requesterId: string) {
        const result = await this.db.run(
            `DELETE FROM show_song_requests WHERE uuid = ? AND show_uuid = ? AND requester_id = ?`,
            [requestUuid, showUuid, requesterId],
        );

        if (!result || Number(result.changes ?? 0) === 0) {
            throw new NotFoundException("Pedido não encontrado ou não pertence a você.");
        }

        return { message: "Pedido cancelado." };
    }

    async hypeSongRequest(showUuid: string, requestUuid: string, clientUuid: string) {
        const shows = await this.db.all(
            `SELECT hype_limit FROM bar_shows WHERE uuid = ? AND is_finished = false`,
            [showUuid],
        );
        if (!shows[0]) {
            throw new NotFoundException("Apresentação não encontrada ou já encerrada.");
        }

        const limit = Number(shows[0].hype_limit || 2);

        // Verifica se o cliente já deu hype nesta música
        const alreadyHyped = await this.db.all(
            `SELECT uuid FROM show_request_hypes WHERE request_uuid = ? AND client_uuid = ?`,
            [requestUuid, clientUuid],
        );
        if (alreadyHyped.length > 0) {
            throw new ConflictException("Você já deu hype nessa música.");
        }

        // Verifica saldo de hypes do cliente neste show
        const usedRows = await this.db.all(
            `SELECT COUNT(*)::int AS total FROM show_request_hypes WHERE show_uuid = ? AND client_uuid = ?`,
            [showUuid, clientUuid],
        );
        if (Number(usedRows[0]?.total ?? 0) >= limit) {
            throw new BadRequestException(`Você usou todos os seus hypes (${limit}).`);
        }

        await this.db.run(
            `INSERT INTO show_request_hypes (uuid, request_uuid, show_uuid, client_uuid)
       VALUES (?, ?, ?, ?)`,
            [randomUUID(), requestUuid, showUuid, clientUuid],
        );

        return { message: "Hype registrado!" };
    }
}