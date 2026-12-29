import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { AppRole, ROLES } from '../constants/roles.constant';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

/**
 * Enforces role-based access control across all 10 Solar Planner roles.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AppRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser | undefined;
    if (!user) {
      throw new ForbiddenException('Authentication context missing');
    }

    // Super Admin always retains unrestricted staff access except explicit consumer-only endpoints
    if (user.role === ROLES.SUPER_ADMIN && !requiredRoles.includes(ROLES.CONSUMER)) {
      return true;
    }

    if (!requiredRoles.includes(user.role as AppRole)) {
      throw new ForbiddenException(`Role ${user.role} is not authorized for this resource`);
    }

    return true;
  }
}
