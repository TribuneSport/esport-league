const VIDEO_HOSTS = ["twitch.tv", "youtube.com", "youtu.be"];

export const EVIDENCE_TYPES = ["VIDEO", "SCREENSHOT", "OTHER"] as const;
export type EvidenceTypeValue = (typeof EVIDENCE_TYPES)[number];

export function isEvidenceType(value: string): value is EvidenceTypeValue {
  return (EVIDENCE_TYPES as readonly string[]).includes(value);
}

function isVideoHost(hostname: string): boolean {
  return VIDEO_HOSTS.some((h) => hostname === h || hostname.endsWith("." + h));
}

export function parseEvidenceUrl(
  raw: string,
  type: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const value = raw.trim();
  if (value.length === 0 || value.length > 300) {
    return { ok: false, error: "Le lien doit contenir entre 1 et 300 caractères." };
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: "Ce lien n’est pas valide." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Le lien doit commencer par https://." };
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return { ok: false, error: "Le lien ne doit pas contenir d’identifiants." };
  }
  if (type === "VIDEO" && !isVideoHost(parsed.hostname.toLowerCase())) {
    return { ok: false, error: "Pour une vidéo, utilise un lien Twitch ou YouTube." };
  }

  return { ok: true, url: parsed.toString() };
}