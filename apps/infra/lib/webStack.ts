/**
 * The website: a private bucket with the exported files of `apps/web`, and
 * CloudFront in front of it.
 *
 * Its own stack, so that updating the website can never touch accounts or
 * boards. It holds nothing that cannot be rebuilt from the repository. The plan
 * and the order of the steps are in `docs/plans/web-hosting.md`.
 *
 * **The website's DNS record is deliberately not here.** It was the switch
 * between Vercel and AWS, and a deploy must not be able to move the site.
 */

import { CfnOutput, Duration, Stack, Tags, type StackProps } from "aws-cdk-lib";
import {
  Certificate,
  CertificateValidation,
} from "aws-cdk-lib/aws-certificatemanager";
import {
  AccessLevel,
  CachePolicy,
  Distribution,
  Function as EdgeFunction,
  FunctionCode,
  FunctionEventType,
  FunctionRuntime,
  HttpVersion,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
} from "aws-cdk-lib/aws-cloudfront";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import {
  PolicyStatement,
  Role,
  WebIdentityPrincipal,
} from "aws-cdk-lib/aws-iam";
import { HostedZone } from "aws-cdk-lib/aws-route53";
import {
  BlockPublicAccess,
  Bucket,
  BucketEncryption,
} from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";

export const WEB_STACK_NAME = "PokerWeb";

/**
 * Which file answers which address.
 *
 * The export writes `/support` as `support.html`, and the stores link to
 * `/support`. An address that does not exist stays a 404: sending it to the
 * home page would tell Google that every typo is a page.
 *
 * The redirect drops all leading slashes, because `Location: //example.com`
 * sends a visitor to another site.
 *
 * Runs in CloudFront, not in Node: no imports, and tested as text.
 */
export const PAGE_ADDRESSES = `
function handler(event) {
  var request = event.request;
  var uri = request.uri;
  if (uri.startsWith('/.well-known/')) return request;
  if (uri.length > 1 && uri.endsWith('/')) {
    var query = Object.keys(request.querystring).map(function (key) {
      var entry = request.querystring[key];
      return (entry.multiValue || [entry]).map(function (item) {
        return item.value === '' ? key : key + '=' + item.value;
      }).join('&');
    }).join('&');
    var path = '/' + uri.replace(/^[\\/\\\\]+/, '').replace(/\\/+$/, '');
    return {
      statusCode: 308,
      statusDescription: 'Permanent Redirect',
      headers: { location: { value: path + (query ? '?' + query : '') } },
    };
  }
  if (uri === '/') request.uri = '/index.html';
  else if (!uri.split('/').pop().includes('.')) request.uri = uri + '.html';
  return request;
}
`.trim();

export type WebStackProps = StackProps & {
  /** The address of the site, e.g. `poker-timer.toondeboer.com`. */
  domainName: string;
  /** The Route 53 zone that address is in. It validates the certificate. */
  hostedZoneId: string;
  hostedZoneName: string;
  /** `owner/repo`, the only repository that may upload the site. */
  repository: string;
  /**
   * The firewall that CloudFront's Free plan adds to the distribution.
   *
   * Empty until the plan is on. After that it has to be here, in `cdk.json`:
   * a deploy without it tries to remove the firewall, and the plan does not
   * allow that.
   */
  webAclArn?: string;
};

export class WebStack extends Stack {
  constructor(scope: Construct, id: string, props: WebStackProps) {
    super(scope, id, { terminationProtection: true, ...props });

    Tags.of(this).add("project", "poker");
    Tags.of(this).add("stage", "prod");
    // The prod backend's, so that its budget covers the website as well.
    Tags.of(this).add("billingScope", "poker-prod");

    const bucket = new Bucket(this, "Files", {
      // `scripts/deploy-web.mjs` works this name out from the account.
      bucketName: `poker-web-${this.account}`,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
    });

    const certificate = new Certificate(this, "Certificate", {
      // **A wildcard, because the exact name could not be issued.** Vercel's
      // CAA records on the website's name leave Amazon out for as long as it
      // points there, and this had to exist before the switch. See `hostNameFor` in apiDomain.ts for the same trap.
      domainName: `*.${props.hostedZoneName}`,
      validation: CertificateValidation.fromDns(
        HostedZone.fromHostedZoneAttributes(this, "Zone", {
          hostedZoneId: props.hostedZoneId,
          zoneName: props.hostedZoneName,
        }),
      ),
    });

    const distribution = new Distribution(this, "Site", {
      comment: "Poker Blinds Buzzer website",
      domainNames: [props.domainName],
      certificate,
      httpVersion: HttpVersion.HTTP2_AND_3,
      defaultRootObject: "index.html",
      webAclId: props.webAclArn || undefined,
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(bucket, {
          // LIST turns a missing file into a 404 instead of a 403. Nobody can
          // list the bucket through the site: `PAGE_ADDRESSES` never asks for
          // "/", and the query string is not passed on.
          originAccessLevels: [AccessLevel.READ, AccessLevel.LIST],
        }),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        // AWS's own policies, because the Free plan allows no others.
        cachePolicy: CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: ResponseHeadersPolicy.SECURITY_HEADERS,
        functionAssociations: [
          {
            eventType: FunctionEventType.VIEWER_REQUEST,
            function: new EdgeFunction(this, "PageAddresses", {
              functionName: "poker-web-pages",
              comment: "Finds the file behind a page address",
              runtime: FunctionRuntime.JS_2_0,
              code: FunctionCode.fromInline(PAGE_ADDRESSES),
            }),
          },
        ],
      },
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 404,
          responsePagePath: "/404.html",
          ttl: Duration.minutes(1),
        },
      ],
    });

    /**
     * Uploading from GitHub, without an AWS key.
     *
     * Only `main` of this repository, and only adding files to this bucket: it
     * cannot delete, and cannot change the stack. The account already has
     * GitHub's identity provider and can only have one, so it is named here
     * rather than created.
     */
    const issuer = "token.actions.githubusercontent.com";
    const deployRole = new Role(this, "Deploy", {
      roleName: "poker-web-deploy",
      description: "GitHub Actions uploads the website",
      assumedBy: new WebIdentityPrincipal(
        `arn:aws:iam::${this.account}:oidc-provider/${issuer}`,
        {
          StringEquals: {
            [`${issuer}:aud`]: "sts.amazonaws.com",
            [`${issuer}:sub`]: `repo:${props.repository}:ref:refs/heads/main`,
          },
        },
      ),
    });
    deployRole.addToPolicy(
      new PolicyStatement({
        actions: ["s3:ListBucket"],
        resources: [bucket.bucketArn],
      }),
    );
    deployRole.addToPolicy(
      new PolicyStatement({
        actions: ["s3:PutObject"],
        resources: [bucket.arnForObjects("*")],
      }),
    );

    new CfnOutput(this, "CloudFrontDomain", {
      value: distribution.distributionDomainName,
      description: "What the website's DNS record points to after the switch",
    });
    new CfnOutput(this, "DistributionId", {
      value: distribution.distributionId,
    });
    new CfnOutput(this, "DeployRoleArn", {
      value: deployRole.roleArn,
      description: "Put this in the GitHub variable AWS_WEB_DEPLOY_ROLE",
    });
  }
}
