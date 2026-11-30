import type {
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
} from "firebase/firestore";
import type { AdminUser } from "@/types/admin";
import type { Category } from "@/types/category";
import type { Company } from "@/types/company";
import type { Job } from "@/types/job";
import type { Review } from "@/types/review";

function makeConverter<T extends { id: string }>(): FirestoreDataConverter<T> {
  return {
    toFirestore(value: T) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- destructure id off to build the write payload
      const { id: _id, ...rest } = value;
      return rest;
    },
    fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): T {
      return { id: snapshot.id, ...snapshot.data(options) } as T;
    },
  };
}

export const jobConverter = makeConverter<Job>();
const baseCategoryConverter = makeConverter<Category>();
/** Categories saved before the Premium switch existed have no `premium` field: they were all Premium. */
export const categoryConverter: FirestoreDataConverter<Category> = {
  toFirestore: baseCategoryConverter.toFirestore,
  fromFirestore(snapshot, options) {
    const c = baseCategoryConverter.fromFirestore(snapshot, options);
    return { ...c, premium: c.premium !== false };
  },
};
export const companyConverter = makeConverter<Company>();
export const reviewConverter = makeConverter<Review>();

export const adminConverter: FirestoreDataConverter<AdminUser> = {
  toFirestore(value: AdminUser) {
    return { ...value };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): AdminUser {
    return { uid: snapshot.id, ...snapshot.data(options) } as AdminUser;
  },
};
