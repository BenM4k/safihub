import type { OrderStatus } from "@/services/db/schema";

export type OrderStatusTranslationKey =
  | "awaiting_confirmation"
  | "created"
  | "accepted"
  | "pickup_assigned"
  | "pickup_in_progress"
  | "picked_up"
  | "received"
  | "price_adjusted"
  | "washing"
  | "ready"
  | "delivery_slot_confirmed"
  | "delivery_assigned"
  | "delivery_in_progress"
  | "delivered"
  | "rejected"
  | "expired"
  | "cancelled"
  | "pickup_failed"
  | "price_declined"
  | "delivery_failed"
  | "disputed";

export interface OrderStatusMeta {
  key: OrderStatusTranslationKey;
  className: string;
}

const KNOWN_STATUSES: Record<OrderStatus, OrderStatusMeta> = {
  awaiting_confirmation: {
    key: "awaiting_confirmation",
    className: "bg-warning/10 text-warning border-warning/30",
  },
  created: {
    key: "created",
    className: "bg-warning/10 text-warning border-warning/30",
  },
  accepted: {
    key: "accepted",
    className: "bg-primary/10 text-primary border-primary/25",
  },
  pickup_assigned: {
    key: "pickup_assigned",
    className: "bg-secondary text-secondary-foreground border-border",
  },
  pickup_in_progress: {
    key: "pickup_in_progress",
    className: "bg-primary/10 text-primary border-primary/25",
  },
  picked_up: {
    key: "picked_up",
    className: "bg-secondary text-secondary-foreground border-border",
  },
  received: {
    key: "received",
    className: "bg-secondary text-secondary-foreground border-border",
  },
  price_adjusted: {
    key: "price_adjusted",
    className: "bg-warning/15 text-warning border-warning/35 font-bold",
  },
  washing: {
    key: "washing",
    className: "bg-primary/10 text-primary border-primary/25",
  },
  ready: {
    key: "ready",
    className: "bg-success/10 text-success border-success/30",
  },
  delivery_slot_confirmed: {
    key: "delivery_slot_confirmed",
    className: "bg-primary/10 text-primary border-primary/25",
  },
  delivery_assigned: {
    key: "delivery_assigned",
    className: "bg-secondary text-secondary-foreground border-border",
  },
  delivery_in_progress: {
    key: "delivery_in_progress",
    className: "bg-primary/10 text-primary border-primary/25",
  },
  delivered: {
    key: "delivered",
    className: "bg-success/10 text-success border-success/30 font-bold",
  },
  rejected: {
    key: "rejected",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  expired: {
    key: "expired",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  cancelled: {
    key: "cancelled",
    className: "bg-muted text-muted-foreground border-border",
  },
  pickup_failed: {
    key: "pickup_failed",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  price_declined: {
    key: "price_declined",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  delivery_failed: {
    key: "delivery_failed",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  disputed: {
    key: "disputed",
    className: "bg-destructive/10 text-destructive border-destructive/25 font-bold",
  },
};

export function getOrderStatusMeta(status: string): OrderStatusMeta | null {
  if (Object.prototype.hasOwnProperty.call(KNOWN_STATUSES, status)) {
    return KNOWN_STATUSES[status as OrderStatus];
  }
  return null;
}
