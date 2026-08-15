"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { DiscountType } from "@/generated/prisma/client";

export interface OfferInput {
  title: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minSpend: number;
  validFrom?: string | null;
  validTo?: string | null;
  active: boolean;
}

export async function createOffer(input: OfferInput) {
  const title = input.title.trim();
  if (!title) return { error: "Offer title is required." };

  const offer = await prisma.offer.create({
    data: {
      title,
      description: input.description?.trim() || null,
      discountType: input.discountType,
      discountValue: Number(input.discountValue) || 0,
      minSpend: Number(input.minSpend) || 0,
      validFrom: input.validFrom ? new Date(input.validFrom) : null,
      validTo: input.validTo ? new Date(input.validTo) : null,
      active: input.active,
    },
  });
  revalidatePath("/loyalty");
  return { ok: true as const, id: offer.id };
}

export async function updateOffer(id: number, input: OfferInput) {
  await prisma.offer.update({
    where: { id },
    data: {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      discountType: input.discountType,
      discountValue: Number(input.discountValue) || 0,
      minSpend: Number(input.minSpend) || 0,
      validFrom: input.validFrom ? new Date(input.validFrom) : null,
      validTo: input.validTo ? new Date(input.validTo) : null,
      active: input.active,
    },
  });
  revalidatePath("/loyalty");
  return { ok: true as const };
}

export async function deleteOffer(id: number) {
  await prisma.offer.delete({ where: { id } });
  revalidatePath("/loyalty");
  return { ok: true as const };
}
