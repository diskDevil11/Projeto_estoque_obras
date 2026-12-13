import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Role } from '../users/user.entity';
import { Roles, RolesGuard } from '../auth/roles';
import { Material } from './material.entity';
import { Movement } from './movement.entity';

class MovimentoDto { @IsInt() quantidade: number; @IsIn(['ENTRADA', 'SAIDA']) tipo: 'ENTRADA' | 'SAIDA'; }
class LimitesDto { @IsInt() @Min(0) minimo: number; @IsInt() maximo: number; }
class SolicitacaoDto { @IsBoolean() solicitado: boolean; @IsOptional() @IsDateString() previsaoEntrega?: string; }
class CriarDto {
  @IsString() @MinLength(2) nome: string;
  @IsString() @MinLength(2) categoria: string;
  @IsInt() @Min(0) quantidade: number;
  @IsInt() @Min(0) minimo: number;
  @IsInt() maximo: number;
}
class EditarDto {
  @IsOptional() @IsString() @MinLength(2) nome?: string;
  @IsOptional() @IsString() @MinLength(2) categoria?: string;
}

/** RF05: vermelho = crítico, amarelo = reposição sugerida, verde = normal/excesso. */
export const status = (m: Material) =>
  m.quantidade <= m.estoqueMinimo ? 'VERMELHO' : m.quantidade <= m.estoqueMinimo * 1.25 ? 'AMARELO' : 'VERDE';

@Controller('materials')
@UseGuards(RolesGuard)
export class MaterialsController {
  constructor(
    @InjectRepository(Material) private mats: Repository<Material>,
    @InjectRepository(Movement) private movs: Repository<Movement>,
  ) {}

  private log(cod: string, usuarioId: string, descricao: string) {
    return this.movs.save({ materialCod: cod, usuarioId, descricao });
  }

  @Get() async list() {
    return (await this.mats.find({ where: { ativo: true }, order: { cod: 'ASC' } })).map(m => ({ ...m, status: status(m) }));
  }

  @Get('history/30d') history() {
    const desde = new Date(Date.now() - 30 * 86400000);
    return this.movs.find({ where: { criadoEm: MoreThan(desde) }, order: { criadoEm: 'DESC' } });
  }

  // ---- CRUD ----
  /** Create: código gerado pelo sistema (RN01/RN03). */
  @Post() @Roles(Role.ENGENHARIA, Role.ADMINISTRATIVO)
  async criar(@Body() d: CriarDto, @Req() req) {
    if (d.maximo <= d.minimo) throw new BadRequestException('Máximo deve ser maior que o mínimo');
    const [ultimo] = await this.mats.find({ order: { cod: 'DESC' }, take: 1 }); // inclui inativos: código nunca é reaproveitado
    const n = ultimo ? parseInt(ultimo.cod.slice(4), 10) + 1 : 1;
    const cod = `MAT-${String(n).padStart(4, '0')}`;
    const m = await this.mats.save(this.mats.create({
      cod, nome: d.nome, categoria: d.categoria, quantidade: d.quantidade,
      estoqueMinimo: d.minimo, estoqueMaximo: d.maximo,
    }));
    await this.log(cod, req.user.sub, `Material cadastrado: ${d.nome}`);
    return { ...m, status: status(m) };
  }

  /** Update: só nome e categoria; o código não muda. */
  @Patch(':cod') @Roles(Role.ENGENHARIA, Role.ADMINISTRATIVO)
  async editar(@Param('cod') cod: string, @Body() d: EditarDto, @Req() req) {
    await this.mats.findOneByOrFail({ cod, ativo: true });
    const campos: Partial<Material> = {};
    if (d.nome) campos.nome = d.nome;
    if (d.categoria) campos.categoria = d.categoria;
    if (Object.keys(campos).length) await this.mats.update(cod, campos);
    await this.log(cod, req.user.sub, 'Dados do material editados');
    return { ok: true };
  }

  /** Delete lógico: o histórico continua apontando para o código. */
  @Delete(':cod') @Roles(Role.ADMINISTRATIVO)
  async excluir(@Param('cod') cod: string, @Req() req) {
    await this.mats.findOneByOrFail({ cod, ativo: true });
    await this.mats.update(cod, { ativo: false });
    await this.log(cod, req.user.sub, 'Material excluído');
    return { ok: true };
  }

  // ---- Fluxo principal ----
  @Post(':cod/movements') @Roles(Role.ALMOXARIFADO)
  async movimentar(@Param('cod') cod: string, @Body() d: MovimentoDto, @Req() req) {
    if (!(d.quantidade > 0)) throw new BadRequestException('Quantidade inválida');
    const m = await this.mats.findOneByOrFail({ cod, ativo: true });
    const delta = d.tipo === 'SAIDA' ? -d.quantidade : d.quantidade;
    if (m.quantidade + delta < 0) throw new BadRequestException('Estoque insuficiente');
    m.quantidade += delta;
    await this.mats.save(m);
    await this.log(cod, req.user.sub, `${d.tipo} de ${d.quantidade} un.`);
    return { ...m, status: status(m) };
  }

  @Patch(':cod/limits') @Roles(Role.ENGENHARIA)
  async limites(@Param('cod') cod: string, @Body() d: LimitesDto, @Req() req) {
    if (d.maximo <= d.minimo) throw new BadRequestException('Máximo deve ser maior que o mínimo');
    await this.mats.update(cod, { estoqueMinimo: d.minimo, estoqueMaximo: d.maximo });
    await this.log(cod, req.user.sub, `Mín/Máx: ${d.minimo}/${d.maximo}`);
    return { ok: true };
  }

  @Patch(':cod/request') @Roles(Role.ADMINISTRATIVO)
  async solicitar(@Param('cod') cod: string, @Body() d: SolicitacaoDto, @Req() req) {
    await this.mats.update(cod, { solicitado: d.solicitado, previsaoEntrega: d.previsaoEntrega ?? null });
    await this.log(cod, req.user.sub, `Solicitado: ${d.solicitado}`);
    return { ok: true };
  }
}
