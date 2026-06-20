import { Controller, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiProductsIdentityHeaders } from '../auth/products-identity-headers.swagger';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ErrorResponseDto } from '../profiles/dto';
import {
  ProfileResolverGuard,
  SUPERADMIN_SYNTHETIC_PROFILE_ID,
} from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { ProductsClient } from '../products/products.client';

/** Los admin sí tienen fila real en bazaar-profiles; solo los superadmin usan el sintético. */
function resolveAdminProfileId(req: RequestWithProfile): number {
  return req.user.role === ROLE.SUPERADMIN ? SUPERADMIN_SYNTHETIC_PROFILE_ID : req.profileId;
}

/**
 * Bloqueo/activación de vendedor en el gateway (`/api/admin/sellers/...`).
 * El upstream sigue siendo `/internal/user-profiles/...` en bazaar-products.
 *
 * Nota: el path anterior `/api/admin/user-profiles/:id/block` colisionaba con
 * `ProfilesController.adminBlockUserProfile`, que ya hace cascade a products
 * vía bazaar-profiles. Se renombra a `/api/admin/sellers/...` para evitar el
 * conflicto y dejar este controller como acceso "solo products".
 */
@ApiTags('Admin — Seller block / activate')
@ApiBearerAuth('firebase')
@Controller('api/admin/sellers')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
export class AdminProductsInternalController {
  constructor(private readonly products: ProductsClient) {}

  @Post(':seller_id/block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Bloquear vendedor y todos sus productos' })
  @ApiParam({ name: 'seller_id', type: String, description: 'ID del vendedor (Firebase uid)' })
  @ApiNoContentResponse({ description: 'Vendedor bloqueado' })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  async blockSeller(
    @Req() req: RequestWithProfile,
    @Param('seller_id') seller_id: string,
  ): Promise<void> {
    await this.products.internalBlockSeller(
      req.user.uid,
      resolveAdminProfileId(req),
      req.user.role,
      seller_id,
    );
  }

  @Post(':seller_id/activate')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiProductsIdentityHeaders()
  @ApiOperation({ summary: 'Activar vendedor y todos sus productos' })
  @ApiParam({ name: 'seller_id', type: String, description: 'ID del vendedor (Firebase uid)' })
  @ApiNoContentResponse({ description: 'Vendedor activado' })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  async activateSeller(
    @Req() req: RequestWithProfile,
    @Param('seller_id') seller_id: string,
  ): Promise<void> {
    await this.products.internalActivateSeller(
      req.user.uid,
      resolveAdminProfileId(req),
      req.user.role,
      seller_id,
    );
  }
}
