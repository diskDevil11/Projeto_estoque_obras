import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity()
export class Material {
  // RN01/RN03: código único e imutável (update: false)
  @PrimaryColumn({ update: false }) cod: string;
  @Column() nome: string;
  @Column() categoria: string;
  @Column({ default: 0 }) quantidade: number;
  @Column({ default: 0 }) estoqueMinimo: number;
  @Column({ default: 0 }) estoqueMaximo: number;
  @Column({ type: 'date', nullable: true }) previsaoEntrega: string | null;
  @Column({ default: false }) solicitado: boolean;
  @Column({ type: 'numeric', default: 0 }) gastoTotal: number; // RN02
  @Column({ default: true }) ativo: boolean; // exclusão lógica: o código nunca é reutilizado (RN01)
}
