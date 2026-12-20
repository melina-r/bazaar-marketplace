import { ApiProperty } from '@nestjs/swagger';

export class AddWishlistItemRequestDto {
  @ApiProperty({ minLength: 1 })
  productId!: string;
}

export class WishlistItemResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class WishlistItemsResponseDto {
  @ApiProperty({ type: [WishlistItemResponseDto] })
  data!: WishlistItemResponseDto[];
}

/** Alineado con `WishlistItemEnrichedResponseSchema` (devuelto por GET /wishlists/me/items). */
export class WishlistItemEnrichedResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty({ type: [String] })
  imageUris!: string[];

  @ApiProperty()
  stock!: number;

  @ApiProperty()
  status!: string;
}

export class WishlistItemsEnrichedResponseDto {
  @ApiProperty({ type: [WishlistItemEnrichedResponseDto] })
  data!: WishlistItemEnrichedResponseDto[];
}
