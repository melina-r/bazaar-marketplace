import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { getFirebaseAuth } from '../auth/firebase/firebase-admin';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateAdminUserRequestDto, CreateAdminUserResponseDto } from './dto';

@ApiTags('Admin')
@ApiBearerAuth('firebase')
@Controller('api/admin')
@UseGuards(FirebaseAuthGuard, RolesGuard)
export class AdminController {
  // TODO(provisional): este endpoint existe sólo para que el backoffice valide tras el
  // login de Firebase que el gateway lo acepta (204) o lo rechaza (403 + revoca refresh
  // token) según su rol.
  // Reemplazarlo por el endpoint "home" del panel (p. ej. listado
  // inicial de usuarios o productos) cuando se defina, evitando este round-trip extra.
  @Get('authenticate')
  @HttpCode(204)
  @Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
  @ApiOperation({
    summary:
      'Verifica que el usuario autenticado puede acceder al backoffice (provisional, ver TODO).',
  })
  @ApiNoContentResponse({ description: 'Sesión válida para el backoffice.' })
  @ApiForbiddenResponse({ description: 'Usuario sin rol admin/superadmin; sesión revocada.' })
  checkSession(): void {
    // Sin cuerpo. El gate lo hace RolesGuard antes de llegar acá.
  }

  @Post('users')
  @Roles(ROLE.SUPERADMIN)
  @ApiOperation({ summary: 'Assign admin role to an existing Firebase user (superadmin only)' })
  @ApiBody({ type: CreateAdminUserRequestDto })
  @ApiCreatedResponse({ type: CreateAdminUserResponseDto })
  @ApiNotFoundResponse({ description: 'Firebase user not found' })
  async createAdminUser(
    @Body() body: CreateAdminUserRequestDto,
  ): Promise<CreateAdminUserResponseDto> {
    if (!body.uid) {
      throw new BadRequestException('uid is required');
    }
    const auth = getFirebaseAuth();
    try {
      await auth.getUser(body.uid);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/user-not-found') {
        throw new NotFoundException('Firebase user not found');
      }
      throw err;
    }
    await auth.setCustomUserClaims(body.uid, { role: ROLE.ADMIN });
    return { uid: body.uid };
  }
}
