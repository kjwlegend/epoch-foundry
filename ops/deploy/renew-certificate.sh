#!/usr/bin/env bash
set -euo pipefail

domain=factory.kjwlabs.com
acme_root=/opt/1panel/www/epoch-foundry-acme
cert_root=/opt/1panel/apps/openresty/openresty/conf/ssl/letsencrypt
openresty_container=1Panel-openresty-KrfY

docker run --rm \
  --volume "$cert_root:/etc/letsencrypt" \
  --volume "$acme_root:/var/www/acme" \
  certbot/certbot:latest renew \
  --cert-name "$domain" \
  --webroot \
  --webroot-path /var/www/acme \
  --non-interactive \
  --deploy-hook /bin/true

docker exec "$openresty_container" openresty -t
docker exec "$openresty_container" openresty -s reload
