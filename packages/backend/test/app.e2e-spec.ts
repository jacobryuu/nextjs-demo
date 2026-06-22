import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma/prisma.service";
import { HttpExceptionFilter } from "../src/common/filters/http-exception.filter";
import { TransformInterceptor } from "../src/common/interceptors/transform.interceptor";

describe("App (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const id = Date.now().toString(36);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { contains: `e2e-${id}` } },
    });
    await app.close();
  });

  describe("Auth", () => {
    const email = `e2e-${id}@test.com`;
    const password = "password123";

    it("POST /api/auth/register - should register a new user", async () => {
      const res = await request(app.getHttpServer())
        .post("/api/auth/register")
        .send({ email, password, name: "E2E User" })
        .expect(201);

      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe(email);
      expect(res.body.data.token).toBeDefined();
    });

    it("POST /api/auth/register - should reject duplicate email", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/register")
        .send({ email, password, name: "E2E User" })
        .expect(409);
    });

    it("POST /api/auth/login - should authenticate", async () => {
      const res = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email, password })
        .expect(200);

      expect(res.body.data.token).toBeDefined();
    });

    it("POST /api/auth/login - should reject wrong password", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email, password: "wrong" })
        .expect(401);
    });

    it("POST /api/auth/login - should reject unknown email", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email: "unknown@test.com", password })
        .expect(401);
    });
  });

  describe("Tasks", () => {
    let token: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post("/api/auth/register")
        .send({
          email: `tasks-e2e-${id}@test.com`,
          password: "password123",
          name: "Tasks User",
        });
      token = res.body.data.token;
    });

    it("GET /api/tasks - returns empty list", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/tasks")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body.data.tasks).toEqual([]);
      expect(res.body.data.nextCursor).toBeNull();
    });

    it("POST /api/tasks - creates a task", async () => {
      const res = await request(app.getHttpServer())
        .post("/api/tasks")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "E2E Task" })
        .expect(201);

      expect(res.body.data.title).toBe("E2E Task");
    });

    it("GET /api/tasks - returns 401 without token", async () => {
      await request(app.getHttpServer()).get("/api/tasks").expect(401);
    });
  });
});
