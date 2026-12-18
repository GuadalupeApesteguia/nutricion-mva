// Hash del texto de consentimiento (solo servidor).
import { createHash } from "node:crypto";
import { consentTextFor } from "@/config/legal";

export function consentHash(context: "booking" | "patient_area", isMinor: boolean): string {
  return createHash("sha256").update(consentTextFor(context, isMinor), "utf8").digest("hex");
}
