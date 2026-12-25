import { Handler } from "aws-lambda";
import {
  BatchClient,
  TerminateJobCommand,
  TerminateJobCommandInput,
} from "@aws-sdk/client-batch";

export const handler: Handler<string> = async (jobId, context) => {
  console.log("Handler's input: \n" + jobId);
  const client = new BatchClient();
  const input: TerminateJobCommandInput = {
    jobId,
    reason: "Terminated by the user.",
  };
  const command = new TerminateJobCommand(input);
  await client.send(command);
};
