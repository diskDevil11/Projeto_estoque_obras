import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../users/user.entity';

export const Roles = (...r: Role[]) => SetMetadata('roles', r);

/** Valida o token JWT e o perfil (RBAC). Sem @Roles: qualquer usuário autenticado. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    try { req.user = this.jwt.verify(token); } catch { return false; }
    const roles = this.reflector.get<Role[]>('roles', ctx.getHandler());
    return !roles || roles.includes(req.user.funcao);
  }
}
