import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log(" Starting database seed...");

  // ============================================
  // CREATE PERMISSIONS
  // ============================================
  console.log("Creating permissions...");

  const permissions = [
    // User permissions
    {
      name: "user:read",
      resource: "user",
      action: "read",
      description: "View users",
    },
    {
      name: "user:write",
      resource: "user",
      action: "write",
      description: "Create/update users",
    },
    {
      name: "user:delete",
      resource: "user",
      action: "delete",
      description: "Delete users",
    },

    // Admin permissions
    {
      name: "admin:read",
      resource: "admin",
      action: "read",
      description: "View admin data",
    },
    {
      name: "admin:write",
      resource: "admin",
      action: "write",
      description: "Modify admin data",
    },
    {
      name: "admin:delete",
      resource: "admin",
      action: "delete",
      description: "Delete admin data",
    },

    // Role permissions
    {
      name: "role:assign",
      resource: "role",
      action: "assign",
      description: "Assign roles to users",
    },
    {
      name: "role:manage",
      resource: "role",
      action: "manage",
      description: "Manage roles",
    },

    // Audit permissions
    {
      name: "audit:read",
      resource: "audit",
      action: "read",
      description: "View audit logs",
    },
  ];

  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    });
  }

  // CREATE ROLES

  console.log("Creating roles...");

  // User Role
  const userRole = await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: {
      name: "USER",
      description: "Default user role",
      isSystem: true,
    },
  });

  // Moderator Role
  const moderatorRole = await prisma.role.upsert({
    where: { name: "MODERATOR" },
    update: {},
    create: {
      name: "MODERATOR",
      description: "Moderator role with elevated permissions",
      isSystem: true,
    },
  });

  // Admin Role
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Administrator with full access",
      isSystem: true,
    },
  });

  // ============================================
  // ASSIGN PERMISSIONS TO ROLES
  // ============================================
  console.log("Assigning permissions to roles...");

  // Get all permissions
  const allPermissions = await prisma.permission.findMany();
  const permissionMap = new Map(allPermissions.map((p) => [p.name, p.id]));

  // User role permissions
  const userPermissions = ["user:read"];
  for (const permName of userPermissions) {
    const permId = permissionMap.get(permName);
    if (permId) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: userRole.id,
            permissionId: permId,
          },
        },
        update: {},
        create: {
          roleId: userRole.id,
          permissionId: permId,
        },
      });
    }
  }

  // Moderator role permissions
  const moderatorPermissions = ["user:read", "user:write", "audit:read"];
  for (const permName of moderatorPermissions) {
    const permId = permissionMap.get(permName);
    if (permId) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: moderatorRole.id,
            permissionId: permId,
          },
        },
        update: {},
        create: {
          roleId: moderatorRole.id,
          permissionId: permId,
        },
      });
    }
  }

  // Admin role - all permissions
  for (const perm of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: perm.id,
      },
    });
  }

  // ============================================
  // CREATE ADMIN USER (Optional)
  // ============================================
  console.log("Creating admin user...");

  const adminEmail = process.env.ADMIN_EMAIL || "admin@example.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin123!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      firstName: "Admin",
      lastName: "User",
      isEmailVerified: true,
      isActive: true,
    },
  });

  // Assign admin role
  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: adminRole.id,
    },
  });

  console.log("✅ Database seed completed!");
  console.log(`Admin user created: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
