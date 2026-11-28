#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
#  StartLnk — Let's Encrypt Certificate Issuance
# ══════════════════════════════════════════════════════════════════════════════
#  Run after deploy.sh has succeeded. Issues a publicly trusted certificate
#  with the HTTP-01 webroot challenge (served by the port-80 block of the Nginx
#  template), points the live Nginx config at it and reloads. Later deploys
#  pick the certificate up on their own.
#
#  Two modes, chosen from deployment/config:
#
#    Domain mode   (DOMAIN set)   — normal 90-day certificate for DOMAIN and
#                                   www.DOMAIN. DNS must already point here.
#    IP-only mode  (DOMAIN empty) — certificate for SERVER_IP itself. Let's
#                                   Encrypt only issues these with the
#                                   "shortlived" profile: valid ~6 days
#                                   (160 h), renewed automatically. Needs
#                                   Certbot 5.4+ (the snap from install.sh).
#                                   Use an Elastic IP: the certificate is
#                                   bound to the address.
#
#  Renewal is automatic through the certbot snap's systemd timer
#  (snap.certbot.renew.timer); the --deploy-hook reloads Nginx afterwards.
#
#  Usage: sudo bash deployment/ssl.sh [--dry-run] [--help]
#         --dry-run validates against Let's Encrypt's staging server only.
# ══════════════════════════════════════════════════════════════════════════════

set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

source "${SCRIPT_DIR}/lib/common.sh"
source "${SCRIPT_DIR}/lib/logging.sh"
source "${SCRIPT_DIR}/lib/config.sh"
source "${SCRIPT_DIR}/lib/validation.sh"
source "${SCRIPT_DIR}/lib/services.sh"
source "${SCRIPT_DIR}/lib/helpers.sh"

SCRIPT_NAME="ssl.sh"
SCRIPT_DESC="Issues a Let's Encrypt certificate (domain or IP) and switches Nginx to it"
SCRIPT_USAGE="sudo bash deployment/ssl.sh [--dry-run] [--help]"
parse_common_args "${SCRIPT_NAME}" "${SCRIPT_DESC}" "${SCRIPT_USAGE}" "$@"

CONFIG_FILE="${PROJECT_ROOT}/deployment/config"
load_config "${CONFIG_FILE}"
validate_config
check_root

: "${ADMIN_EMAIL:?ADMIN_EMAIL must be set in deployment/config}"

NGINX_SITE="/etc/nginx/sites-available/${APP_NAME}"
WEBROOT="/var/www/html"
# --cert-name makes the live directory name predictable; deploy.sh looks for
# /etc/letsencrypt/live/${SITE_HOST}/ on every deploy.
LE_CERT="/etc/letsencrypt/live/${SITE_HOST}/fullchain.pem"
LE_KEY="/etc/letsencrypt/live/${SITE_HOST}/privkey.pem"

if [[ -n "${DOMAIN:-}" ]]; then MODE="domain"; else MODE="ip"; fi
log_header "StartLnk — Let's Encrypt certificate for ${SITE_HOST} (${MODE} mode)"

if [[ ! -f "${NGINX_SITE}" ]]; then
    log_error "${NGINX_SITE} not found. Run 'sudo bash deployment/deploy.sh' first."
    exit 1
fi

if ! command -v certbot >/dev/null 2>&1; then
    log_error "certbot not found. Run 'sudo bash deployment/install.sh' (installs the certbot snap)."
    exit 1
fi
CERTBOT_VERSION="$(certbot --version 2>&1 | awk '{print $2}')"
log_info "Using certbot ${CERTBOT_VERSION}"

CERTBOT_ARGS=(
    certonly --webroot -w "${WEBROOT}"
    --cert-name "${SITE_HOST}"
    --email "${ADMIN_EMAIL}" --agree-tos --no-eff-email
    --non-interactive --keep-until-expiring
    --deploy-hook "systemctl reload nginx"
)

resolve_ipv4() {
    getent ahostsv4 "$1" 2>/dev/null | awk 'NR==1 {print $1}'
}

if [[ "${MODE}" == "ip" ]]; then
    # ── IP-only mode ─────────────────────────────────────────────────────────
    # Let's Encrypt: --ip-address is new in Certbot 5.3, and webroot support
    # for IP addresses needs 5.4+. The "shortlived" profile is mandatory for
    # IP-address certificates.
    if ! version_at_least "${CERTBOT_VERSION}" "5.4.0"; then
        log_error "Certbot ${CERTBOT_VERSION} cannot issue IP-address certificates with webroot (needs 5.4+)."
        log_error "Install the snap: sudo bash deployment/install.sh"
        exit 1
    fi

    # The certificate is only useful if SERVER_IP really is this machine's
    # public address (e.g. an Elastic IP that got re-associated).
    # checkip.amazonaws.com is AWS's own "what is my IP" endpoint.
    PUBLIC_IP="$(curl -fsS --max-time 5 https://checkip.amazonaws.com 2>/dev/null | tr -d '[:space:]' || true)"
    if [[ -n "${PUBLIC_IP}" && "${PUBLIC_IP}" != "${SERVER_IP}" ]]; then
        log_error "This server's public IP is ${PUBLIC_IP}, but SERVER_IP is ${SERVER_IP}."
        log_error "Fix SERVER_IP in deployment/config, run deploy.sh, then retry."
        exit 1
    fi

    CERTBOT_ARGS+=(--ip-address "${SERVER_IP}" --preferred-profile shortlived)
    log_info "Requesting a short-lived (~6 day) certificate for ${SERVER_IP}; it renews automatically."
else
    # ── Domain mode ──────────────────────────────────────────────────────────
    # Let's Encrypt validates over the public internet, so each name must
    # already resolve here. A failed attempt counts against the rate limit,
    # so check first rather than letting certbot find out.
    apex_ip="$(resolve_ipv4 "${DOMAIN}")"
    if [[ -z "${apex_ip}" ]]; then
        log_error "${DOMAIN} does not resolve yet. Create its DNS A record first."
        exit 1
    fi
    if [[ -n "${SERVER_IP:-}" && "${apex_ip}" != "${SERVER_IP}" ]]; then
        log_error "${DOMAIN} resolves to ${apex_ip}, but SERVER_IP is ${SERVER_IP}."
        log_error "Update the DNS A record (or SERVER_IP) and wait for it to propagate."
        exit 1
    fi
    log_success "  ✓ ${DOMAIN} → ${apex_ip}"
    CERTBOT_ARGS+=(-d "${DOMAIN}")

    www_ip="$(resolve_ipv4 "www.${DOMAIN}")"
    if [[ -n "${www_ip}" && ( -z "${SERVER_IP:-}" || "${www_ip}" == "${SERVER_IP}" ) ]]; then
        CERTBOT_ARGS+=(-d "www.${DOMAIN}")
        log_success "  ✓ www.${DOMAIN} → ${www_ip}"
    else
        log_warn "  ! www.${DOMAIN} does not resolve to this server; issuing for ${DOMAIN} only."
    fi
fi

mkdir -p "${WEBROOT}/.well-known/acme-challenge"

if is_dry_run; then
    log_info "Dry run: asking Let's Encrypt's staging server to validate without issuing..."
    certbot "${CERTBOT_ARGS[@]}" --dry-run
    log_success "Staging validation passed. Re-run without --dry-run to issue the certificate."
    exit 0
fi

certbot "${CERTBOT_ARGS[@]}"

if [[ ! -f "${LE_CERT}" || ! -f "${LE_KEY}" ]]; then
    log_error "certbot finished but ${LE_CERT} is missing."
    exit 1
fi
log_success "Certificate issued: ${LE_CERT}"

# ── Point the live Nginx config at the new certificate ──────────────────────
# deploy.sh does this itself on the next deploy; doing it here means HTTPS is
# valid immediately without redeploying.
cp "${NGINX_SITE}" "${NGINX_SITE}.bak"
sed -i -E \
    -e "s|^([[:space:]]*ssl_certificate)[[:space:]]+[^;]+;|\1     ${LE_CERT};|" \
    -e "s|^([[:space:]]*ssl_certificate_key)[[:space:]]+[^;]+;|\1 ${LE_KEY};|" \
    "${NGINX_SITE}"

if ! nginx -t >/dev/null 2>&1; then
    log_error "Nginx rejected the updated config; restoring the previous one."
    mv "${NGINX_SITE}.bak" "${NGINX_SITE}"
    nginx -t
    exit 1
fi
rm -f "${NGINX_SITE}.bak"
service_reload nginx

log_success "HTTPS is live at https://${SITE_HOST} with a Let's Encrypt certificate."
log_info "Renewal is automatic. Check the timer with: systemctl list-timers 'snap.certbot*'"
log_info "Test renewal any time with: sudo certbot renew --dry-run"
