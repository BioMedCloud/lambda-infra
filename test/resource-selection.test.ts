import {
  BYTES_PER_GB,
  SelectionTable,
  selectResources,
  validateTable,
} from "../src/resource-selection";

const GB = BYTES_PER_GB;

test.each([
  [1, "small", "c7i.xlarge"],
  [0.75 * GB - 1, "small", "c7i.xlarge"],
  [0.75 * GB, "small", "c7i.xlarge"],
  [0.75 * GB + 1, "medium", "g6.xlarge"],
  [5 * GB - 1, "medium", "g6.xlarge"],
  [5 * GB, "medium", "g6.xlarge"],
  [5 * GB + 1, "large", "g6.4xlarge"],
])("2D Gaussian, %d bytes: %s", (size, tier, instanceType) => {
  expect(selectResources("two_d_gaussian", size)).toMatchObject({
    tier,
    instanceType,
    reason: "size",
  });
});

// sizes in the benchmark workbook, in GB
test.each([
  [0.2503, "small"],
  [0.4946, "small"],
  [0.9722, "medium"],
  [2, "medium"],
  [4, "medium"],
  [8, "large"],
  [15.9, "large"],
])("benchmark dataset of %d GB: %s", (sizeGB, tier) => {
  expect(selectResources("two_d_gaussian", Math.round(sizeGB * GB)).tier).toBe(tier);
});

test.each([undefined, null, 0, -1, NaN, Infinity, "1000"])(
  "unknown size (%p) uses the default queue",
  (size) => {
    expect(selectResources("two_d_gaussian", size)).toEqual({
      tier: "default",
      jobQueue: "BioMedJobQueue",
      jobDefinition: "BioMedTwoDGaussianJobDefinition",
      reason: "size_unknown",
    });
  },
);

test.each([
  ["inspr_biplane", "BioMedInsprBiplaneJobDefinition"],
  ["mock", "BioMedMockJobDefinition"],
])("%s has no benchmark and uses the default queue", (taskType, jobDefinition) => {
  expect(selectResources(taskType, 10 * GB)).toEqual({
    tier: "default",
    jobQueue: "BioMedJobQueue",
    jobDefinition,
    reason: "algorithm_not_profiled",
  });
});

test("selection can be disabled", () => {
  expect(selectResources("two_d_gaussian", GB, false)).toMatchObject({
    jobQueue: "BioMedJobQueue",
    reason: "disabled",
  });
});

test.each([[[5, 0.75, null]], [[0.75, 5]], [[null, 5]], [[]]])(
  "invalid tiers %p are rejected",
  (bounds) => {
    const tiers = bounds.map((maxSizeGB) => ({
      tier: "t",
      maxSizeGB,
      instanceType: "i",
      jobQueue: "q",
      jobDefinition: "d",
    }));
    const table: SelectionTable = { default: { jobQueue: "q" }, algorithms: { a: tiers } };
    expect(() => validateTable(table)).toThrow("Invalid tiers");
  },
);
