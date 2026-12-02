// Guest Demo mode — lightweight, session-scoped. Guests never touch private
// student data; they get a stable pseudo-id so the backend can rate-limit.

const KEY = "stuvity_guest";
const ID_KEY = "stuvity_guest_id";

export function startGuest(): string {
  const id = crypto.randomUUID();
  sessionStorage.setItem(KEY, "1");
  sessionStorage.setItem(ID_KEY, id);
  return id;
}

export function endGuest() {
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem(ID_KEY);
}

export function isGuestMode(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(KEY) === "1";
}

export function guestId(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(ID_KEY);
}
