import * as cdk from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import * as LambdaInfra from "../lib/lambda-infra-stack";

test("creates the three Lambda functions with their deployed names", () => {
  // skip bundling, which is not needed to check the template
  const app = new cdk.App({ context: { "aws:cdk:bundling-stacks": [] } });
  const stack = new LambdaInfra.LambdaInfraStack(app, "MyTestStack");
  const template = Template.fromStack(stack);

  template.resourceCountIs("AWS::Lambda::Function", 3);
  for (const name of ["BioMedBatchTrigger", "BioMedBatchDescriber", "BioMedBatchTerminator"]) {
    template.hasResourceProperties("AWS::Lambda::Function", {
      FunctionName: name,
      Runtime: "nodejs24.x",
    });
  }
  template.hasResourceProperties("AWS::Lambda::Function", {
    FunctionName: "BioMedBatchTrigger",
    Environment: { Variables: { SIZE_AWARE_SELECTION: "true" } },
  });
});
