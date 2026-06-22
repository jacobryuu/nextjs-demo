import { Test, TestingModule } from "@nestjs/testing";
import {
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { TasksService } from "./tasks.service";
import { PrismaService } from "../prisma/prisma.service";

describe("TasksService", () => {
  let service: TasksService;
  let prisma: any;

  const mockTask = {
    id: "task-1",
    title: "Test Task",
    description: null,
    status: "TODO",
    userId: "user-1",
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  };

  beforeEach(async () => {
    prisma = {
      task: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  describe("findAll", () => {
    it("should return paginated tasks for user", async () => {
      prisma.task.findMany.mockResolvedValue([mockTask]);

      const result = await service.findAll("user-1");

      expect(result.tasks).toHaveLength(1);
      expect(result.nextCursor).toBeNull();
      expect(prisma.task.findMany).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        take: 51,
        orderBy: { createdAt: "desc" },
      });
    });

    it("should return nextCursor when more items exist", async () => {
      const tasks = Array.from({ length: 60 }, (_, i) => ({
        ...mockTask,
        id: `task-${i}`,
      }));
      prisma.task.findMany.mockImplementation((args: any) => {
        const take = args?.take ?? 50;
        return Promise.resolve(tasks.slice(0, take));
      });

      const result = await service.findAll("user-1");

      expect(result.tasks).toHaveLength(50);
      expect(result.nextCursor).toBe("task-49");
    });
  });

  describe("findOne", () => {
    it("should return task if owned by user", async () => {
      prisma.task.findUnique.mockResolvedValue(mockTask);

      const result = await service.findOne("task-1", "user-1");

      expect(result.id).toBe("task-1");
    });

    it("should throw NotFoundException if task does not exist", async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.findOne("task-1", "user-1")).rejects.toThrow(
        NotFoundException
      );
    });

    it("should throw ForbiddenException if task belongs to another user", async () => {
      prisma.task.findUnique.mockResolvedValue({
        ...mockTask,
        userId: "other-user",
      });

      await expect(service.findOne("task-1", "user-1")).rejects.toThrow(
        ForbiddenException
      );
    });
  });

  describe("create", () => {
    it("should create a task", async () => {
      prisma.task.create.mockResolvedValue(mockTask);

      const result = await service.create(
        { title: "Test Task" },
        "user-1"
      );

      expect(result.id).toBe("task-1");
      expect(prisma.task.create).toHaveBeenCalledWith({
        data: {
          title: "Test Task",
          description: undefined,
          status: undefined,
          userId: "user-1",
        },
      });
    });
  });

  describe("update", () => {
    it("should update a task owned by user", async () => {
      prisma.task.findUnique.mockResolvedValue(mockTask);
      prisma.task.update.mockResolvedValue({
        ...mockTask,
        title: "Updated",
      });

      const result = await service.update(
        "task-1",
        { title: "Updated" },
        "user-1"
      );

      expect(result.title).toBe("Updated");
    });
  });

  describe("remove", () => {
    it("should delete a task owned by user", async () => {
      prisma.task.findUnique.mockResolvedValue(mockTask);
      prisma.task.delete.mockResolvedValue(mockTask);

      await service.remove("task-1", "user-1");

      expect(prisma.task.delete).toHaveBeenCalledWith({
        where: { id: "task-1" },
      });
    });
  });
});
