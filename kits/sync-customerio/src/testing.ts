import type { DocumentSnapshot } from "firebase-functions/v2/firestore";

export function fakeSnapshot(data?: Record<string, any>): DocumentSnapshot {
  return {
    exists: data !== undefined,
    data: () => data,
    get: (field: string) => data?.[field],
  } as unknown as DocumentSnapshot;
}
