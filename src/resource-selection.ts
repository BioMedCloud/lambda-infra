import table from "../config/resource-selection.json";

/**
 * 1 GB = 1024^3 bytes, the convention used by the benchmark
 * (its "Datasets" sheet lists the 256.3 MB archive as 0.2503 GB, i.e. 256.3 / 1024).
 */
export const BYTES_PER_GB = 1024 ** 3;

export interface Tier {
  tier: string;
  /** Inclusive upper bound of the size of the input archive. `null` means no upper bound. */
  maxSizeGB: number | null;
  instanceType: string;
  jobQueue: string;
  jobDefinition: string;
}

export interface SelectionTable {
  default: { jobQueue: string };
  /** Benchmarked algorithms only. Tiers are in ascending order of size. */
  algorithms: Record<string, Tier[]>;
}

export interface Selection {
  tier: string;
  instanceType?: string;
  jobQueue: string;
  jobDefinition: string;
  reason: "size" | "size_unknown" | "algorithm_not_profiled" | "disabled";
}

function snakeToPascalCase(str: string): string {
  return str
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

export function getAlgorithmName(taskType: string): string {
  return snakeToPascalCase(taskType);
}

/** Throw if the tiers of an algorithm don't cover every size exactly once. */
export function validateTable(selectionTable: SelectionTable): void {
  for (const [algorithm, tiers] of Object.entries(selectionTable.algorithms)) {
    let previous = 0;
    tiers.forEach(({ maxSizeGB }, i) => {
      const isLast = i === tiers.length - 1;
      if (isLast ? maxSizeGB !== null : maxSizeGB === null || maxSizeGB <= previous) {
        throw new Error(
          `Invalid tiers of ${algorithm}: maxSizeGB must be ascending, and null only in the last tier`,
        );
      }
      previous = maxSizeGB ?? previous;
    });
    if (tiers.length === 0) {
      throw new Error(`Invalid tiers of ${algorithm}: at least one tier is needed`);
    }
  }
}

validateTable(table);

export function selectResources(
  taskType: string,
  sizeBytes: unknown,
  enabled = true,
  selectionTable: SelectionTable = table,
): Selection {
  const fallback = (reason: Selection["reason"]): Selection => ({
    tier: "default",
    jobQueue: selectionTable.default.jobQueue,
    jobDefinition: `BioMed${getAlgorithmName(taskType)}JobDefinition`,
    reason,
  });

  const tiers = Object.prototype.hasOwnProperty.call(selectionTable.algorithms, taskType)
    ? selectionTable.algorithms[taskType]
    : undefined;
  if (!tiers) return fallback("algorithm_not_profiled");
  if (!enabled) return fallback("disabled");
  if (typeof sizeBytes !== "number" || !Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return fallback("size_unknown");
  }

  const selected = tiers.find(
    ({ maxSizeGB }) => maxSizeGB === null || sizeBytes <= maxSizeGB * BYTES_PER_GB,
  )!;
  const { tier, instanceType, jobQueue, jobDefinition } = selected;
  return { tier, instanceType, jobQueue, jobDefinition, reason: "size" };
}
