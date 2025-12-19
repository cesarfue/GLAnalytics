import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum } from 'class-validator';
import { ProjectStatus } from '../entities/project.entity';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @IsOptional()
  paheko_id?: number;

  @IsNumber()
  year: number;

  @IsEnum(ProjectStatus)
  @IsOptional()
  status?: ProjectStatus;
}
