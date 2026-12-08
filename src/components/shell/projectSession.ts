import { CalculationInput, CalculationOutput } from '../../types/dfmsph';

export interface ProjectStatusMessage {
  type: 'success' | 'danger';
  text: string;
}

/**
 * Validates and extracts a CalculationInput from either a saved NucleoFold
 * session object (`{ input, ... }`) or a bare CalculationInput JSON payload.
 */
export function parseImportedProjectJson(rawText: string): CalculationInput {
  const parsed: unknown = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON root must be an object.');
  }

  const record = parsed as Record<string, unknown>;
  const candidate =
    record.input && typeof record.input === 'object'
      ? (record.input as Record<string, unknown>)
      : record;

  const proj = candidate.proj as Record<string, unknown> | undefined;
  const targ = candidate.targ as Record<string, unknown> | undefined;

  const isValidNucleus = (n: Record<string, unknown> | undefined) =>
    Boolean(
      n &&
        typeof n.name === 'string' &&
        typeof n.Z === 'number' &&
        Number.isFinite(n.Z) &&
        typeof n.A === 'number' &&
        Number.isFinite(n.A)
    );

  if (
    !isValidNucleus(proj) ||
    !isValidNucleus(targ) ||
    typeof candidate.nnType !== 'string' ||
    typeof candidate.energyLab !== 'number' ||
    !Number.isFinite(candidate.energyLab)
  ) {
    throw new Error(
      'Invalid project file: expected a NucleoFold session or CalculationInput with proj, targ, nnType, and energyLab.'
    );
  }

  return candidate as unknown as CalculationInput;
}

/**
 * Triggers a browser download of the current NucleoFold session as JSON.
 */
export function downloadSessionJson(
  input: CalculationInput,
  output: CalculationOutput | null
): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `nucleofold-session-${dateStamp}.json`;
  const payload = {
    app: 'NucleoFold',
    version: 1,
    savedAt: new Date().toISOString(),
    input,
    output,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}
