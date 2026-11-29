import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { Request, Response } from 'express';
import { AppModule } from './src/app.module.js';


const expressServer = express();
let cachedHandler: ((req: Request, res: Response) => void) | null = null;

async function getExpressHandler() {
  if (!cachedHandler) {
    const app = await NestFactory.create(
      AppModule,
      new ExpressAdapter(expressServer),
    );
    app.enableCors();
    await app.init();
    cachedHandler = expressServer;
  }
  return cachedHandler;
}

export default async function vercelHandler(req: Request, res: Response) {
  const handler = await getExpressHandler();
  return handler(req, res);
}