import { relations } from "drizzle-orm";
import { account, customerAddresses, passkey, session, user } from "./auth";
import { fabrics, items, services } from "./catalog";
import { courierZones, neighborhoods, zones } from "./coverage";
import {
  houseApplications,
  houseClosures,
  houseCoverage,
  houseExclusions,
  houseHours,
  houseItems,
  houseMembers,
  houseReviewEvents,
  houses,
  partnerOnboarding,
} from "./house";
import { courierProfiles, courierShifts, missions } from "./mission";
import { cashLedger, orderPhotos } from "./ops";
import { disputes, orderEvents, orderItems, orders } from "./order";
import {
  houseRatingStats,
  reviewReplies,
  reviewReports,
  reviews,
} from "./review";

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  passkeys: many(passkey),
  addresses: many(customerAddresses),
}));

export const customerAddressesRelations = relations(
  customerAddresses,
  ({ one }) => ({
    user: one(user, {
      fields: [customerAddresses.userId],
      references: [user.id],
    }),
    neighborhood: one(neighborhoods, {
      fields: [customerAddresses.neighborhoodId],
      references: [neighborhoods.id],
    }),
  }),
);

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const passkeyRelations = relations(passkey, ({ one }) => ({
  user: one(user, {
    fields: [passkey.userId],
    references: [user.id],
  }),
}));

export const zonesRelations = relations(zones, ({ many }) => ({
  neighborhoods: many(neighborhoods),
}));

export const neighborhoodsRelations = relations(
  neighborhoods,
  ({ one, many }) => ({
    zone: one(zones, {
      fields: [neighborhoods.zoneId],
      references: [zones.id],
    }),
    houses: many(houses),
    coverage: many(houseCoverage),
    addresses: many(customerAddresses),
  }),
);

export const housesRelations = relations(houses, ({ one, many }) => ({
  neighborhood: one(neighborhoods, {
    fields: [houses.neighborhoodId],
    references: [neighborhoods.id],
  }),
  members: many(houseMembers),
  hours: many(houseHours),
  closures: many(houseClosures),
  coverage: many(houseCoverage),
  items: many(houseItems),
  exclusions: many(houseExclusions),
  orders: many(orders),
  applications: many(houseApplications),
  reviewEvents: many(houseReviewEvents),
}));

export const houseReviewEventsRelations = relations(
  houseReviewEvents,
  ({ one }) => ({
    house: one(houses, {
      fields: [houseReviewEvents.houseId],
      references: [houses.id],
    }),
    performer: one(user, {
      fields: [houseReviewEvents.performedBy],
      references: [user.id],
    }),
  }),
);

export const partnerOnboardingRelations = relations(
  partnerOnboarding,
  ({ one }) => ({
    user: one(user, {
      fields: [partnerOnboarding.userId],
      references: [user.id],
    }),
  }),
);

export const houseApplicationsRelations = relations(
  houseApplications,
  ({ one }) => ({
    neighborhood: one(neighborhoods, {
      fields: [houseApplications.neighborhoodId],
      references: [neighborhoods.id],
    }),
    createdHouse: one(houses, {
      fields: [houseApplications.createdHouseId],
      references: [houses.id],
    }),
    reviewer: one(user, {
      fields: [houseApplications.reviewedBy],
      references: [user.id],
    }),
  }),
);

export const houseMembersRelations = relations(houseMembers, ({ one }) => ({
  house: one(houses, {
    fields: [houseMembers.houseId],
    references: [houses.id],
  }),
  user: one(user, { fields: [houseMembers.userId], references: [user.id] }),
}));

export const houseHoursRelations = relations(houseHours, ({ one }) => ({
  house: one(houses, { fields: [houseHours.houseId], references: [houses.id] }),
}));

export const houseClosuresRelations = relations(houseClosures, ({ one }) => ({
  house: one(houses, {
    fields: [houseClosures.houseId],
    references: [houses.id],
  }),
}));

export const houseCoverageRelations = relations(houseCoverage, ({ one }) => ({
  house: one(houses, {
    fields: [houseCoverage.houseId],
    references: [houses.id],
  }),
  neighborhood: one(neighborhoods, {
    fields: [houseCoverage.neighborhoodId],
    references: [neighborhoods.id],
  }),
}));

export const houseItemsRelations = relations(houseItems, ({ one }) => ({
  house: one(houses, { fields: [houseItems.houseId], references: [houses.id] }),
  service: one(services, {
    fields: [houseItems.serviceId],
    references: [services.id],
  }),
  item: one(items, { fields: [houseItems.itemId], references: [items.id] }),
  fabric: one(fabrics, {
    fields: [houseItems.fabricId],
    references: [fabrics.id],
  }),
}));

export const houseExclusionsRelations = relations(
  houseExclusions,
  ({ one }) => ({
    house: one(houses, {
      fields: [houseExclusions.houseId],
      references: [houses.id],
    }),
    item: one(items, {
      fields: [houseExclusions.itemId],
      references: [items.id],
    }),
    fabric: one(fabrics, {
      fields: [houseExclusions.fabricId],
      references: [fabrics.id],
    }),
  }),
);

export const courierProfilesRelations = relations(
  courierProfiles,
  ({ one, many }) => ({
    user: one(user, {
      fields: [courierProfiles.userId],
      references: [user.id],
    }),
    shifts: many(courierShifts),
    zones: many(courierZones),
  }),
);

export const courierShiftsRelations = relations(courierShifts, ({ one }) => ({
  profile: one(courierProfiles, {
    fields: [courierShifts.courierId],
    references: [courierProfiles.userId],
  }),
}));

export const courierZonesRelations = relations(courierZones, ({ one }) => ({
  profile: one(courierProfiles, {
    fields: [courierZones.courierId],
    references: [courierProfiles.userId],
  }),
  zone: one(zones, { fields: [courierZones.zoneId], references: [zones.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(user, { fields: [orders.customerId], references: [user.id] }),
  house: one(houses, { fields: [orders.houseId], references: [houses.id] }),
  neighborhood: one(neighborhoods, {
    fields: [orders.neighborhoodId],
    references: [neighborhoods.id],
  }),
  items: many(orderItems),
  events: many(orderEvents),
  missions: many(missions),
  photos: many(orderPhotos),
  disputes: many(disputes),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  houseItem: one(houseItems, {
    fields: [orderItems.houseItemId],
    references: [houseItems.id],
  }),
  service: one(services, {
    fields: [orderItems.serviceId],
    references: [services.id],
  }),
  item: one(items, { fields: [orderItems.itemId], references: [items.id] }),
  fabric: one(fabrics, {
    fields: [orderItems.fabricId],
    references: [fabrics.id],
  }),
}));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, {
    fields: [orderEvents.orderId],
    references: [orders.id],
  }),
  actor: one(user, { fields: [orderEvents.actorId], references: [user.id] }),
  onBehalfOfHouse: one(houses, {
    fields: [orderEvents.onBehalfOfHouseId],
    references: [houses.id],
  }),
}));

export const missionsRelations = relations(missions, ({ one, many }) => ({
  order: one(orders, { fields: [missions.orderId], references: [orders.id] }),
  courier: one(user, { fields: [missions.courierId], references: [user.id] }),
  photos: many(orderPhotos),
}));

export const disputesRelations = relations(disputes, ({ one, many }) => ({
  order: one(orders, { fields: [disputes.orderId], references: [orders.id] }),
  photos: many(orderPhotos),
}));

export const orderPhotosRelations = relations(orderPhotos, ({ one }) => ({
  order: one(orders, {
    fields: [orderPhotos.orderId],
    references: [orders.id],
  }),
  orderItem: one(orderItems, {
    fields: [orderPhotos.orderItemId],
    references: [orderItems.id],
  }),
  mission: one(missions, {
    fields: [orderPhotos.missionId],
    references: [missions.id],
  }),
  dispute: one(disputes, {
    fields: [orderPhotos.disputeId],
    references: [disputes.id],
  }),
}));

export const cashLedgerRelations = relations(cashLedger, ({ one }) => ({
  order: one(orders, { fields: [cashLedger.orderId], references: [orders.id] }),
  mission: one(missions, {
    fields: [cashLedger.missionId],
    references: [missions.id],
  }),
  house: one(houses, { fields: [cashLedger.houseId], references: [houses.id] }),
  courier: one(user, { fields: [cashLedger.courierId], references: [user.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  order: one(orders, { fields: [reviews.orderId], references: [orders.id] }),
  house: one(houses, { fields: [reviews.houseId], references: [houses.id] }),
  customer: one(user, { fields: [reviews.customerId], references: [user.id] }),
  reply: one(reviewReplies),
  reports: many(reviewReports),
}));

export const reviewRepliesRelations = relations(reviewReplies, ({ one }) => ({
  review: one(reviews, {
    fields: [reviewReplies.reviewId],
    references: [reviews.id],
  }),
  house: one(houses, {
    fields: [reviewReplies.houseId],
    references: [houses.id],
  }),
  author: one(user, {
    fields: [reviewReplies.authorId],
    references: [user.id],
  }),
}));

export const reviewReportsRelations = relations(reviewReports, ({ one }) => ({
  review: one(reviews, {
    fields: [reviewReports.reviewId],
    references: [reviews.id],
  }),
  reporter: one(user, {
    fields: [reviewReports.reporterId],
    references: [user.id],
  }),
}));

export const houseRatingStatsRelations = relations(
  houseRatingStats,
  ({ one }) => ({
    house: one(houses, {
      fields: [houseRatingStats.houseId],
      references: [houses.id],
    }),
  }),
);
