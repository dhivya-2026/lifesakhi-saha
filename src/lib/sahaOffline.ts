const SCHEDULE_CACHE_KEY = "lifesakhi_saha_schedule_cache_v1";
const CHECKLIST_QUEUE_KEY = "lifesakhi_saha_checklist_queue_v1";

export interface QueuedChecklistItem {
  id: string;
  booking_id: string;
  attendant_id: string;
  checklist_item_id: string | null;
  item_label: string;
  queued_at: string;
}

export function cacheNonSensitiveAssignments(assignments: any[]): void {
  try {
    const minimal = assignments.slice(0, 15).map((a) => ({
      assignment_id: a.assignment_id,
      booking_id: a.booking_id,
      service_category: a.service_category,
      city: a.city,
      start_date: a.start_date,
      start_time: a.start_time,
      duration: a.duration,
      assignment_status: a.assignment_status,
      booking_status: a.booking_status,
    }));
    localStorage.setItem(
      SCHEDULE_CACHE_KEY,
      JSON.stringify({ updatedAt: new Date().toISOString(), items: minimal })
    );
  } catch {
    // Ignore quota errors cleanly
  }
}

export function readCachedAssignments(): any[] {
  try {
    const raw = localStorage.getItem(SCHEDULE_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export function enqueueChecklistUpdate(item: Omit<QueuedChecklistItem, "id" | "queued_at">): QueuedChecklistItem[] {
  const existing = getQueuedChecklists();
  // Deduplicate identical checklist item queued for same booking
  if (existing.some((x) => x.booking_id === item.booking_id && x.item_label === item.item_label)) {
    return existing;
  }
  const next: QueuedChecklistItem[] = [
    ...existing,
    { ...item, id: `Q-${Date.now().toString(36)}`, queued_at: new Date().toISOString() },
  ];
  try {
    localStorage.setItem(CHECKLIST_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function getQueuedChecklists(): QueuedChecklistItem[] {
  try {
    const raw = localStorage.getItem(CHECKLIST_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function removeQueuedChecklist(id: string): QueuedChecklistItem[] {
  const next = getQueuedChecklists().filter((x) => x.id !== id);
  try {
    localStorage.setItem(CHECKLIST_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearSahaLocalCache(): void {
  try {
    localStorage.removeItem(SCHEDULE_CACHE_KEY);
    localStorage.removeItem(CHECKLIST_QUEUE_KEY);
  } catch {
    // Ignore
  }
}
