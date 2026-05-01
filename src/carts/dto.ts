import { ApiProperty } from '@nestjs/swagger';

export class AddCartItemRequestDto {
  @ApiProperty({ minLength: 1 })
  productId!: string;

  @ApiProperty({ minimum: 1, default: 1 })
  quantity!: number;
}

export class UpdateCartItemRequestDto {
  @ApiProperty({ minimum: 1 })
  quantity!: number;
}

export class CartItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty()
  quantity!: number;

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

  @ApiProperty()
  lineTotal!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class CartItemsResponseDto {
  @ApiProperty({ type: [CartItemResponseDto] })
  data!: CartItemResponseDto[];

  @ApiProperty()
  total!: number;
}

export class ErrorResponseDto {
  @ApiProperty({ default: 'about:blank', enum: ['about:blank'] })
  type!: 'about:blank';

  @ApiProperty()
  title!: string;

  @ApiProperty()
  status!: number;

  @ApiProperty()
  detail!: string;

  @ApiProperty()
  instance!: string;
}
