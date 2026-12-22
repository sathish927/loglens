# Production Deployment Guide (AWS EC2 + S3)

## Prerequisites
- AWS Account without Organization SCP blocks on `ec2:*` (note: member account `166952591012` currently has an SCP deny on `ec2:DescribeInstances`, `dynamodb:*`, `sns:*`, and `cognito-idp:*`; S3 `loglens-events89` in `us-east-1` is active).
- Ubuntu 24.04 LTS EC2 instance (`t3.small` or larger) with an **EC2 IAM Instance Role** attached using `pipeline/infra/iam-ec2-role.json` (no static access keys on the server).
- Security Group allowing inbound `80` (HTTP), `443` (HTTPS), and `22` (SSH from your IP).

## 1. Environment Variables
Create `.env.local` in the project root:
```env
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
AUTH_SECRET=<generate-with-openssl-rand-hex-32>
```

Create `pipeline/.env`:
```env
AWS_REGION=us-east-1
LOGLENS_MODE=s3_only
LOGLENS_S3_BUCKET=loglens-events89
LOGLENS_S3_MAX_BYTES=5368709120
```
*(Set `LOGLENS_MODE=full` if DynamoDB `loglens-events` and SNS `loglens-alerts` are enabled on your AWS account.)*

## 2. Bootstrap EC2 Server
Run `deploy/ec2-setup.sh` on your Ubuntu EC2 instance, then configure Nginx using `deploy/nginx.conf` and enable HTTPS with Certbot:
```bash
sudo bash deploy/ec2-setup.sh
sudo cp deploy/nginx.conf /etc/nginx/sites-available/loglens
sudo ln -sf /etc/nginx/sites-available/loglens /etc/nginx/sites-enabled/loglens
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com
```

## 3. Health & SEO Verification
- `GET /` — Public service landing page
- `GET /login` — Merchant authentication
- `GET /merchant` — Protected merchant transaction ledger (redirects to `/login` if unauthenticated)
- `GET /sitemap.xml` & `GET /robots.txt` — Search indexing rules
