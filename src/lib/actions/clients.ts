"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Gender, MembershipTier } from "@/generated/prisma/client";

export interface ClientInput {
  name: string;
  phone: string;
  email?: string;
  gender?: Gender | null;
  dateOfBirth?: string | null; // yyyy-MM-dd
  city?: string;
  notes?: string;
  membershipTier?: MembershipTier;
}

export async function createClient(input: ClientInput) {
  const name = input.name.trim();
  const phone = input.phone.trim();
  if (!name || !phone) return { error: "Name and phone are required." };

  const existing = await prisma.client.findUnique({ where: { phone } });
  if (existing) return { error: "A client with this phone number already exists." };

  const client = await prisma.client.create({
    data: {
      name,
      phone,
      email: input.email?.trim() || null,
      gender: input.gender ?? null,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
      city: input.city?.trim() || null,
      notes: input.notes?.trim() || null,
      membershipTier: input.membershipTier ?? "NONE",
    },
  });

  revalidatePath("/clients");
  revalidatePath("/");
  return { ok: true as const, id: client.id };
}

export async function updateClient(id: number, input: ClientInput) {
  const client = await prisma.client.update({
    where: { id },
    data: {
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || null,
      gender: input.gender ?? null,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
      city: input.city?.trim() || null,
      notes: input.notes?.trim() || null,
      membershipTier: input.membershipTier ?? "NONE",
    },
  });
  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  return { ok: true as const, id: client.id };
}

/** Adjust loyalty points (positive to award, negative to redeem). */
export async function adjustClientPoints(id: number, points: number, reason: string) {
  if (!points || !reason.trim()) return { error: "Points and reason are required." };
  await prisma.$transaction([
    prisma.client.update({
      where: { id },
      data: { loyaltyPoints: { increment: points } },
    }),
    prisma.loyaltyPointEntry.create({
      data: { clientId: id, points, reason: reason.trim() },
    }),
  ]);
  revalidatePath(`/clients/${id}`);
  return { ok: true as const };
}

export async function deleteClient(id: number) {
  await prisma.client.delete({ where: { id } });
  revalidatePath("/clients");
  revalidatePath("/");
  return { ok: true as const };
}
