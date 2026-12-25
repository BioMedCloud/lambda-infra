import { BatchClient } from "@aws-sdk/client-batch";
import { Context } from "aws-lambda";
import { handler } from "../src/biomed-batch-trigger";

const batch_payload = { bucket: "b", config: { pixel_size: 0.1 } };
let send: jest.SpyInstance;

beforeEach(() => {
  send = jest
    .spyOn(BatchClient.prototype, "send")
    .mockImplementation(async () => ({ jobId: "job-1" }));
  jest.spyOn(console, "log").mockImplementation();
  jest.spyOn(console, "warn").mockImplementation();
});

afterEach(() => {
  delete process.env.SIZE_AWARE_SELECTION;
  jest.restoreAllMocks();
});

const trigger = (event: object) =>
  handler({ task_type: "two_d_gaussian", batch_payload, ...event }, {} as Context, () => {});

test("submits to the selected queue and records the selection", async () => {
  const response = await trigger({ input_file_size_bytes: 2 * 1024 ** 3 });
  const expected = {
    jobQueue: "BioMedCloudG6XlargeJobQueue",
    jobDefinition: "BioMedCloudTwoDGaussianG6XlargeJobDefinition",
  };
  expect(response).toEqual({ jobId: "job-1", resourceTier: "medium", ...expected });
  expect(send.mock.calls[0][0].input).toEqual({
    ...expected,
    jobName: "BioMedTwoDGaussianJob",
    containerOverrides: {
      environment: [
        { name: "PAYLOAD", value: JSON.stringify(batch_payload) },
        { name: "RESOURCE_TIER", value: "medium" },
        { name: "INPUT_FILE_SIZE_BYTES", value: "2147483648" },
      ],
    },
  });
  expect(console.log).toHaveBeenCalledWith(expect.stringContaining('"tier":"medium"'));
});

test("an event without size (older backend) uses the default queue and logs a warning", async () => {
  await trigger({});
  expect(send.mock.calls[0][0].input).toMatchObject({
    jobQueue: "BioMedJobQueue",
    jobDefinition: "BioMedTwoDGaussianJobDefinition",
  });
  expect(console.warn).toHaveBeenCalled();
});

test("SIZE_AWARE_SELECTION=false uses the default queue", async () => {
  process.env.SIZE_AWARE_SELECTION = "false";
  await trigger({ input_file_size_bytes: 1 });
  expect(send.mock.calls[0][0].input.jobQueue).toBe("BioMedJobQueue");
});
