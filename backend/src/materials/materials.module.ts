import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Material } from './material.entity';
import { Movement } from './movement.entity';
import { MaterialsController } from './materials.controller';

@Module({ imports: [TypeOrmModule.forFeature([Material, Movement])], controllers: [MaterialsController] })
export class MaterialsModule {}
