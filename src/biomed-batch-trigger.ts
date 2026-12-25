import { Handler } from "aws-lambda";
import {
  BatchClient,
  SubmitJobCommand,
  SubmitJobCommandInput,
} from "@aws-sdk/client-batch";
import { getAlgorithmName, selectResources } from "./resource-selection";

// Keep this definition up to date with backend.
interface TriggerEvent {
  task_type: string;
  // Size of the input archive, read from storage by the backend. Missing or null if unknown.
  input_file_size_bytes?: number | null;
  batch_payload: Record<string, unknown>;
}

export const handler: Handler<
  TriggerEvent,
  {
    jobId: string | undefined;
    resourceTier: string;
    jobQueue: string;
    jobDefinition: string;
  }
> = async (event, context) => {
  console.log("Handler's input: \n" + JSON.stringify(event, null, 2));
  const algName = getAlgorithmName(event.task_type);
  // Set this environment variable to "false" to send every job to the default queue.
  const enabled = process.env.SIZE_AWARE_SELECTION !== "false";
  const sizeBytes = event.input_file_size_bytes;
  const selection = selectResources(event.task_type, sizeBytes, enabled);
  if (selection.reason === "size_unknown") {
    console.warn(
      `Input file size is unknown (${sizeBytes}), using the default queue`,
    );
  }
  const client = new BatchClient();
  const input: SubmitJobCommandInput = {
    jobDefinition: selection.jobDefinition,
    jobName: `BioMed${algName}Job`,
    jobQueue: selection.jobQueue,
    containerOverrides: {
      // Use environment variables to pass arguments
      // to the algorithm running in the container.
      environment: [
        // Bundle all parameters in just one single environment variable,
        // so that this code doesn't need any change (and redeployment) when new parameters are added.
        {
          name: "PAYLOAD",
          value: JSON.stringify(event.batch_payload),
        },
        // Not used by the algorithms. They are visible in the details of the Batch job,
        // so that the selection can be checked afterwards.
        { name: "RESOURCE_TIER", value: selection.tier },
        { name: "INPUT_FILE_SIZE_BYTES", value: String(sizeBytes ?? "unknown") },
      ],
    },
  };
  const command = new SubmitJobCommand(input);
  const response = await client.send(command);
  console.log(
    "Resource selection: " +
      JSON.stringify({
        jobId: response.jobId,
        taskType: event.task_type,
        inputFileSizeBytes: sizeBytes ?? null,
        ...selection,
      }),
  );
  return {
    jobId: response.jobId,
    resourceTier: selection.tier,
    jobQueue: selection.jobQueue,
    jobDefinition: selection.jobDefinition,
  };
};
