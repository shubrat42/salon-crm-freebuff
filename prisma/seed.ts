import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

/** Wall-clock Date helper (see src/lib/dates.ts). */
function wall(y: number, m: number, d: number, h = 0, min = 0) {
  return new Date(Date.UTC(y, m - 1, d, h, min));
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

async function main() {
  const existing = await prisma.salon.findFirst();
  if (existing) {
    console.log("Salon already seeded — skipping. Run `prisma migrate reset` to reseed.");
    return;
  }

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const [y, m, d] = today.split("-").map(Number);

  // ------------------------------------------------------------------ salon
  await prisma.salon.create({
    data: {
      id: 1,
      name: "Aroma Beauty & Hair Studio",
      tagline: "Beauty • Hair • Spa",
      phone: "+91 98200 12345",
      email: "hello@aroma-studio.in",
      address: "Shop 4, Linking Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      gstin: "27ABCDE1234F1Z5",
      whatsappNumber: "+91 98200 12345",
    },
  });

  // ------------------------------------------------------------------ staff
  const staffData = [
    { name: "Priya Sharma", role: "OWNER", email: "owner@yoursalon.in", password: "admin123", phone: "+91 98200 00001", commissionType: "NONE", commissionRate: 0 },
    { name: "Kavita Joshi", role: "RECEPTIONIST", email: "reception@yoursalon.in", password: "admin123", phone: "+91 98200 00002", commissionType: "NONE", commissionRate: 0 },
    { name: "Rahul Verma", role: "STYLIST", phone: "+91 98200 00003", commissionType: "PERCENTAGE", commissionRate: 25 },
    { name: "Sneha Iyer", role: "STYLIST", phone: "+91 98200 00004", commissionType: "PERCENTAGE", commissionRate: 25 },
    { name: "Arjun Nair", role: "BARBER", phone: "+91 98200 00005", commissionType: "PERCENTAGE", commissionRate: 30 },
    { name: "Meera Krishnan", role: "THERAPIST", phone: "+91 98200 00006", commissionType: "PERCENTAGE", commissionRate: 20 },
  ] as const;

  const staff = {} as Record<string, { id: number }>;
  for (const s of staffData) {
    const created = await prisma.staff.create({
      data: {
        name: s.name,
        role: s.role as any,
        email: (s as any).email ?? null,
        passwordHash: (s as any).email ? await bcrypt.hash((s as any).password, 10) : null,
        phone: (s as any).phone ?? null,
        commissionType: s.commissionType as any,
        commissionRate: s.commissionRate,
      },
    });
    staff[s.name] = created;
  }

  // ---------------------------------------------------------------- services
  const servicesData = [
    { name: "Haircut & Blow Dry", category: "Haircut & Styling", durationMin: 30, price: 350 },
    { name: "Haircut – Men", category: "Haircut & Styling", durationMin: 20, price: 250 },
    { name: "Beard Trim & Shape", category: "Men's Grooming", durationMin: 15, price: 150 },
    { name: "Hair Colour (Single Process)", category: "Hair Colour", durationMin: 60, price: 1200 },
    { name: "Global Hair Colour", category: "Hair Colour", durationMin: 120, price: 2500 },
    { name: "Classic Facial", category: "Facial & Skin", durationMin: 45, price: 800 },
    { name: "Gold Facial", category: "Facial & Skin", durationMin: 60, price: 1500 },
    { name: "Bridal Makeup", category: "Bridal", durationMin: 180, price: 15000 },
    { name: "Party Makeup", category: "Makeup", durationMin: 90, price: 5000 },
    { name: "Manicure", category: "Nails", durationMin: 30, price: 500 },
    { name: "Pedicure", category: "Nails", durationMin: 40, price: 700 },
    { name: "Head Massage", category: "Spa & Massage", durationMin: 30, price: 400 },
    { name: "Full Body Massage", category: "Spa & Massage", durationMin: 60, price: 1800 },
    { name: "Threading & Waxing", category: "Waxing & Grooming", durationMin: 20, price: 300 },
    { name: "Kids Haircut", category: "Kids", durationMin: 20, price: 200 },
  ] as const;

  const services = {} as Record<string, { id: number; name: string; price: number; gstRate: number; durationMin: number }>;
  for (const s of servicesData) {
    const created = await prisma.service.create({
      data: { name: s.name, category: s.category, durationMin: s.durationMin, price: s.price, gstRate: 18 },
    });
    services[s.name] = created;
  }

  // ----------------------------------------------------------------- clients
  const clientsData = [
    { name: "Ananya Gupta", phone: "+91 98111 00001", gender: "FEMALE", city: "Mumbai", tier: "GOLD", points: 120, dob: { y: 1994, m: 3, d: 12 } },
    { name: "Rohit Malhotra", phone: "+91 98111 00002", gender: "MALE", city: "Mumbai", tier: "NONE", points: 0, dob: { y: 1990, m: 8, d: 5 } },
    { name: "Sana Sheikh", phone: "+91 98111 00003", gender: "FEMALE", city: "Pune", tier: "SILVER", points: 45, dob: { y: 1998, m: 11, d: 22 } },
    { name: "Vikram Singh", phone: "+91 98111 00004", gender: "MALE", city: "Mumbai", tier: "NONE", points: 0, dob: { y: 1987, m: 1, d: 9 } },
    { name: "Neha Kapoor", phone: "+91 98111 00005", gender: "FEMALE", city: "Mumbai", tier: "PLATINUM", points: 500, dob: { y: 1992, m: 6, d: 30 } },
    { name: "Farhan Ali", phone: "+91 98111 00006", gender: "MALE", city: "Thane", tier: "NONE", points: 0, dob: { y: 1995, m: 2, d: 14 } },
    { name: "Deepika Rao", phone: "+91 98111 00007", gender: "FEMALE", city: "Mumbai", tier: "SILVER", points: 80, dob: { y: 1991, m: 12, d: 1 } },
    { name: "Amit Patel", phone: "+91 98111 00008", gender: "MALE", city: "Navi Mumbai", tier: "NONE", points: 0, dob: { y: 1989, m: 4, d: 18 } },
    { name: "Ritu Bansal", phone: "+91 98111 00009", gender: "FEMALE", city: "Mumbai", tier: "GOLD", points: 210, dob: { y: 1996, m: 9, d: 25 } },
    { name: "Karan Mehta", phone: "+91 98111 00010", gender: "MALE", city: "Mumbai", tier: "NONE", points: 0, dob: { y: 1993, m: 7, d: 7 } },
  ] as const;

  const clients = {} as Record<string, { id: number }>;
  for (const c of clientsData) {
    const created = await prisma.client.create({
      data: {
        name: c.name,
        phone: c.phone,
        gender: c.gender as any,
        city: c.city,
        membershipTier: c.tier as any,
        loyaltyPoints: c.points,
        dateOfBirth: wall(c.dob.y, c.dob.m, c.dob.d),
      },
    });
    clients[c.name] = created;
  }

  // ------------------------------------------------------------ appointments
  const apptSpecs = [
    { client: "Ananya Gupta", staff: "Sneha Iyer", day: 0, time: [10, 0], services: ["Haircut & Blow Dry", "Classic Facial"], status: "CONFIRMED" },
    { client: "Rohit Malhotra", staff: "Arjun Nair", day: 0, time: [11, 0], services: ["Haircut – Men", "Beard Trim & Shape"], status: "CONFIRMED" },
    { client: "Sana Sheikh", staff: "Rahul Verma", day: 0, time: [12, 30], services: ["Hair Colour (Single Process)"], status: "BOOKED" },
    { client: "Vikram Singh", staff: "Arjun Nair", day: 0, time: [15, 0], services: ["Haircut – Men"], status: "BOOKED" },
    { client: "Neha Kapoor", staff: "Sneha Iyer", day: 0, time: [16, 30], services: ["Pedicure", "Gold Facial"], status: "CONFIRMED" },
    { client: "Farhan Ali", staff: "Rahul Verma", day: 0, time: [18, 0], services: ["Haircut & Blow Dry"], status: "BOOKED" },
    // tomorrow
    { client: "Deepika Rao", staff: "Meera Krishnan", day: 1, time: [10, 30], services: ["Full Body Massage"], status: "BOOKED" },
    { client: "Amit Patel", staff: "Arjun Nair", day: 1, time: [12, 0], services: ["Haircut – Men", "Head Massage"], status: "BOOKED" },
    { client: "Ritu Bansal", staff: "Sneha Iyer", day: 1, time: [14, 0], services: ["Bridal Makeup"], status: "CONFIRMED" },
    // completed yesterday (billed below)
    { client: "Karan Mehta", staff: "Arjun Nair", day: -1, time: [11, 0], services: ["Haircut & Blow Dry"], status: "COMPLETED" },
    { client: "Deepika Rao", staff: "Rahul Verma", day: -1, time: [13, 0], services: ["Global Hair Colour"], status: "COMPLETED" },
    { client: "Sana Sheikh", staff: "Meera Krishnan", day: -1, time: [15, 30], services: ["Manicure", "Pedicure"], status: "COMPLETED" },
  ] as const;

  const appointments = {} as Record<string, { id: number }>;
  for (const spec of apptSpecs) {
    const svcs = spec.services.map((n) => services[n]);
    const start = wall(y, m, d + spec.day, spec.time[0], spec.time[1]);
    const appt = await prisma.appointment.create({
      data: {
        clientId: clients[spec.client].id,
        staffId: staff[spec.staff].id,
        startAt: start,
        durationMin: svcs.reduce((s, x) => s + x.durationMin, 0),
        status: spec.status as any,
        services: {
          create: svcs.map((s) => ({
            serviceId: s.id,
            name: s.name,
            price: s.price,
            gstRate: s.gstRate,
            durationMin: s.durationMin,
          })),
        },
      },
    });
    appointments[`${spec.client}-${spec.day}-${spec.time.join(":")}`] = appt;
  }

  // ---------------------------------------------------------------- invoices
  // Bill yesterday's completed appointments (with GST).
  const billed = [
    { client: "Karan Mehta", staff: "Arjun Nair", specKey: "Karan Mehta--1-11:0", mode: "CASH", paid: true },
    { client: "Deepika Rao", staff: "Rahul Verma", specKey: "Deepika Rao--1-13:0", mode: "UPI", paid: true },
    { client: "Sana Sheikh", staff: "Meera Krishnan", specKey: "Sana Sheikh--1-15:30", mode: "UPI", paid: true },
  ] as const;

  for (const [idx, b] of billed.entries()) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointments[b.specKey].id },
      include: { services: true },
    });
    if (!appt) continue;
    const subtotal = round2(appt.services.reduce((s, x) => s + x.price, 0));
    const gstTotal = round2(appt.services.reduce((s, x) => s + round2((x.price * x.gstRate) / 100), 0));
    const total = round2(subtotal + gstTotal);
    const invoiceNumber = `INV-${String(idx + 1).padStart(4, "0")}`;
    const earned = Math.floor(total / 100);
    await prisma.invoice.create({
      data: {
        invoiceNumber,
        clientId: clients[b.client].id,
        staffId: staff[b.staff].id,
        appointmentId: appt.id,
        subtotal,
        gstTotal,
        total,
        paidAmount: b.paid ? total : 0,
        paymentMode: b.mode as any,
        paymentStatus: b.paid ? "PAID" : "PENDING",
        loyaltyEarned: earned,
        items: {
          create: appt.services.map((s) => ({
            name: s.name,
            price: s.price,
            gstRate: s.gstRate,
            qty: 1,
            amount: s.price,
          })),
        },
        pointEntries: {
          create: [{ points: earned, reason: `Points earned on bill (${inr(total)})`, client: { connect: { id: clients[b.client].id } } }],
        },
      },
    });
    await prisma.client.update({
      where: { id: clients[b.client].id },
      data: { loyaltyPoints: { increment: earned } },
    });
  }

  // --------------------------------------------------------------- inventory
  const inventoryData = [
    { name: "L'Oréal Excellence 4.0", category: "Hair Colour", unit: "box", qty: 6, reorder: 8, cost: 220 },
    { name: "L'Oréal Excellence 5.3", category: "Hair Colour", unit: "box", qty: 9, reorder: 8, cost: 220 },
    { name: "L'Oréal Paris Casting Crème Gloss", category: "Hair Colour", unit: "box", qty: 3, reorder: 6, cost: 260 },
    { name: "Olaplex No. 3 Hair Perfector", category: "Hair Care", unit: "ml", qty: 500, reorder: 200, cost: 1200 },
    { name: "Parachute Coconut Oil", category: "Oils", unit: "litre", qty: 4, reorder: 2, cost: 340 },
    { name: "Sunsilk Shampoo 650ml", category: "Hair Care", unit: "bottle", qty: 12, reorder: 6, cost: 190 },
    { name: "Lotus Herbals WhiteGlow Face Mask", category: "Skincare", unit: "tube", qty: 5, reorder: 4, cost: 275 },
    { name: "Nail Polish – Red (O.P.I)", category: "Nails", unit: "pcs", qty: 2, reorder: 4, cost: 450 },
    { name: "Nitrile Gloves", category: "Supplies", unit: "box", qty: 1, reorder: 3, cost: 150 },
    { name: "Foil Sheets", category: "Supplies", unit: "roll", qty: 6, reorder: 3, cost: 90 },
  ] as const;

  for (const item of inventoryData) {
    await prisma.inventoryItem.create({
      data: {
        name: item.name,
        category: item.category,
        unit: item.unit,
        quantityOnHand: item.qty,
        reorderLevel: item.reorder,
        costPrice: item.cost,
        sellingPrice: round2(item.cost * 1.6),
      },
    });
  }

  // ------------------------------------------------------------------ offers
  await prisma.offer.createMany({
    data: [
      {
        title: "Refer a friend",
        description: "Get ₹200 off your next visit when a friend books their first appointment.",
        discountType: "FLAT",
        discountValue: 200,
        minSpend: 500,
        active: true,
      },
      {
        title: "Monsoon Bridal Special",
        description: "20% off all bridal packages this season.",
        discountType: "PERCENTAGE",
        discountValue: 20,
        minSpend: 10000,
        active: true,
      },
      {
        title: "Birthday month treat",
        description: "10% off any service during your birthday month.",
        discountType: "PERCENTAGE",
        discountValue: 10,
        minSpend: 0,
        active: true,
      },
    ],
  });

  // --------------------------------------------------------------- reminders
  // Reminders for tomorrow's confirmed bookings (scheduled ~24h before).
  for (const spec of apptSpecs) {
    if (spec.day !== 1 || spec.status !== "CONFIRMED") continue;
    const key = `${spec.client}-${spec.day}-${spec.time.join(":")}`;
    const appt = appointments[key];
    if (!appt) continue;
    const start = wall(y, m, d + 1, spec.time[0], spec.time[1]);
    await prisma.reminder.create({
      data: {
        appointmentId: appt.id,
        channel: "WHATSAPP",
        scheduledFor: new Date(start.getTime() - 24 * 60 * 60 * 1000),
        status: "SCHEDULED",
      },
    });
  }

  console.log("✅ Seeded Aroma Beauty & Hair Studio");
  console.log("   Login: owner@yoursalon.in / admin123 (or reception@yoursalon.in / admin123)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
