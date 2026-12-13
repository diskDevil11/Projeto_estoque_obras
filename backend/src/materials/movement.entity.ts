import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

/** Histórico/auditoria (RF01). TODO: criptografar `descricao` com AES-256-GCM (RNF). */
@Entity()
export class Movement {
  @PrimaryGeneratedColumn() id: number;
  @Column() materialCod: string;
  @Column() usuarioId: string;
  @Column() descricao: string;
  @CreateDateColumn() criadoEm: Date;
}
