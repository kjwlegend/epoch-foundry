SHELL := /bin/bash

.DEFAULT_GOAL := help

DEPLOY_IP ?= 38.55.194.235
DEPLOY_HOST ?= root@$(DEPLOY_IP)
DEPLOY_DOMAIN ?= factory.kjwlabs.com
DEPLOY_ROOT ?= /opt/1panel/www/epoch-foundry
DEPLOY_ACME_ROOT ?= /opt/1panel/www/epoch-foundry-acme
DEPLOY_CERT_ROOT ?= /opt/1panel/apps/openresty/openresty/conf/ssl/letsencrypt
DEPLOY_OPENRESTY_CONTAINER ?= 1Panel-openresty-KrfY
DEPLOY_OPENRESTY_CONF ?= /opt/1panel/www/conf.d/factory-kjwlabs.conf
DEPLOY_RELEASE ?= $(shell date -u +%Y%m%dT%H%M%SZ)
DEPLOY_DIST ?= dist

SSH := ssh -o BatchMode=yes -o ConnectTimeout=10
SCP := scp -o BatchMode=yes -o ConnectTimeout=10
RSYNC := rsync -az --delete --exclude='*.map' -e 'ssh -o BatchMode=yes -o ConnectTimeout=10'

.PHONY: help build deploy deploy-bootstrap deploy-prepare deploy-upload \
	deploy-openresty-http deploy-certificate deploy-openresty-https \
	deploy-reload deploy-check deploy-renew-certificate deploy-cert-info

help:
	@echo "Epoch Foundry deployment"
	@echo ""
	@echo "  make build                     Typecheck and build the production bundle"
	@echo "  make deploy-bootstrap          First deployment: build, upload, TLS and OpenResty"
	@echo "  make deploy                    Later atomic production deployments"
	@echo "  make deploy-check              Verify Cloudflare and direct-origin HTTPS"
	@echo "  make deploy-renew-certificate  Renew the factory.kjwlabs.com certificate"
	@echo ""
	@echo "Override variables when needed, for example:"
	@echo "  make deploy DEPLOY_HOST=root@38.55.194.235"

build:
	npm run build
	@test -f "$(DEPLOY_DIST)/index.html"

deploy-prepare:
	$(SSH) $(DEPLOY_HOST) "set -eu; mkdir -p '$(DEPLOY_ROOT)/releases' '$(DEPLOY_ACME_ROOT)'"

deploy-upload:
	@test -f "$(DEPLOY_DIST)/index.html"
	$(SSH) $(DEPLOY_HOST) "set -eu; mkdir -p '$(DEPLOY_ROOT)/releases/$(DEPLOY_RELEASE)'"
	$(RSYNC) "$(DEPLOY_DIST)/" "$(DEPLOY_HOST):$(DEPLOY_ROOT)/releases/$(DEPLOY_RELEASE)/"
	$(SSH) $(DEPLOY_HOST) "set -eu; \
		test -s '$(DEPLOY_ROOT)/releases/$(DEPLOY_RELEASE)/index.html'; \
		cd '$(DEPLOY_ROOT)'; \
		ln -sfn 'releases/$(DEPLOY_RELEASE)' current.next; \
		mv -Tf current.next current"

deploy-openresty-http:
	$(SCP) ops/deploy/factory.kjwlabs.com.http.conf $(DEPLOY_HOST):/tmp/factory-kjwlabs.conf.candidate
	$(SCP) ops/deploy/install-openresty-config.sh $(DEPLOY_HOST):/tmp/install-openresty-config.sh
	$(SSH) $(DEPLOY_HOST) "bash /tmp/install-openresty-config.sh \
		'/tmp/factory-kjwlabs.conf.candidate' \
		'$(DEPLOY_OPENRESTY_CONF)' \
		'$(DEPLOY_OPENRESTY_CONTAINER)'"

deploy-certificate:
	$(SCP) ops/deploy/issue-certificate.sh $(DEPLOY_HOST):/tmp/epoch-foundry-issue-certificate.sh
	$(SCP) ops/deploy/renew-certificate.sh $(DEPLOY_HOST):/tmp/epoch-foundry-renew-certificate
	$(SSH) $(DEPLOY_HOST) "set -eu; \
		bash /tmp/epoch-foundry-issue-certificate.sh \
			'$(DEPLOY_DOMAIN)' '$(DEPLOY_ACME_ROOT)' '$(DEPLOY_CERT_ROOT)'; \
		install -m 0755 /tmp/epoch-foundry-renew-certificate /usr/local/sbin/epoch-foundry-renew-certificate; \
		printf '%s\n' \
			'SHELL=/bin/sh' \
			'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' \
			'17 2,14 * * * root /usr/local/sbin/epoch-foundry-renew-certificate >> /var/log/epoch-foundry-certbot.log 2>&1' \
			> /etc/cron.d/epoch-foundry-certbot; \
		chmod 0644 /etc/cron.d/epoch-foundry-certbot"

deploy-openresty-https:
	$(SCP) ops/deploy/factory.kjwlabs.com.https.conf $(DEPLOY_HOST):/tmp/factory-kjwlabs.conf.candidate
	$(SCP) ops/deploy/install-openresty-config.sh $(DEPLOY_HOST):/tmp/install-openresty-config.sh
	$(SSH) $(DEPLOY_HOST) "bash /tmp/install-openresty-config.sh \
		'/tmp/factory-kjwlabs.conf.candidate' \
		'$(DEPLOY_OPENRESTY_CONF)' \
		'$(DEPLOY_OPENRESTY_CONTAINER)'"

deploy-reload:
	$(SSH) $(DEPLOY_HOST) "set -eu; \
		docker exec '$(DEPLOY_OPENRESTY_CONTAINER)' openresty -t; \
		docker exec '$(DEPLOY_OPENRESTY_CONTAINER)' openresty -s reload"

deploy-check:
	curl --fail --silent --show-error --location --max-redirs 5 --max-time 20 --output /dev/null \
		--write-out 'public %{http_code} %{url_effective}\n' "https://$(DEPLOY_DOMAIN)/"
	curl --fail --silent --show-error --location --max-redirs 5 --max-time 20 --noproxy '*' \
		--resolve '$(DEPLOY_DOMAIN):443:$(DEPLOY_IP)' --output /dev/null \
		--write-out 'origin %{http_code} %{url_effective}\n' "https://$(DEPLOY_DOMAIN)/"
	$(MAKE) deploy-cert-info

deploy-cert-info:
	$(SSH) $(DEPLOY_HOST) "openssl x509 \
		-in '$(DEPLOY_CERT_ROOT)/live/$(DEPLOY_DOMAIN)/fullchain.pem' \
		-noout -subject -issuer -dates"

deploy-renew-certificate:
	$(SSH) $(DEPLOY_HOST) "/usr/local/sbin/epoch-foundry-renew-certificate"

deploy-bootstrap: build deploy-prepare deploy-upload deploy-openresty-http deploy-certificate deploy-openresty-https deploy-check

deploy: build deploy-prepare deploy-upload deploy-openresty-https deploy-check
