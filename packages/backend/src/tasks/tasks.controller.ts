import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from "@nestjs/common";
import { TasksService } from "./tasks.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { QueryTaskDto } from "./dto/query-task.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Controller("tasks")
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(@Req() req: any, @Query() query: QueryTaskDto) {
    return this.tasksService.findAll(req.user.id, query);
  }

  @Get(":id")
  findOne(@Param("id") id: string, @Req() req: any) {
    return this.tasksService.findOne(id, req.user.id);
  }

  @Post()
  create(@Body() dto: CreateTaskDto, @Req() req: any) {
    return this.tasksService.create(dto, req.user.id);
  }

  @Put(":id")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateTaskDto,
    @Req() req: any
  ) {
    return this.tasksService.update(id, dto, req.user.id);
  }

  @Delete(":id")
  remove(@Param("id") id: string, @Req() req: any) {
    return this.tasksService.remove(id, req.user.id);
  }
}
