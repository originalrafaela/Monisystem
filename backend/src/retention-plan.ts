import { RETENTION } from './core';

/** Offline planning only. This module has no database/storage client or write path. */
export interface RetentionCandidate {
  readonly reportId: string;
  readonly createdAt: number;
  readonly deleteAfter: number;
  readonly deletionState: string;
  readonly uploadId: string | null;
  readonly photoAvailable: boolean;
  readonly cleanupPending: boolean;
}
export function planRetention(candidates: readonly RetentionCandidate[], now: number) {
  return candidates.map(item => {
    const proposedDeleteAfter = item.createdAt + RETENTION;
    const reason = item.deletionState !== 'retained' || item.cleanupPending ? 'deletion-in-progress'
      : !item.photoAvailable || !item.uploadId ? 'photo-unavailable'
      : item.deleteAfter <= now ? 'already-expired'
      : proposedDeleteAfter <= item.deleteAfter ? 'already-compatible' : null;
    return { reportId: item.reportId, action: reason ? 'skip' as const : 'propose' as const, reason,
      proposedDeleteAfter, uploadId: item.uploadId,
      // Execution must atomically coordinate these records after separate authorization.
      relatedRecords: ['report', 'upload', 'operation', 'incident'] as const };
  });
}
