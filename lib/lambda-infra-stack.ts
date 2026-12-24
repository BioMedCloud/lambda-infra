import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as iam from "aws-cdk-lib/aws-iam";
import * as path from "path";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";

// Node.js 18 is deprecated by Lambda. This version of CDK has no constant for Node.js 24.
const NODEJS_RUNTIME = new lambda.Runtime(
  "nodejs24.x",
  lambda.RuntimeFamily.NODEJS,
  { supportsInlineCode: true },
);

export class LambdaInfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const triggerRole = new iam.Role(this, "SMLMBatchTriggerRole", {
      roleName: "SMLMBatchTriggerRole",
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      description: "Execution Role for BioMedCloud Batch Trigger Lambda",
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          "service-role/AWSBatchServiceEventTargetRole",
        ),
        iam.ManagedPolicy.fromAwsManagedPolicyName("CloudWatchLogsFullAccess"),
      ],
    });

    new NodejsFunction(this, "SMLMBatchTrigger", {
      functionName: "SMLMBatchTrigger",
      runtime: NODEJS_RUNTIME,
      entry: path.join(__dirname, "../src/smlm-batch-trigger.ts"),
      handler: "handler",
      role: triggerRole,
      environment: {
        // Set to "false" to send every job to the default queue.
        SIZE_AWARE_SELECTION: "true",
      },
      bundling: {
        target: "node24",
      },
    });

    const describerRole = new iam.Role(this, "SMLMBatchDescriberRole", {
      roleName: "SMLMBatchDescriberRole",
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      description: "Execution Role for BioMedCloud Batch Describer Lambda",
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName("CloudWatchLogsFullAccess"),
      ],
      inlinePolicies: {
        DescribeJobsPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ["batch:DescribeJobs"],
              resources: ["*"],
            }),
          ],
        }),
      },
    });

    new NodejsFunction(this, "SMLMBatchDescriber", {
      functionName: "SMLMBatchDescriber",
      runtime: NODEJS_RUNTIME,
      entry: path.join(__dirname, "../src/smlm-batch-describer.ts"),
      handler: "handler",
      role: describerRole,
      bundling: {
        target: "node24",
      },
    });

    const terminatorRole = new iam.Role(this, "SMLMBatchTerminatorRole", {
      roleName: "SMLMBatchTerminatorRole",
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      description: "Execution Role for BioMedCloud Batch Terminator Lambda",
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName("CloudWatchLogsFullAccess"),
      ],
      inlinePolicies: {
        TerminateJobPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ["batch:TerminateJob"],
              resources: ["*"],
            }),
          ],
        }),
      },
    });

    new NodejsFunction(this, "SMLMBatchTerminator", {
      functionName: "SMLMBatchTerminator",
      runtime: NODEJS_RUNTIME,
      entry: path.join(__dirname, "../src/smlm-batch-terminator.ts"),
      handler: "handler",
      role: terminatorRole,
      bundling: {
        target: "node24",
      },
    });
  }
}
