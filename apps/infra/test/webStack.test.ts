import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import cdkJson from "../cdk.json";
import { PAGE_ADDRESSES, WebStack, WEB_STACK_NAME } from "../lib/webStack";

const ACCOUNT = "123456789012";

const template = (webAclArn?: string) =>
  Template.fromStack(
    new WebStack(new App(), WEB_STACK_NAME, {
      env: { account: ACCOUNT, region: "us-east-1" },
      domainName: cdkJson.context.webDomain,
      hostedZoneId: cdkJson.context.hostedZoneId,
      hostedZoneName: cdkJson.context.hostedZoneName,
      repository: "toondeboer/poker",
      webAclArn,
    }),
  );

type Query = Record<
  string,
  { value: string; multiValue?: { value: string }[] }
>;
type Answer = {
  uri?: string;
  statusCode?: number;
  headers?: { location: { value: string } };
};

/** Runs the function as CloudFront would, from the text that is deployed. */
const ask = (uri: string, querystring: Query = {}): Answer =>
  (
    new Function(`${PAGE_ADDRESSES}; return handler;`)() as (event: {
      request: { uri: string; querystring: Query };
    }) => Answer
  )({ request: { uri, querystring } });

describe("page addresses", () => {
  it.each([
    ["/", "/index.html"],
    ["/timer", "/timer.html"],
    ["/guide", "/guide.html"],
    ["/support", "/support.html"],
    ["/terms", "/terms.html"],
    ["/privacy-policy", "/privacy-policy.html"],
  ])("%s is the page the export wrote", (address, file) => {
    expect(ask(address).uri).toBe(file);
  });

  it.each([
    "/ads.txt",
    "/app-ads.txt",
    "/robots.txt",
    "/sitemap.xml",
    "/google00c13e72a57bbd0f.html",
    "/support/__next._tree.txt",
    // No extension, and an iPhone asks for it under exactly this name.
    "/.well-known/apple-app-site-association",
  ])("%s is left alone", (address) => {
    expect(ask(address).uri).toBe(address);
  });

  it("sends a trailing slash to the page without one, as Vercel does", () => {
    expect(ask("/support/")).toMatchObject({
      statusCode: 308,
      headers: { location: { value: "/support" } },
    });
  });

  it("keeps the query string in that redirect", () => {
    const answer = ask("/timer/", {
      utm_source: { value: "x" },
      tag: { value: "a", multiValue: [{ value: "a" }, { value: "b" }] },
      flag: { value: "" },
    });
    expect(answer.headers?.location.value).toBe(
      "/timer?utm_source=x&tag=a&tag=b&flag",
    );
  });

  it.each(["//example.com/", "///example.com//", "/\\example.com/"])(
    "does not redirect %s to another site",
    (address) => {
      expect(ask(address).headers?.location.value).toBe("/example.com");
    },
  );
});

describe("the bucket", () => {
  it("is private", () => {
    template().hasResourceProperties("AWS::S3::Bucket", {
      BucketName: `poker-web-${ACCOUNT}`,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  it("lets only this distribution read it, and says 404 for a missing file", () => {
    template().hasResourceProperties("AWS::S3::BucketPolicy", {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: ["s3:GetObject", "s3:ListBucket"],
            Principal: { Service: "cloudfront.amazonaws.com" },
            Condition: {
              StringEquals: { "AWS:SourceArn": Match.anyValue() },
            },
          }),
        ]),
      },
    });
  });
});

describe("what CloudFront's Free plan allows", () => {
  it("uses AWS's own policies and creates none", () => {
    const site = template();
    site.resourceCountIs("AWS::CloudFront::CachePolicy", 0);
    site.resourceCountIs("AWS::CloudFront::ResponseHeadersPolicy", 0);
    site.resourceCountIs("AWS::CloudFront::OriginRequestPolicy", 0);
  });

  it("keeps the plan's firewall once its ARN is in cdk.json", () => {
    const arn = `arn:aws:wafv2:us-east-1:${ACCOUNT}:global/webacl/x/y`;
    template(arn).hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: { WebACLId: arn },
    });
    template("").hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: { WebACLId: Match.absent() },
    });
  });
});

describe("the switch", () => {
  it("is not something a deploy can do", () => {
    // The website's DNS record decides between Vercel and AWS. It is changed by
    // hand, so no record belongs in this stack.
    template().resourceCountIs("AWS::Route53::RecordSet", 0);
  });

  it("asks for a certificate that Vercel's CAA records do not forbid", () => {
    template().hasResourceProperties("AWS::CertificateManager::Certificate", {
      DomainName: "*.toondeboer.com",
    });
  });
});

describe("who may upload the site", () => {
  it("is this repository's main branch, with the provider that exists", () => {
    const site = template();
    site.resourceCountIs("Custom::AWSCDKOpenIdConnectProvider", 0);
    site.hasResourceProperties("AWS::IAM::Role", {
      RoleName: "poker-web-deploy",
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Condition: {
              StringEquals: {
                "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
                "token.actions.githubusercontent.com:sub":
                  "repo:toondeboer/poker:ref:refs/heads/main",
              },
            },
          }),
        ],
      },
    });
  });

  it("can list and add files, and nothing else", () => {
    const actions = Object.values(
      template().findResources("AWS::IAM::Policy"),
    ).flatMap((policy) =>
      (
        policy.Properties as {
          PolicyDocument: { Statement: { Action: string }[] };
        }
      ).PolicyDocument.Statement.map((statement) => statement.Action),
    );
    expect(actions.sort()).toEqual(["s3:ListBucket", "s3:PutObject"]);
  });
});
