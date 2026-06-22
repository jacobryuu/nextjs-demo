import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TasksGateway } from "./tasks.gateway";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { QueryTaskDto } from "./dto/query-task.dto";

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksGateway: TasksGateway,
  ) {}

  async findAll(userId: string, query: QueryTaskDto = {}) {
    const limit = query.limit ?? 50;
    const tasks = await this.prisma.task.findMany({
      where: { userId },
      take: limit + 1,
      ...(query.cursor && { cursor: { id: query.cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
    });

    const hasMore = tasks.length > limit;
    if (hasMore) tasks.pop();

    return { tasks, nextCursor: hasMore ? tasks[tasks.length - 1].id : null };
  }

  async findOne(id: string, userId: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException("Task not found");
    }
    if (task.userId !== userId) {
      throw new ForbiddenException("Access denied");
    }
    return task;
  }

  async create(dto: CreateTaskDto, userId: string) {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        userId,
      },
    });
    this.logger.log(`Task created: ${task.id}`);
    this.tasksGateway.notifyTasksChanged(userId);
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    await this.findOne(id, userId);
    const task = await this.prisma.task.update({
      where: { id },
      data: dto,
    });
    this.logger.log(`Task updated: ${task.id}`);
    this.tasksGateway.notifyTasksChanged(userId);
    return task;
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId);
    await this.prisma.task.delete({ where: { id } });
    this.logger.log(`Task deleted: ${id}`);
    this.tasksGateway.notifyTasksChanged(userId);
  }
}
