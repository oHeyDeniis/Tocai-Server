// src/app.module.ts
import { Module, forwardRef } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseService } from './tocai/services/database.service.js';
import { BarController } from './tocai/bar/bar.controller.js';
import { BarService } from './tocai/bar/bar.service.js';
import { AuthModule } from './tocai/auth/auth.module.js';
import { SingerController } from './tocai/singer/singer.controller.js';
import { SingerService } from './tocai/singer/singer.service.js';
import { ClientController } from './tocai/client/client.controller.js';
import { ClientService } from './tocai/client/client.service.js';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [AppController, BarController, SingerController, ClientController],
  providers: [AppService, DatabaseService, BarService, SingerService, ClientService],
  exports: [DatabaseService, BarService, SingerService, ClientService],
})
export class AppModule {}