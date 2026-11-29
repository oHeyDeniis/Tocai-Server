import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import sqlite3 from 'sqlite3';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private db: sqlite3.Database;

  onModuleInit() {
    this.db = new sqlite3.Database('./database.sqlite', (err) => {
      if (err) {
        console.error('Erro ao conectar ao SQLite', err.message);
      } else {
        console.log('Conectado ao banco de dados SQLite com sucesso!');
        this.createTable();
      }
    });
  }

  // Fecha a conexão quando a aplicação for encerrada
  onModuleDestroy() {
    this.db.close();
  }

  async createTable() {
    await this.run(`PRAGMA foreign_keys = ON`);

    const sqlBar = `
      CREATE TABLE IF NOT EXISTS bar (
        uuid TEXT PRIMARY KEY NOT NULL,
        owner TEXT,
        name TEXT,
        cnpj TEXT,
        address TEXT,
        email TEXT UNIQUE,
        password TEXT,
        latitude REAL,
        longitude REAL
      )
    `;

    const sqlSinger = `
      CREATE TABLE IF NOT EXISTS singer (
        uuid TEXT PRIMARY KEY NOT NULL,
        name TEXT,
        cpf TEXT,
        desc TEXT,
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
        bar_uuid TEXT NOT NULL,
        singer_uuid TEXT NOT NULL,
        date DATE,
        mode TEXT,
        hype_limit TEXT,
        email TEXT,
        code TEXT,
        FOREIGN KEY (bar_uuid) REFERENCES bar(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (singer_uuid) REFERENCES singer(uuid) ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `;

    const sqlRepertoire = `
      CREATE TABLE IF NOT EXISTS singer_repertoire (
        uuid TEXT PRIMARY KEY NOT NULL,
        singer_uuid TEXT NOT NULL,
        title TEXT NOT NULL,
        artist TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (singer_uuid) REFERENCES singer(uuid) ON DELETE CASCADE ON UPDATE CASCADE
      )
    `;

    const sqlSongRequests = `
      CREATE TABLE IF NOT EXISTS show_song_requests (
        uuid TEXT PRIMARY KEY NOT NULL,
        show_uuid TEXT NOT NULL,
        requester_id TEXT NOT NULL,
        title TEXT NOT NULL,
        artist TEXT NOT NULL DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (show_uuid) REFERENCES bar_shows(uuid) ON DELETE CASCADE ON UPDATE CASCADE
      )
    `;

    const sqlRequestHypes = `
      CREATE TABLE IF NOT EXISTS show_request_hypes (
        uuid TEXT PRIMARY KEY NOT NULL,
        request_uuid TEXT NOT NULL,
        show_uuid TEXT NOT NULL,
        client_uuid TEXT NOT NULL,
        UNIQUE(request_uuid, client_uuid),
        FOREIGN KEY (request_uuid) REFERENCES show_song_requests(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (show_uuid) REFERENCES bar_shows(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (client_uuid) REFERENCES client(uuid) ON DELETE CASCADE ON UPDATE CASCADE
      )
    `;

    await this.run(sqlBar);
    await this.run(sqlSinger);
    await this.run(sqlClient);
    await this.run(sqlBarShows);
    await this.run(sqlRepertoire);
    await this.run(sqlSongRequests);
    await this.run(sqlRequestHypes);
  }
  async createTableOLD() {
    await this.db.run(`PRAGMA foreign_keys = ON`);

    const sqlBar = `
                CREATE TABLE IF NOT EXISTS bar (
                    uuid TEXT PRIMARY KEY NOT NULL,
                    owner TEXT,
                    name TEXT,
                    cnpj TEXT,
                    address TEXT,
                    email TEXT UNIQUE,
                    password TEXT,
                    latitude REAL,
                    longitude REAL
                )
            `;

    const sqlSinger = `
                CREATE TABLE IF NOT EXISTS singer (
                    uuid TEXT PRIMARY KEY NOT NULL,
                    name TEXT,
                    cpf TEXT,
                    desc TEXT,
                    password TEXT,
                    email TEXT UNIQUE
                )
            `;

    const sqlBarShows = `
                CREATE TABLE IF NOT EXISTS bar_shows (
                    uuid TEXT PRIMARY KEY NOT NULL,
                    is_finished BOOLEAN NOT NULL DEFAULT FALSE,
                    bar_uuid TEXT NOT NULL,
                    singer_uuid TEXT NOT NULL,
                    date DATE,
                    mode TEXT,
                    hype_limit TEXT,
                    email TEXT,
                    code TEXT,
                    FOREIGN KEY (bar_uuid) REFERENCES bar(uuid) ON DELETE CASCADE ON UPDATE CASCADE,
                    FOREIGN KEY (singer_uuid) REFERENCES singer(uuid) ON DELETE RESTRICT ON UPDATE CASCADE
                )
            `;

    const sqlRepertoire = `
  CREATE TABLE IF NOT EXISTS singer_repertoire (
    uuid TEXT PRIMARY KEY NOT NULL,
    singer_uuid TEXT NOT NULL,
    title TEXT NOT NULL,
    artist TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (singer_uuid) REFERENCES singer(uuid) ON DELETE CASCADE ON UPDATE CASCADE
  )
`;
    await this.run(sqlRepertoire);
    await this.db.run(sqlBar);
    await this.db.run(sqlSinger);
    await this.db.run(sqlBarShows);
  }


  all(sql: string, params: any[] = []): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }


  run(sql: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }
}