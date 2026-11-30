import { collection, doc, getDocs, limit, orderBy, query, Timestamp, updateDoc, where, type DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Member, Membership } from "@/types/member";

/** How many of the newest members the page loads. Search by full email finds anyone beyond that. */
export const MEMBERS_PAGE_SIZE = 200;

function toMember(id: string, d: DocumentData): Member {
  return {
    id,
    email: d.email ?? "",
    displayName: d.displayName || d.email || "Member",
    photoURL: d.photoURL ?? null,
    membership: d.membership ?? null,
    createdAt: d.createdAt ?? null,
    lastLoginAt: d.lastLoginAt ?? null,
  };
}

export async function listMembers(): Promise<Member[]> {
  const snap = await getDocs(query(collection(db, "users"), orderBy("createdAt", "desc"), limit(MEMBERS_PAGE_SIZE)));
  return snap.docs.map((d) => toMember(d.id, d.data()));
}

/** Exact email lookup (for members older than the newest MEMBERS_PAGE_SIZE). */
export async function findMembersByEmail(email: string): Promise<Member[]> {
  const snap = await getDocs(query(collection(db, "users"), where("email", "==", email.trim()), limit(5)));
  return snap.docs.map((d) => toMember(d.id, d.data()));
}

/** Premium right now — mirrors the public site's check. */
export function isPremiumActive(m: Membership | null): boolean {
  return !!m && m.status === "active" && !!m.expiresAt && m.expiresAt.toMillis() > Date.now();
}

/** Gives (or extends) Premium until `until`. Admin or above only (firestore.rules). */
export async function grantPremium(uid: string, until: Date, staffUid: string, note: string | null): Promise<Membership> {
  const membership: Membership = {
    planId: "admin",
    status: "active",
    startedAt: Timestamp.now(),
    expiresAt: Timestamp.fromDate(until),
    source: "admin",
    subscriptionId: null,
    autoRenew: false,
    grantedBy: staffUid,
    note: note || null,
  };
  await updateDoc(doc(db, "users", uid), { membership });
  return membership;
}

/** Removes Premium straight away. Doesn't cancel a Dodo subscription — that has to be cancelled in Dodo. */
export async function removePremium(uid: string): Promise<void> {
  await updateDoc(doc(db, "users", uid), { membership: null });
}
