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