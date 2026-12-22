"""Idempotent AWS resource provisioner for LogLens using boto3.

Creates/verifies:
1. S3 bucket + Block Public Access + lifecycle rules (s3-lifecycle.json)
2. DynamoDB table (pk/sk, PAY_PER_REQUEST) + TTL on `ttl`
3. SNS topic (and optional email subscription)

Reads credentials from standard AWS CLI/boto3 chain (~/.aws/credentials,
AWS_PROFILE, or EC2 IAM instance role).
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

import boto3
from botocore.exceptions import ClientError


def main() -> None:
    parser = argparse.ArgumentParser(description="Provision LogLens AWS resources")
    parser.add_argument("--region", default=os.environ.get("AWS_REGION", "us-east-1"))
    parser.add_argument("--bucket", default=os.environ.get("LOGLENS_S3_BUCKET", "loglens-logs-prod"))
    parser.add_argument("--table", default=os.environ.get("LOGLENS_DDB_TABLE", "loglens-events"))
    parser.add_argument("--topic", default="loglens-alerts")
    parser.add_argument("--email", default="", help="Optional alert email to subscribe to SNS")
    args = parser.parse_args()

    sts = boto3.client("sts", region_name=args.region)
    ident = sts.get_caller_identity()
    print(f"Connected as: {ident['Arn']} (Account: {ident['Account']})")

    # 1. S3 Bucket + Public Access Block + Lifecycle
    s3 = boto3.client("s3", region_name=args.region)
    try:
        s3.head_bucket(Bucket=args.bucket)
        print(f"S3 bucket exists: {args.bucket}")
    except ClientError:
        create_kwargs: dict = {"Bucket": args.bucket}
        if args.region != "us-east-1":
            create_kwargs["CreateBucketConfiguration"] = {"LocationConstraint": args.region}
        s3.create_bucket(**create_kwargs)
        print(f"Created S3 bucket: {args.bucket}")

    s3.put_public_access_block(
        Bucket=args.bucket,
        PublicAccessBlockConfiguration={
            "BlockPublicAcls": True,
            "IgnorePublicAcls": True,
            "BlockPublicPolicy": True,
            "RestrictPublicBuckets": True,
        },
    )
    lifecycle_path = Path(__file__).resolve().parent / "s3-lifecycle.json"
    lifecycle = json.loads(lifecycle_path.read_text(encoding="utf-8"))
    s3.put_bucket_lifecycle_configuration(Bucket=args.bucket, LifecycleConfiguration=lifecycle)
    print("Applied S3 public access block and lifecycle rules.")

    # 2. DynamoDB Table + TTL
    ddb = boto3.client("dynamodb", region_name=args.region)
    try:
        ddb.describe_table(TableName=args.table)
        print(f"DynamoDB table exists: {args.table}")
    except ddb.exceptions.ResourceNotFoundException:
        ddb.create_table(
            TableName=args.table,
            KeySchema=[
                {"AttributeName": "pk", "KeyType": "HASH"},
                {"AttributeName": "sk", "KeyType": "RANGE"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "pk", "AttributeType": "S"},
                {"AttributeName": "sk", "AttributeType": "S"},
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        waiter = ddb.get_waiter("table_exists")
        waiter.wait(TableName=args.table)
        print(f"Created DynamoDB table: {args.table}")

    try:
        ddb.update_time_to_live(
            TableName=args.table,
            TimeToLiveSpecification={"Enabled": True, "AttributeName": "ttl"},
        )
        print("Enabled DynamoDB TTL on attribute `ttl`.")
    except ClientError as exc:
        if "TimeToLive is already enabled" not in str(exc):
            raise

    # 3. SNS Topic
    sns = boto3.client("sns", region_name=args.region)
    topic_arn = sns.create_topic(Name=args.topic)["TopicArn"]
    print(f"SNS topic ready: {topic_arn}")

    if args.email:
        sns.subscribe(TopicArn=topic_arn, Protocol="email", Endpoint=args.email)
        print(f"Subscribed {args.email} (check your inbox to confirm).")

    print("\nAdd these to pipeline/.env:")
    print(f"AWS_REGION={args.region}")
    print(f"LOGLENS_S3_BUCKET={args.bucket}")
    print(f"LOGLENS_DDB_TABLE={args.table}")
    print(f"LOGLENS_SNS_TOPIC_ARN={topic_arn}")


if __name__ == "__main__":
    main()
