import "server-only";

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAtIso: string;
}

const globalForAudit = globalThis as typeof globalThis & {
  __kp666AuditLogs?: AuditLogEntry[];
};

const inMemoryAuditLogs: AuditLogEntry[] =
  globalForAudit.__kp666AuditLogs ?? (globalForAudit.__kp666AuditLogs = []);

export function recordAuditLog(params: {
  actorUserId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${inMemoryAuditLogs.length + 1}`,
    actorUserId: params.actorUserId,
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    metadata: params.metadata ?? {},
    createdAtIso: new Date().toISOString(),
  };
  inMemoryAuditLogs.unshift(entry);
  return entry;
}

export function listRecentAuditLogs(limit = 20): AuditLogEntry[] {
  return inMemoryAuditLogs.slice(0, limit);
}
