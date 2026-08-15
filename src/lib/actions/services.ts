"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface ServiceInput {
  name: string;
  category: string;
  durationMin: number;
  price: number;
  gstRate: number;
  active?: boolean;
}

export async function createService(input: ServiceInput) {
  const name = input.name.trim();
  if (!name) return { error: "Service name is required." };
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a valid price." };

  const service = await prisma.service.create({
    data: {
      name,
      category: input.category.trim() || "Services",
      durationMin: Number(input.durationMin) || 30,
      price,
      gstRate: Number(input.gstRate) || 0,
      active: input.active ?? true,
    },
  });
  revalidatePath("/services");
  revalidatePath("/appointments");
  return { ok: true as const, id: service.id };
}

export async function updateService(id: number, input: ServiceInput) {
  await prisma.service.update({
    where: { id },
    data: {
      name: input.name.trim(),
      category: input.category.trim() || "Services",
      durationMin: Number(input.durationMin) || 30,
      price: Number(input.price),
      gstRate: Number(input.gstRate) || 0,
      active: input.active ?? true,
    },
  });
  revalidatePath("/services");
  revalidatePath("/appointments");
  return { ok: true as const };
}

export async function deleteService(id: number) {
  await prisma.service.delete({ where: { id } });
  revalidatePath("/services");
  revalidatePath("/appointments");
  return { ok: true as const };
}
