"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { StaffRole, CommissionType } from "@/generated/prisma/client";

export interface StaffInput {
  name: string;
  phone?: string;
  email?: string;
  password?: string;
  role: StaffRole;
  commissionType: CommissionType;
  commissionRate: number;
  active: boolean;
}

export async function createStaff(input: StaffInput) {
  const name = input.name.trim();
  if (!name) return { error: "Name is required." };

  if (input.email?.trim()) {
    const existing = await prisma.staff.findUnique({ where: { email: input.email.trim().toLowerCase() } });
    if (existing) return { error: "A staff member with this email already exists." };
  }
  if (input.email?.trim() && !input.password) {
    return { error: "Provide a password so this person can sign in (or leave email empty)." };
  }

  const staff = await prisma.staff.create({
    data: {
      name,
      phone: input.phone?.trim() || null,
      email: input.email?.trim().toLowerCase() || null,
      passwordHash: input.email?.trim() && input.password ? await bcrypt.hash(input.password, 10) : null,
      role: input.role,
      commissionType: input.commissionType,
      commissionRate: Number(input.commissionRate) || 0,
      active: input.active,
    },
  });
  revalidatePath("/staff");
  return { ok: true as const, id: staff.id };
}

export async function updateStaff(id: number, input: StaffInput) {
  const data: Parameters<typeof prisma.staff.update>[0]["data"] = {
    name: input.name.trim(),
    phone: input.phone?.trim() || null,
    role: input.role,
    commissionType: input.commissionType,
    commissionRate: Number(input.commissionRate) || 0,
    active: input.active,
  };

  if (input.email?.trim()) {
    const email = input.email.trim().toLowerCase();
    const existing = await prisma.staff.findUnique({ where: { email } });
    if (existing && existing.id !== id) return { error: "A staff member with this email already exists." };
    data.email = email;
    if (input.password) data.passwordHash = await bcrypt.hash(input.password, 10);
  } else {
    data.email = null;
    data.passwordHash = null;
  }

  await prisma.staff.update({ where: { id }, data });
  revalidatePath("/staff");
  revalidatePath("/appointments");
  return { ok: true as const };
}

export async function deleteStaff(id: number) {
  await prisma.staff.update({ where: { id }, data: { active: false } });
  revalidatePath("/staff");
  return { ok: true as const };
}
