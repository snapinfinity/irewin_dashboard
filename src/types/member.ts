import type { Timestamp } from "firebase/firestore";

/** Premium on a member's users/{uid} doc. Written by the public site's server (Dodo payments) or by admins here. */
export interface Membership {
  /** "1h" | "1w" | "3m" for paid plans, "admin" when granted from this dashboard. */
  planId: string;
  status: "active" | "cancelled" | "on_hold";
  startedAt: Timestamp | null;
  expiresAt: Timestamp | null;
  /** "dodo" / "dodo_test" = paid, "admin" = granted here, "test" = old manual test data. */
  source: string;
  subscriptionId?: string | null;
  autoRenew?: boolean;
  grantedBy?: string | null;
  note?: string | null;
}

/** A visitor account from the public IREWIN site (users collection, id = Firebase Auth uid). */
export interface Member {
  id: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  membership: Membership | null;
  createdAt: Timestamp | null;
  lastLoginAt: Timestamp | null;
}
