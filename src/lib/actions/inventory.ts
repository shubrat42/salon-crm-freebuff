"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { round2 } from "@/lib/money";
import type { InventoryTransactionType } from "@/generated/prisma/client";

export interface InventoryItemInput {
  name: string;
  category: string;
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
  costPrice: number;
  sellingPrice?: number | null;
  active?: boolean;
}

export async function createInventoryItem(input: InventoryItemInput) {
  const name = input.name.trim();
  if (!name) return { error: "Item name is required." };

  const item = await prisma.inventoryItem.create({
    data: {
      name,
      category: input.category.trim() || "Products",
      unit: input.unit.trim() || "pcs",
      quantityOnHand: Number(input.quantityOnHand) || 0,
      reorderLevel: Number(input.reorderLevel) || 0,
      costPrice: Number(input.costPrice) || 0,
      sellingPrice: input.sellingPrice != null ? Number(input.sellingPrice) : null,
      active: input.active ?? true,
    },
  });
  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true as const, id: item.id };
}

export async function updateInventoryItem(id: number, input: InventoryItemInput) {
  await prisma.inventoryItem.update({
    where: { id },
    data: {
      name: input.name.trim(),
      category: input.category.trim() || "Products",
      unit: input.unit.trim() || "pcs",
      reorderLevel: Number(input.reorderLevel) || 0,
      costPrice: Number(input.costPrice) || 0,
      sellingPrice: input.sellingPrice != null ? Number(input.sellingPrice) : null,
      active: input.active ?? true,
    },
  });
  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true as const };
}

/**
 * Record a stock movement. PURCHASE/ADJUSTMENT(+qty) increase stock,
 * USAGE/WASTAGE decrease it.
 */
export async function recordStockMovement(
  itemId: number,
  type: InventoryTransactionType,
  quantity: number,
  note?: string
) {
  if (!quantity || quantity <= 0) return { error: "Quantity must be positive." };

  const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
  if (!item) return { error: "Item not found." };

  const delta =
    type === "PURCHASE" || type === "ADJUSTMENT" ? quantity : -quantity;
  const newQty = round2(item.quantityOnHand + delta);
  if (newQty < 0) return { error: `Not enough stock — only ${item.quantityOnHand} ${item.unit} available.` };

  await prisma.$transaction([
    prisma.inventoryItem.update({
      where: { id: itemId },
      data: { quantityOnHand: newQty },
    }),
    prisma.inventoryTransaction.create({
      data: { itemId, type, quantity: delta, note: note?.trim() || null },
    }),
  ]);

  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteInventoryItem(id: number) {
  await prisma.inventoryItem.delete({ where: { id } });
  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true as const };
}
