import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  async onModuleInit() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('Variável de ambiente DATABASE_URL não configurada.');
    }

    this.pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
    });

    console.log('Conectado ao PostgreSQL (Supabase) com sucesso!');
    await this.createTable();
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
    }
  }

  /**
   * Converte placeholders '?' para '$1, $2...' compatíveis com PostgreSQL.
   */
  private toPgSql(sql: string): string {
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  }

  async createTable() {
    try {
      const sqlBar = `
        CREATE TABLE IF NOT EXISTS bar (
          uuid TEXT PRIMARY KEY NOT NULL,
          owner TEXT,
          name TEXT,
          cnpj TEXT,
          address TEXT,
          email TEXT UNIQUE,
          password TEXT,
          latitude DOUBLE PRECISION,
          longitude DOUBLE PRECISION
        )
      `;

      const sqlSinger = `
        CREATE TABLE IF NOT EXISTS singer (
          uuid TEXT PRIMARY KEY NOT NULL,
          name TEXT,
          cpf TEXT,
          "desc" TEXT,
          password TEXT,
          email TEXT UNIQUE
        )
      `;

      const sqlClient = `
        CREATE TABLE IF NOT EXISTS client (
          uuid TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          cpf TEXT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL
        )
      `;

      const sqlBarShows = `
        CREATE TABLE IF NOT EXISTS bar_shows (
          uuid TEXT PRIMARY KEY NOT NULL,
          is_finished BOOLEAN NOT NULL DEFAULT FALSE,
          bar_uuid TEXT NOT NULL REFERENCES bar(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
          singer_uuid TEXT NOT NULL REFERENCES singer(uuid) ON DELETE RESTRICT ON UPDATE CASCADE,
          date DATE,
          mode TEXT,
          hype_limit TEXT,
          email TEXT,
          code TEXT
        )
      `;

      const sqlRepertoire = `
        CREATE TABLE IF NOT EXISTS singer_repertoire (
          uuid TEXT PRIMARY KEY NOT NULL,
          singer_uuid TEXT NOT NULL REFERENCES singer(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
          title TEXT NOT NULL,
          artist TEXT NOT NULL DEFAULT ''
        )
      `;

      const sqlSongRequests = `
        CREATE TABLE IF NOT EXISTS show_song_requests (
          uuid TEXT PRIMARY KEY NOT NULL,
          show_uuid TEXT NOT NULL REFERENCES bar_shows(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
          requester_id TEXT NOT NULL,
          title TEXT NOT NULL,
          artist TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;

      const sqlRequestHypes = `
        CREATE TABLE IF NOT EXISTS show_request_hypes (
          uuid TEXT PRIMARY KEY NOT NULL,
          request_uuid TEXT NOT NULL REFERENCES show_song_requests(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
          show_uuid TEXT NOT NULL REFERENCES bar_shows(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
          client_uuid TEXT NOT NULL REFERENCES client(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
          UNIQUE(request_uuid, client_uuid)
        )
      `;

      await this.run(sqlBar);
      await this.run(sqlSinger);
      await this.run(sqlClient);
      await this.run(sqlBarShows);
      await this.run(sqlRepertoire);
      await this.run(sqlSongRequests);
      await this.run(sqlRequestHypes);

      console.log('Tabelas verificadas/criadas no PostgreSQL com sucesso!');
    } catch (error) {
      console.error('Erro ao criar tabelas no PostgreSQL:', error);
      throw error;
    }
  }

  async all(sql: string, params: any[] = []): Promise<any[]> {
    const result = await this.pool.query(this.toPgSql(sql), params);
    return result.rows;
  }

  async run(sql: string, params: any[] = []): Promise<{ changes: number }> {
    const result = await this.pool.query(this.toPgSql(sql), params);
    return { changes: result.rowCount ?? 0 };
  }
}