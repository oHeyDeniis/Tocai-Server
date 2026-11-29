import { forwardRef, Module } from '@nestjs/common';
import { ClientController } from './client.controller.js';
import { ClientService } from './client.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseService } from '../services/database.service.js';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [ClientController],
  providers: [ClientService, DatabaseService],
  exports: [ClientService],
})
export class ClientModule {}