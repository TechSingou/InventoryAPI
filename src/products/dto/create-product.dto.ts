import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Laptop Pro 14' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ example: 'laptop-pro-14' })
  @IsNotEmpty()
  @IsString()
  slug: string;

  @ApiPropertyOptional({ example: 'Powerful laptop for developers' })
  @IsOptional()
  @IsString()
  description?: string;

  // P2 fix: was @IsInt() which rejects decimals — prices are decimals
  @ApiProperty({ example: 1299.99, minimum: 0 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  categoryId: number;

  @ApiProperty({ type: [String], example: ['electronics', 'laptop'] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @MaxLength(20, { each: true })
  @IsString({ each: true })
  tags: string[];
}
