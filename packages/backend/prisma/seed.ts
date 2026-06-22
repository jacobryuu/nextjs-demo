import { PrismaClient, TaskStatus } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: {},
    create: {
      email: "alice@example.com",
      name: "Alice",
      password,
      tasks: {
        create: [
          { title: "Set up project", status: TaskStatus.DONE },
          { title: "Write documentation", status: TaskStatus.IN_PROGRESS },
          { title: "Review pull requests", status: TaskStatus.TODO },
        ],
      },
    },
  });

  console.log("Seed complete:", { userId: user.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
