import { IsString, IsNotEmpty, IsNumber, IsArray } from 'class-validator';

export class CreateSnapshotDto {
  @IsNumber()
  projectId: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray()
  snapshotData: any[];
}
