export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export function initialOf(value) {
  return (String(value || "").trim().charAt(0) || "A").toUpperCase();
}

export function displayName(user) {
  if (!user) return "";
  return user.name || user.username || user.email || "";
}
