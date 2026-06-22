/**
 * Personal-data-breach notification builder.
 *
 * DPDP requires notifying the Data Protection Board of India (DPBI) and affected
 * data principals, with a forensic report, within 72 hours. This turns a breach
 * record into ready-to-send notification text. Pure + unit-tested.
 */
import { GRIEVANCE_OFFICER } from "@/lib/consent";

export interface BreachInput {
  detectedAt: Date;
  summary: string;
  natureOfData: string;
  approxAffected: number;
  mitigation?: string | null;
}

export interface BreachNotifications {
  /** Hours remaining in the 72-hour window from detection. */
  hoursRemaining: number;
  dpbi: string;
  users: string;
}

export function buildBreachNotifications(b: BreachInput, now: Date = new Date()): BreachNotifications {
  const elapsedHrs = (now.getTime() - b.detectedAt.getTime()) / 3_600_000;
  const hoursRemaining = Math.max(0, Math.round((72 - elapsedHrs) * 10) / 10);
  const detected = b.detectedAt.toISOString();
  const mitigation = b.mitigation?.trim() || "Investigation ongoing; affected credentials/keys rotated.";

  const dpbi = [
    "To: Data Protection Board of India (DPBI)",
    "Subject: Personal Data Breach Notification — ScamCheck India",
    "",
    `Date/time of detection: ${detected}`,
    `Nature of the breach: ${b.summary}`,
    `Categories of personal data involved: ${b.natureOfData}`,
    `Approximate number of data principals affected: ${b.approxAffected}`,
    `Mitigation measures taken: ${mitigation}`,
    "",
    "A full forensic report (root cause, scope, remediation, prevention) is " +
      "attached / will follow within the 72-hour window.",
    `Grievance Officer: ${GRIEVANCE_OFFICER.name} <${GRIEVANCE_OFFICER.email}>`,
  ].join("\n");

  const users = [
    "Subject: Important security notice about your ScamCheck India data",
    "",
    "We are writing to inform you of a data security incident that may have " +
      "affected some of your information.",
    `What happened: ${b.summary}`,
    `What data was involved: ${b.natureOfData}`,
    `What we are doing: ${mitigation}`,
    "What you can do: stay alert to suspicious messages; if you reused your " +
      "email password elsewhere, change it.",
    `Questions: contact our Grievance Officer at ${GRIEVANCE_OFFICER.email}.`,
  ].join("\n");

  return { hoursRemaining, dpbi, users };
}
