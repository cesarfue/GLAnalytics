import { IsString, IsEnum, IsNotEmpty } from 'class-validator';
import { CategoryType } from '../entities/category.entity';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString()
  @IsNotEmpty()
  label: string;

  @IsEnum(CategoryType)
  type: CategoryType;
}
