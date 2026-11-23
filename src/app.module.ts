// src/app.module.ts
import { Module, forwardRef } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseService } from './tocai/services/database.service.js';
import { BarController } from './tocai/bar/bar.controller.js';
import { BarService } from './tocai/bar/bar.service.js';
import { AuthModule } from './tocai/auth/auth.module.js';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [AppController, BarController],
  providers: [AppService, DatabaseService, BarService],
  exports: [DatabaseService, BarService],
})
export class AppModule {}