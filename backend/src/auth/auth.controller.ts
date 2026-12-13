import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Param, Patch, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { Role, User } from '../users/user.entity';
import { Roles, RolesGuard } from './roles';

class RegisterDto {
  @Matches(/^\d{11}$/, { message: 'CPF deve ter 11 números' }) cpf: string;
  @IsString() @MinLength(2) nome: string;
  @IsEnum(Role) funcao: Role;
  @MinLength(8, { message: 'Senha deve ter ao menos 8 caracteres' }) senha: string;
}
class LoginDto { @IsString() cpf: string; @IsString() senha: string; }
class UpdateMeDto {
  @IsOptional() @IsString() @MinLength(2) nome?: string;
  @IsOptional() @IsString() senhaAtual?: string;
  @IsOptional() @MinLength(8, { message: 'Nova senha deve ter ao menos 8 caracteres' }) novaSenha?: string;
}

@Controller('auth')
export class AuthController {
  constructor(@InjectRepository(User) private users: Repository<User>, private jwt: JwtService) {}

  /** RF03: cadastro. O primeiro usuário do sistema vira Administrativo já confirmado; os demais aguardam confirmação. */
  @Post('register')
  async register(@Body() d: RegisterDto) {
    if (await this.users.findOne({ where: { cpf: d.cpf } })) throw new ConflictException('CPF já cadastrado');
    const primeiro = (await this.users.count()) === 0;
    const u = await this.users.save(this.users.create({
      cpf: d.cpf, nome: d.nome, senhaHash: await argon2.hash(d.senha),
      funcao: primeiro ? Role.ADMINISTRATIVO : d.funcao,
      confirmado: primeiro,
    }));
    return { id: u.id, confirmado: u.confirmado, funcao: u.funcao };
  }

  @Post('login')
  async login(@Body() d: LoginDto) {
    const u = await this.users.findOne({ where: { cpf: d.cpf } });
    if (!u || !(await argon2.verify(u.senhaHash, d.senha))) throw new UnauthorizedException('CPF ou senha incorretos');
    if (!u.confirmado) throw new ForbiddenException('Função ainda não confirmada pelo administrativo');
    return { token: this.jwt.sign({ sub: u.id, nome: u.nome, funcao: u.funcao }) };
  }

  // ---- Perfil do próprio usuário ----
  @Get('me') @UseGuards(RolesGuard)
  async me(@Req() req) {
    const u = await this.users.findOneByOrFail({ id: req.user.sub });
    return { id: u.id, nome: u.nome, cpf: u.cpf, funcao: u.funcao };
  }

  @Patch('me') @UseGuards(RolesGuard)
  async updateMe(@Req() req, @Body() d: UpdateMeDto) {
    const u = await this.users.findOneByOrFail({ id: req.user.sub });
    if (d.nome) u.nome = d.nome;
    if (d.novaSenha) {
      if (!d.senhaAtual || !(await argon2.verify(u.senhaHash, d.senhaAtual))) throw new BadRequestException('Senha atual incorreta');
      u.senhaHash = await argon2.hash(d.novaSenha);
    }
    await this.users.save(u);
    return { nome: u.nome };
  }

  // ---- Gestão de usuários (somente Administrativo; RE01 / LGPD) ----
  @Get('users') @UseGuards(RolesGuard) @Roles(Role.ADMINISTRATIVO)
  listUsers() {
    return this.users.find({ select: ['id', 'nome', 'cpf', 'funcao', 'confirmado'], order: { nome: 'ASC' } });
  }

  @Patch('confirm/:id') @UseGuards(RolesGuard) @Roles(Role.ADMINISTRATIVO)
  async confirm(@Param('id') id: string) { await this.users.update(id, { confirmado: true }); return { ok: true }; }
}
