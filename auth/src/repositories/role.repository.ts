import { Role, Permission, UserRole, RolePermission } from "@prisma/client";
import { prisma, TransactionClient } from "../config/database";

// ============================================
// ROLE REPOSITORY
// ============================================
export class RoleRepository {
  // ----------------------------------------
  // ROLE METHODS
  // ----------------------------------------
  async findRoleById(id: string): Promise<Role | null> {
    return prisma.role.findUnique({
      where: { id },
    });
  }

  async findRoleByName(name: string): Promise<Role | null> {
    return prisma.role.findUnique({
      where: { name },
    });
  }

  async findRoleWithPermissions(
    name: string,
  ): Promise<
    | (Role & {
        rolePermissions: (RolePermission & { permission: Permission })[];
      })
    | null
  > {
    return prisma.role.findUnique({
      where: { name },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }

  async findAllRoles(): Promise<Role[]> {
    return prisma.role.findMany({
      orderBy: { name: "asc" },
    });
  }

  async createRole(
    name: string,
    description?: string,
    isSystem: boolean = false,
  ): Promise<Role> {
    return prisma.role.create({
      data: {
        name,
        description,
        isSystem,
      },
    });
  }

  async updateRole(
    id: string,
    data: { name?: string; description?: string },
  ): Promise<Role> {
    return prisma.role.update({
      where: { id },
      data,
    });
  }

  async deleteRole(id: string): Promise<void> {
    await prisma.role.delete({
      where: { id },
    });
  }

  // ----------------------------------------
  // PERMISSION METHODS
  // ----------------------------------------
  async findPermissionById(id: string): Promise<Permission | null> {
    return prisma.permission.findUnique({
      where: { id },
    });
  }

  async findPermissionByName(name: string): Promise<Permission | null> {
    return prisma.permission.findUnique({
      where: { name },
    });
  }

  async findAllPermissions(): Promise<Permission[]> {
    return prisma.permission.findMany({
      orderBy: { name: "asc" },
    });
  }

  async createPermission(
    name: string,
    resource: string,
    action: string,
    description?: string,
  ): Promise<Permission> {
    return prisma.permission.create({
      data: {
        name,
        resource,
        action,
        description,
      },
    });
  }

  async deletePermission(id: string): Promise<void> {
    await prisma.permission.delete({
      where: { id },
    });
  }

  // ----------------------------------------
  // ROLE-PERMISSION METHODS
  // ----------------------------------------
  async assignPermissionToRole(
    roleId: string,
    permissionId: string,
  ): Promise<RolePermission> {
    return prisma.rolePermission.create({
      data: {
        roleId,
        permissionId,
      },
    });
  }

  async removePermissionFromRole(
    roleId: string,
    permissionId: string,
  ): Promise<void> {
    await prisma.rolePermission.deleteMany({
      where: {
        roleId,
        permissionId,
      },
    });
  }

  async getRolePermissions(roleId: string): Promise<Permission[]> {
    const rolePermissions = await prisma.rolePermission.findMany({
      where: { roleId },
      include: { permission: true },
    });
    return rolePermissions.map((rp) => rp.permission);
  }

  // ----------------------------------------
  // USER-ROLE METHODS
  // ----------------------------------------
  async assignRoleToUser(
    userId: string,
    roleId: string,
    assignedBy?: string,
  ): Promise<UserRole> {
    return prisma.userRole.create({
      data: {
        userId,
        roleId,
        assignedBy,
      },
    });
  }

  async assignRoleToUserInTransaction(
    tx: TransactionClient,
    userId: string,
    roleId: string,
    assignedBy?: string,
  ): Promise<UserRole> {
    return tx.userRole.create({
      data: {
        userId,
        roleId,
        assignedBy,
      },
    });
  }

  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    await prisma.userRole.deleteMany({
      where: {
        userId,
        roleId,
      },
    });
  }

  async getUserRoles(userId: string): Promise<Role[]> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return userRoles.map((ur) => ur.role);
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    const permissions = userRoles.flatMap((ur) =>
      ur.role.rolePermissions.map((rp) => rp.permission.name),
    );

    return [...new Set(permissions)];
  }

  async hasRole(userId: string, roleName: string): Promise<boolean> {
    const userRole = await prisma.userRole.findFirst({
      where: {
        userId,
        role: { name: roleName },
      },
    });
    return userRole !== null;
  }

  async hasPermission(
    userId: string,
    permissionName: string,
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    return permissions.includes(permissionName);
  }
}

export default RoleRepository;
