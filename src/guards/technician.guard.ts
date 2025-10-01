import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Observable } from 'rxjs';
import { UserRole } from '../entities/user.entity';

@Injectable()
export class TechnicianGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new HttpException('User not authenticated', HttpStatus.UNAUTHORIZED);
    }

    if (user.role !== UserRole.TECHNICIAN) {
      throw new HttpException(
        'Access denied. Technician role required.',
        HttpStatus.FORBIDDEN
      );
    }

    return true;
  }
}