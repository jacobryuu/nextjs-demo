import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TasksController } from "./tasks.controller";
import { TasksService } from "./tasks.service";
import { TasksGateway } from "./tasks.gateway";

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
  ],
  controllers: [TasksController],
  providers: [TasksService, TasksGateway],
  exports: [TasksService],
})
export class TasksModule {}
