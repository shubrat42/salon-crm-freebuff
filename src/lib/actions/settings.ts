"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isGstinValid } from "@/lib/gst";

export interface SalonInput {
  name: string;
  tagline?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  gstin?: string;
  whatsappNumber?: string;
}

export async function updateSalon(input: SalonInput) {
  if (!input.name.trim()) return { error: "Salon name is required." };
  if (input.gstin?.trim() && !isGstinValid(input.gstin.trim())) {
    return { error: "GSTIN must be 15 characters (alphanumeric, e.g. 29ABCDE1234F1Z5)." };
  }

  await prisma.salon.upsert({
    where: { id: 1 },
    create: { id: 1, ...sanitize(input) },
    update: sanitize(input),
  });

  revalidatePath("/settings");
  revalidatePath("/");
  return { ok: true as const };
}

function sanitize(input: SalonInput) {
  return {
    name: input.name.trim(),
    tagline: input.tagline?.trim() || null,
    phone: input.phone?.trim() || null,
    email: input.email?.trim() || null,
    address: input.address?.trim() || null,
    city: input.city?.trim() || null,
    state: input.state?.trim() || null,
    gstin: input.gstin?.trim().toUpperCase() || null,
    whatsappNumber: input.whatsappNumber?.trim() || null,
  };
}
