import { Controller, Get, Post, Delete, Patch, Body, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BudgetsService } from './budgets.service';
import { CreateSnapshotDto } from './dto/create-snapshot.dto';

@Controller('budgets')
@UseGuards(JwtAuthGuard)
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Post('snapshots')
  createSnapshot(@Body() createSnapshotDto: CreateSnapshotDto, @Request() req) {
    return this.budgetsService.createSnapshot(createSnapshotDto, req.user.userId);
  }

  @Get('snapshots/project/:projectId')
  getSnapshotsByProject(@Param('projectId') projectId: string) {
    return this.budgetsService.getSnapshotsByProject(+projectId);
  }

  @Get('snapshots/project/:projectId/default')
  getDefaultSnapshot(@Param('projectId') projectId: string) {
    return this.budgetsService.getDefaultSnapshot(+projectId);
  }

  @Get('snapshots/:id')
  getSnapshot(@Param('id') id: string) {
    return this.budgetsService.getSnapshot(+id);
  }

  @Patch('snapshots/:id/set-default')
  setDefaultSnapshot(@Param('id') id: string, @Body() body: { projectId: number }) {
    return this.budgetsService.setDefaultSnapshot(+id, body.projectId);
  }

  @Delete('snapshots/:id')
  deleteSnapshot(@Param('id') id: string) {
    return this.budgetsService.deleteSnapshot(+id);
  }
}
