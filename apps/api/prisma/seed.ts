import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create default admin user
  const passwordHash = await bcrypt.hash("admin123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin",
      passwordHash,
      role: "admin",
    },
  });

  console.log(`✅ Admin user created: ${admin.email}`);

  // Create some example items
  const items = await Promise.all(
    [
      { title: "Setup CI/CD pipeline", description: "Configure GitHub Actions for auto-deploy", status: "active" },
      { title: "Add email notifications", description: "Integrate SendGrid or Resend for transactional emails", status: "active" },
      { title: "Write API documentation", description: "Document all endpoints with examples", status: "completed" },
    ].map((item) =>
      prisma.item.upsert({
        where: { id: 0 }, // Forces create
        update: {},
        create: { ...item, userId: admin.id },
      })
    )
  );

  console.log(`✅ Created ${items.length} example items`);
  console.log("\n🎉 Seed complete!");
  console.log("   Admin login: admin@example.com / admin123\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
