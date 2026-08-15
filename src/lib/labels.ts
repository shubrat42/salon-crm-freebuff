/** Maps enum values to Badge tone names for consistent UI coloring. */

export function appointmentTone(status: string): string {
  switch (status) {
    case "BOOKED":
      return "sky";
    case "CONFIRMED":
      return "violet";
    case "IN_PROGRESS":
      return "amber";
    case "COMPLETED":
      return "emerald";
    case "CANCELLED":
      return "stone";
    case "NO_SHOW":
      return "red";
    default:
      return "stone";
  }
}

export function paymentTone(status: string): string {
  switch (status) {
    case "PAID":
      return "emerald";
    case "PARTIAL":
      return "amber";
    case "PENDING":
      return "rose";
    case "REFUNDED":
      return "stone";
    default:
      return "stone";
  }
}

export function membershipTone(tier: string): string {
  switch (tier) {
    case "PLATINUM":
      return "violet";
    case "GOLD":
      return "amber";
    case "SILVER":
      return "stone";
    default:
      return "stone";
  }
}

export function roleLabel(role: string): string {
  return role.replaceAll("_", " ").toLowerCase();
}

export function humanize(s: string): string {
  return s.replaceAll("_", " ").toLowerCase();
}
