import { Test, TestingModule } from "@nestjs/testing";
import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { AuthService } from "./auth.service";
import { PrismaService } from "../prisma/prisma.service";
import { hash, compare } from "bcryptjs";

jest.mock("bcryptjs");

describe("AuthService", () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: any;

  const mockUser = {
    id: "user-1",
    email: "test@example.com",
    name: "Test User",
    password: "hashed-password",
    createdAt: new Date("2024-01-01"),
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    jwtService = {
      sign: jest.fn().mockReturnValue("jwt-token"),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe("register", () => {
    it("should create a user and return token", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(mockUser);
      (hash as jest.Mock).mockResolvedValue("hashed-password");

      const result = await service.register({
        email: "test@example.com",
        password: "password123",
        name: "Test User",
      });

      expect(result.user.email).toBe("test@example.com");
      expect(result.token).toBe("jwt-token");
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: "test@example.com",
          name: "Test User",
          password: "hashed-password",
        },
        select: { id: true, email: true, name: true, createdAt: true },
      });
    });

    it("should throw ConflictException for duplicate email", async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.register({
          email: "test@example.com",
          password: "password123",
          name: "Test User",
        })
      ).rejects.toThrow(ConflictException);
    });
  });

  describe("login", () => {
    it("should authenticate and return token", async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      (compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({
        email: "test@example.com",
        password: "password123",
      });

      expect(result.token).toBe("jwt-token");
      expect(result.user.email).toBe("test@example.com");
    });

    it("should throw UnauthorizedException for wrong password", async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      (compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({
          email: "test@example.com",
          password: "wrong-password",
        })
      ).rejects.toThrow(UnauthorizedException);
    });

    it("should throw UnauthorizedException for unknown email", async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: "unknown@example.com",
          password: "password123",
        })
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
