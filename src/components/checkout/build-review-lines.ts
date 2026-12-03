import type { CartItem } from "@/lib/stores/cart-store";
import type { CartEstimateResult } from "@/services/order";

export interface ReviewLineItem {
  key: string;
  quantity: number;
  itemName?: string;
  serviceName?: string;
  fabricName?: string;
  unitPrice: number;
  lineTotal: number;
}

export interface BuildReviewLinesResult {
  lines: ReviewLineItem[];
  isComplete: boolean;
}

function lineKey(serviceId: string, itemId: string, fabricId: string): string {
  return `${serviceId}:${itemId}:${fabricId}`;
}

/**
 * Combines cart item labels with server-calculated unit prices and line totals.
 * Never calculates prices on the client; marks incomplete if any line lacks an estimate.
 */
export function buildReviewLines(
  cartItems: CartItem[],
  estimateItems: CartEstimateResult["items"]
): BuildReviewLinesResult {
  const estimateMap = new Map(
    estimateItems.map((item) => [
      lineKey(item.serviceId, item.itemId, item.fabricId),
      item,
    ])
  );

  const lines: ReviewLineItem[] = [];
  let isComplete = cartItems.length > 0;

  for (const cartItem of cartItems) {
    const key = lineKey(cartItem.serviceId, cartItem.itemId, cartItem.fabricId);
    const est = estimateMap.get(key);
    if (!est) {
      isComplete = false;
      continue;
    }

    lines.push({
      key,
      quantity: cartItem.quantity,
      itemName: cartItem.itemName,
      serviceName: cartItem.serviceName,
      fabricName: cartItem.fabricName,
      unitPrice: est.unitPrice,
      lineTotal: est.lineTotal,
    });
  }

  return { lines, isComplete };
}
