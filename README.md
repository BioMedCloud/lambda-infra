# Lambda-Infra

This is the code repo for the AWS Lambda Functions CDK of BioMedCloud, a cloud computing platform for biomedical image analysis. See [BioMedCloud](https://github.com/BioMedCloud) for an overview of all components. The backend calls these functions to manage AWS Batch jobs:

| Function | Purpose |
| --- | --- |
| `SMLMBatchTrigger` | Selects the queue and job definition, and submits a job. |
| `SMLMBatchDescriber` | Returns the status of jobs. |
| `SMLMBatchTerminator` | Terminates a job. |

## Size-aware instance selection

`config/resource-selection.json` maps each benchmarked algorithm and the size of the input archive to a job queue and a job definition (1 GB = 1024^3 bytes, upper bounds are inclusive). Algorithms that are not in the table, and tasks whose input size is unknown, use the default queue `SMLMJobQueue` and the job definition `SMLM<Algorithm>JobDefinition`.

The queues and job definitions in the table are created by the `BioMedCloudSizeTiersStack` in [`BioMedCloud-batch-infra`](https://github.com/BioMedCloud/BioMedCloud-batch-infra), which must be deployed first. The names in the two repos must match.

## Environment variables

| Variable | Set on | Description |
| --- | --- | --- |
| `SIZE_AWARE_SELECTION` | `SMLMBatchTrigger` | `true` by default. Set it to `false` to send every job to the default queue. |
| `CDK_DEFAULT_ACCOUNT`, `CDK_DEFAULT_REGION` | your computer | Set by the CDK CLI from the current AWS profile. You don't need to set them. |

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

- `npm run build` compile typescript to js
- `npm run watch` watch for changes and compile
- `npm run test` perform the jest unit tests
- `npx cdk deploy` deploy this stack to your default AWS account/region
- `npx cdk diff` compare deployed stack with current state
- `npx cdk synth` emit the synthesized CloudFormation template

## Installation

Install dependencies:

```shell
# install and use the node version specified in `.nvmrc`
nvm install

# install TypeScript and AWS CDK CLI globally
npm install -g typescript aws-cdk

# install packages
npm i
```

Install AWS CLI according to [the user guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html).

Configure it use the following command and follow the prompts:

```shell
aws configure
```

During this you will set the default region name.

## Bootstrapping

A prerequisite for deployment is bootstrapping.

To bootstrap your environment, run:

```shell
npx cdk bootstrap
```

Bootstrapping only needs to be done once for an environment, that is,
once per 12-digit AWS account and region combination.

## Deployment

Remember to use the specified node version:

```shell
nvm use
```

Build the project and deploy the stack:

```shell
# run the tests
npm test

# show what would change
npx cdk diff

# deploy this stack to AWS
npx cdk deploy
```

Deploy the stacks of [`BioMedCloud-batch-infra`](https://github.com/BioMedCloud/BioMedCloud-batch-infra) first. Put the names of the functions into `LAMBDA_TRIGGER`, `LAMBDA_DESCRIBER` and `LAMBDA_TERMINATOR` of [`BioMedCloud-backend`](https://github.com/BioMedCloud/BioMedCloud-backend).

## License

Licensed under the [Apache License 2.0](LICENSE).
