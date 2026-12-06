"use server";

import { clientIpHash } from "@/server/http";
import { requestDiagnosticReport, submitDiagnostic } from "@/features/diagnostic/service";

export async function submitDiagnosticAction(input: unknown) {
  return submitDiagnostic(input, await clientIpHash());
}

/** prescriberCode provient du lien de parrainage (?ref=), sans cookie ni traceur. */
export async function requestReportAction(input: {
  token: string;
  email: string;
  company?: string;
  consent: boolean;
  marketing: boolean;
  prescriberCode?: string;
}) {
  return requestDiagnosticReport(input, await clientIpHash());
}
