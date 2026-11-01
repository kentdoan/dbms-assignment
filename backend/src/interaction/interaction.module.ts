import { Module } from '@nestjs/common';
import { InteractionService } from './interaction.service.js';
import { InteractionController } from './interaction.controller.js';

@Module({
  controllers: [InteractionController],
  providers: [InteractionService],
  exports: [InteractionService],
})
export class InteractionModule {}
