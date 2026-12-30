// "use server";
// import { z } from "zod";
// import { AppError } from "@/lib/app-error";
// import bcrypt from "bcryptjs";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { MODULES, ACTIONS, ALL_PERMISSIONS } from "@/lib/rbac";
// import { randomBytes } from "crypto";
// import { createToken } from "@/lib/tokens";
// import { sendEmail, escapeHtml } from "@/lib/email";
// import { appOrigin } from "@/actions/account";
// import { syncSystemRoles } from "@/lib/rolesync";
// import { requirePermissionIds } from "@/lib/permissions";

// /** Chaje manm, wòl, pèmisyon ak politik 2FA antrepriz la. */
// export async function membersData() {
//   const context = await getRequestContext("users:read"); await syncSystemRoles(context.businessId);
//   const policySetting = await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "require_2fa" } } });
//   const [members, roles, branches] = await Promise.all([
//     db.businessMember.findMany({ where: { businessId: context.businessId }, include: { user: true, role: true }, orderBy: { id: "asc" } }),
//     db.role.findMany({ where: { businessId: context.businessId }, include: { permissions: { include: { permission: true } }, _count: { select: { members: true } } }, orderBy: { name: "asc" } }),
//     db.branch.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" } })]);
//   return {
//     modules: [...MODULES], actions: [...ACTIONS], self: context.userId, twofaPolicy: (policySetting?.value as string | undefined) ?? "off", canPolicy: context.perms.has("business:update"), flags: { create: context.perms.has("users:create"), update: context.perms.has("users:update"), roleCreate: context.perms.has("roles:create"), roleUpdate: context.perms.has("roles:update"), roleDelete: context.perms.has("roles:delete") },
//     branches: branches.map(branch => ({ id: branch.id, name: branch.name })),
//     roles: roles.map(role => ({ id: role.id, name: role.name, system: role.system, members: role._count.members, perms: role.permissions.map(permission => permission.permission.code) })),
//     members: members.map(member => ({ id: member.id, userId: member.userId, name: member.user.name, email: member.user.email, twofa: member.user.totpEnabled, roleId: member.roleId, role: member.role.name, branchId: member.branchId ?? "", active: member.active }))
//   };
// }
// /** Asire toujou rete omwen yon Admin aktif (pou pa bloke antrepriz la). */
// async function assertAdminRemains(businessId: string, exceptMemberId?: string) {
//   const adminCount = await db.businessMember.count({ where: { businessId, active: true, role: { name: "Admin", system: true }, ...(exceptMemberId ? { id: { not: exceptMemberId } } : {}) } });
//   if (adminCount < 1) throw new AppError("At least one active Admin must remain");
// }
// /** Ajoute yon manm nan antrepriz la (kreye kont li si li pa egziste, oswa voye envitasyon). */
// export async function addMember(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("users:create");
//     const data = z.object({ name: z.string().min(2), email: z.email(), password: z.string().min(8).optional().or(z.literal("")), roleId: z.string(), branchId: z.string().optional() }).parse(input);
//     const role = await db.role.findFirstOrThrow({ where: { id: data.roleId, businessId: context.businessId } });
//     if (data.branchId) await db.branch.findFirstOrThrow({ where: { id: data.branchId, businessId: context.businessId } });
//     const email = data.email.toLowerCase(); let user = await db.user.findUnique({ where: { email } });
//     let invite = false;
//     if (!user) { invite = !data.password; user = await db.user.create({ data: { name: data.name, email, mustChangePassword: true, password: await bcrypt.hash(data.password || randomBytes(24).toString("hex"), 12) } }); }
//     if (await db.businessMember.findUnique({ where: { businessId_userId: { businessId: context.businessId, userId: user.id } } })) throw new AppError("Already a member");
//     await db.$transaction(async tx => { const businessMember = await tx.businessMember.create({ data: { businessId: context.businessId, userId: user!.id, roleId: role.id, branchId: data.branchId || null } }); await audit(tx, context, "MEMBER_ADD", "BusinessMember", businessMember.id, { email, role: role.name, branchId: data.branchId }); });
//     revalidatePath("/dashboard/members");
//     if (!invite) return { link: "", emailed: false };
//     const link = `${await appOrigin()}/reset-password?email=${encodeURIComponent(email)}&token=${await createToken(email, 72)}`;
//     const mailResult = await sendEmail({ to: email, subject: `ABC – invitation to ${context.business.name}`, html: `<p>Hello ${escapeHtml(data.name)},</p><p>You were invited to <b>${escapeHtml(context.business.name)}</b>. <a href="${link}">Set your password</a> (valid 72 hours).</p>` }, context.businessId);
//     return { link, emailed: mailResult.sent };
//   });
// }
// /** Modifye wòl, filyal oswa estati yon manm. */
// export async function updateMember(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("users:update");
//     const data = z.object({ memberId: z.string(), roleId: z.string(), branchId: z.string().optional(), active: z.boolean() }).parse(input);
//     const businessMember = await db.businessMember.findFirstOrThrow({ where: { id: data.memberId, businessId: context.businessId }, include: { role: true } });
//     const role = await db.role.findFirstOrThrow({ where: { id: data.roleId, businessId: context.businessId } });
//     if (data.branchId) await db.branch.findFirstOrThrow({ where: { id: data.branchId, businessId: context.businessId } });
//     if (businessMember.userId === context.userId && (!data.active || role.id !== businessMember.roleId)) throw new AppError("You cannot deactivate or change your own role");
//     if (businessMember.role.name === "Admin" && businessMember.role.system && (!data.active || role.id !== businessMember.roleId)) await assertAdminRemains(context.businessId, businessMember.id);
//     await db.$transaction(async tx => { await tx.businessMember.update({ where: { id: businessMember.id }, data: { roleId: role.id, branchId: data.branchId || null, active: data.active } }); await audit(tx, context, "MEMBER_UPDATE", "BusinessMember", businessMember.id, { role: role.name, branchId: data.branchId, active: data.active }); });
//     revalidatePath("/dashboard/members");
//   });
// }
// /** Kreye oswa modifye yon wòl pèsonalize ak pèmisyon li yo. */
// export async function saveRole(input: unknown) {
//   return safe(async () => {
//     const data = z.object({ roleId: z.string().optional(), name: z.string().min(2).max(40), perms: z.array(z.string()).max(ALL_PERMISSIONS.length) }).parse(input);
//     const context = await getRequestContext(data.roleId ? "roles:update" : "roles:create");
//     const perms = [...new Set(data.perms)]; if (perms.some(permission => !ALL_PERMISSIONS.includes(permission))) throw new AppError("Unknown permission");
//     await db.$transaction(async tx => {
//       const ids = [...(await requirePermissionIds(tx, perms)).values()].map(permissionId => ({ permissionId }));
//       let id = data.roleId;
//       if (id) { const role = await tx.role.findFirstOrThrow({ where: { id, businessId: context.businessId } }); if (role.system) throw new AppError("System roles cannot be edited"); await tx.role.update({ where: { id }, data: { name: data.name } }); await tx.rolePermission.deleteMany({ where: { roleId: id } }); }
//       else { if (await tx.role.findUnique({ where: { businessId_name: { businessId: context.businessId, name: data.name } } })) throw new AppError("Role name already exists"); id = (await tx.role.create({ data: { businessId: context.businessId, name: data.name } })).id; }
//       await tx.rolePermission.createMany({ data: ids.map(rolePermission => ({ roleId: id!, permissionId: rolePermission.permissionId })) });
//       await audit(tx, context, data.roleId ? "ROLE_UPDATE" : "ROLE_CREATE", "Role", id!, { name: data.name, count: perms.length });
//     });
//     revalidatePath("/dashboard/members");
//   });
// }
// /** Efase yon wòl pèsonalize ki pa gen manm. */
// export async function deleteRole(roleId: string) {
//   return safe(async () => {
//     const context = await getRequestContext("roles:delete");
//     const role = await db.role.findFirstOrThrow({ where: { id: roleId, businessId: context.businessId }, include: { _count: { select: { members: true } } } });
//     if (role.system) throw new AppError("System roles cannot be deleted"); if (role._count.members) throw new AppError("Role still has members");
//     await db.$transaction(async tx => { await tx.role.delete({ where: { id: roleId } }); await audit(tx, context, "ROLE_DELETE", "Role", roleId); }); revalidatePath("/dashboard/members");
//   });
// }

// /** Lost device: an admin can switch off a member's 2FA (they can re-enrol from their profile). */
// export async function resetMember2fa(memberId: string) {
//   return safe(async () => {
//     const context = await getRequestContext("users:update");
//     const businessMember = await db.businessMember.findFirstOrThrow({ where: { id: memberId, businessId: context.businessId } });
//     await db.$transaction(async tx => { await tx.user.update({ where: { id: businessMember.userId }, data: { totpEnabled: false, totpSecret: null, recoveryCodes: [] } }); await audit(tx, context, "MEMBER_2FA_RESET", "BusinessMember", businessMember.id); });
//     revalidatePath("/dashboard/members");
//   });
// }

// /** Defini ki moun ki oblije aktive 2FA (pèsonn, admin sèlman, tout moun). */
// export async function setTwofaPolicy(value: string) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"); const policyMode = z.enum(["off", "admin", "all"]).parse(value);
//     await db.$transaction(async tx => { await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "require_2fa" } }, update: { value: policyMode }, create: { businessId: context.businessId, key: "require_2fa", value: policyMode } }); await audit(tx, context, "POLICY_2FA", "BusinessSetting", context.businessId, { value: policyMode }); });
//     revalidatePath("/dashboard", "layout");
//   });
// }
