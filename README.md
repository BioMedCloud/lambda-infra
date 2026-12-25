# BioMedCloud lambda-infra

AWS CDK app that deploys the Lambda functions of BioMedCloud, a cloud computing platform for biomedical image analysis. See [BioMedCloud](https://github.com/BioMedCloud) for an overview of all components. The backend calls these functions to manage AWS Batch jobs:

| Function | Purpose |
| --- | --- |
| `BioMedBatchTrigger` | Selects the queue and job definition, and submits a job. |
| `BioMedBatchDescriber` | Returns the status of jobs. |
| `BioMedBatchTerminator` | Terminates a job. |

## Size-aware instance selection

`config/resource-selection.json` maps each benchmarked algorithm and the size of the input archive to a job queue and a job definition (1 GB = 1024^3 bytes, upper bounds are inclusive). Algorithms that are not in the table, and tasks whose input size is unknown, use the default queue `BioMedJobQueue` and the job definition `BioMed<Algorithm>JobDefinition`.

The queues and job definitions in the table are created by the `BioMedCloudSizeTiersStack` in [`batch-infra`](https://github.com/BioMedCloud/batch-infra), which must be deployed first. The names in the two repos must match.

## Environment variables

| Variable | Set on | Description |
| --- | --- | --- |
| `SIZE_AWARE_SELECTION` | `BioMedBatchTrigger` | `true` by default. Set it to `false` to send every job to the default queue. |
| `CDK_DEFAULT_ACCOUNT`, `CDK_DEFAULT_REGION` | your computer | Set by the CDK CLI from the current AWS profile. You don't need to set them. |

## Setup

Requires nvm and the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html).

```shell
nvm install                         # install the Node version in .nvmrc
npm install -g typescript aws-cdk
npm install
aws configure                       # set the credentials and default region
npx cdk bootstrap                   # once per AWS account and region
```

## Deployment

Deploy the stacks of [`batch-infra`](https://github.com/BioMedCloud/batch-infra) first.

```shell
nvm use
npm test
npx cdk diff     # show what would change
npx cdk deploy
```

Then put the names of the functions into `LAMBDA_TRIGGER`, `LAMBDA_DESCRIBER` and `LAMBDA_TERMINATOR` of [`backend`](https://github.com/BioMedCloud/backend).

## Other commands

| Command | Description |
| --- | --- |
| `npm run build` | Compile TypeScript to JavaScript. |
| `npm run watch` | Compile on every change. |
| `npx cdk synth` | Print the CloudFormation template. |

## License

Licensed under the [Apache License 2.0](LICENSE).
