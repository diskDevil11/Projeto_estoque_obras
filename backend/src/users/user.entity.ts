import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

export enum Role { ALMOXARIFADO = 'ALMOXARIFADO', ENGENHARIA = 'ENGENHARIA', ADMINISTRATIVO = 'ADMINISTRATIVO' }

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) cpf: string;          // RE01 (LGPD): expor só para o admin
  @Column() nome: string;
  @Column({ type: 'enum', enum: Role }) funcao: Role;
  @Column({ default: false }) confirmado: boolean; // RF03: função confirmada pelo administrativo
  @Column() senhaHash: string;
}
