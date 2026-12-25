import { Handler } from "aws-lambda";
import {
  BatchClient,
  DescribeJobsCommand,
  DescribeJobsCommandInput,
  DescribeJobsCommandOutput,
} from "@aws-sdk/client-batch";

// The names of function parameters don't need to match those in the definition of type Handler exactly,
// so we can use a more descriptive and concrete name here instead of "event".
export const handler: Handler<string[], DescribeJobsCommandOutput> = async (
  jobIds,
  context
) => {
  console.log("Handler's input: \n" + JSON.stringify(jobIds, null, 2));
  const client = new BatchClient();
  const input: DescribeJobsCommandInput = {
    jobs: jobIds,
  };
  const command = new DescribeJobsCommand(input);
  const response = await client.send(command);
  return response;
};
