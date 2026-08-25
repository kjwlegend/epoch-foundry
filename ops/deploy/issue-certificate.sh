#!/usr/bin/env bash
set -euo pipefail

domain=${1:?domain is required}
acme_root=${2:?ACME webroot is required}
cert_root=${3:?certificate root is required}

mkdir -p "$acme_root" "$cert_root"

docker run --rm \
  --volume "$cert_root:/etc/letsencrypt" \
  --volume "$acme_root:/var/www/acme" \
  certbot/certbot:latest certonly \
  --webroot \
  --webroot-path /var/www/acme \
  --cert-name "$domain" \
  --domain "$domain" \
  --non-interactive \
  --agree-tos \
  --register-unsafely-without-email \
  --keep-until-expiring

test -s "$cert_root/live/$domain/fullchain.pem"
test -s "$cert_root/live/$domain/privkey.pem"
