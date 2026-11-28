#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
#  StartLnk — Configuration Loader & Resolver Library
# ══════════════════════════════════════════════════════════════════════════════
#  Loads deployment/config, validates required variables, and resolves derived paths.
# ══════════════════════════════════════════════════════════════════════════════

if [[ -n "${_STARTLNK_LIB_CONFIG_LOADED:-}" ]]; then
    return 0
fi
_STARTLNK_LIB_CONFIG_LOADED=1

# Function: load_config
# Purpose: Sources the master deployment config file and exports derived variables
load_config() {
    local config_file="${1:-deployment/config}"

    if [[ ! -f "${config_file}" ]]; then
        if declare -f log_error >/dev/null; then
            log_error "Configuration file not found: ${config_file}"
            log_error "Please copy deployment/config.example to ${config_file} and fill in all variables."
        else
            echo "[ERROR] Configuration file not found: ${config_file}" >&2
        fi
        return 1
    fi

    # Source the config file safely
    # shellcheck disable=SC1090
    source "${config_file}"

    # Export derived paths based on DEPLOY_ROOT
    DEPLOY_ROOT="${DEPLOY_ROOT:-/home/${DEPLOY_USER:-safi}/${APP_NAME:-startlnk}}"
    RELEASES_DIR="${DEPLOY_ROOT}/releases"
    SHARED_DIR="${DEPLOY_ROOT}/shared"
    CURRENT_SYM_DIR="${DEPLOY_ROOT}/current"
    SOCKET_PATH="${SOCKET_PATH:-/run/${APP_NAME:-startlnk}.sock}"

    # Resolve GUNICORN_WORKERS if "auto" or non-numeric
    if [[ -z "${GUNICORN_WORKERS:-}" || "${GUNICORN_WORKERS:-}" == "auto" || ! "${GUNICORN_WORKERS}" =~ ^[0-9]+$ ]]; then
        local cores
        cores=$(nproc 2>/dev/null || echo 1)
        GUNICORN_WORKERS=$((cores * 2 + 1))
    fi

    # ── Site identity: domain mode or IP-only mode ───────────────────────────
    # DOMAIN is optional. Without one the site is served on SERVER_IP alone
    # (HTTPS via a Let's Encrypt IP-address certificate, see ssl.sh).
    # SITE_HOST is the single canonical name: certificate name, VITE_APP_URL.
    SITE_HOST="${DOMAIN:-${SERVER_IP:-}}"
    if [[ -n "${DOMAIN:-}" ]]; then
        SITE_NAMES=("${DOMAIN}" "www.${DOMAIN}")
        if [[ -n "${SERVER_IP:-}" ]]; then
            SITE_NAMES+=("${SERVER_IP}")
        fi
    else
        SITE_NAMES=("${SERVER_IP:-}")
    fi
    # Space-separated for Nginx's server_name
    SERVER_NAMES="${SITE_NAMES[*]}"

    # ── Django host / origin settings, derived unless set ────────────────────
    # ALLOWED_HOSTS must never render empty: with DEBUG=False Django rejects
    # every request whose Host header is not listed, with a 400.
    # localhost/127.0.0.1 let on-box health checks (curl) reach the app.
    if [[ -z "${ALLOWED_HOSTS:-}" ]]; then
        ALLOWED_HOSTS="$(IFS=,; echo "${SITE_NAMES[*]}"),localhost,127.0.0.1"
    fi
    if [[ -z "${CSRF_TRUSTED_ORIGINS:-}" ]]; then
        local origins=() name
        for name in "${SITE_NAMES[@]}"; do origins+=("https://${name}"); done
        CSRF_TRUSTED_ORIGINS="$(IFS=,; echo "${origins[*]}")"
    fi

    # Django's file log lives in the persistent shared directory so it
    # survives releases and is covered by the logrotate rule.
    DJANGO_LOG_FILE="${DJANGO_LOG_FILE:-${SHARED_DIR}/logs/django.log}"

    export DEPLOY_ROOT RELEASES_DIR SHARED_DIR CURRENT_SYM_DIR SOCKET_PATH GUNICORN_WORKERS
    export ALLOWED_HOSTS CSRF_TRUSTED_ORIGINS DJANGO_LOG_FILE SITE_HOST SERVER_NAMES
    return 0
}

# Function: is_ip_address
# Purpose: Succeeds if $1 looks like a dotted IPv4 address
is_ip_address() {
    [[ "$1" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]]
}

# Function: validate_config
# Purpose: Ensures all mandatory variables are present in the config
validate_config() {
    local missing_vars=()
    local required_vars=(
        "APP_NAME"
        # DOMAIN or SERVER_IP — at least one (checked below)
        "SITE_HOST"
        "DEPLOY_USER"
        "DEPLOY_GROUP"
        "DEPLOY_ROOT"
        "SECRET_KEY"
        "DB_NAME"
        "DB_USER"
        "DB_PASSWORD"
        # Required, not optional: login tokens and presence live in the cache,
        # so without one shared Redis each Gunicorn worker sees different
        # sessions and users are logged out at random.
        "REDIS_URL"
    )

    for var in "${required_vars[@]}"; do
        if [[ -z "${!var:-}" ]]; then
            if [[ "${var}" == "SITE_HOST" ]]; then
                missing_vars+=("DOMAIN-or-SERVER_IP")
            else
                missing_vars+=("${var}")
            fi
        fi
    done

    if [[ -n "${SERVER_IP:-}" ]] && ! is_ip_address "${SERVER_IP}"; then
        if declare -f log_error >/dev/null; then
            log_error "SERVER_IP='${SERVER_IP}' is not an IPv4 address."
        fi
        return 1
    fi
    if [[ -n "${DOMAIN:-}" ]] && is_ip_address "${DOMAIN}"; then
        if declare -f log_error >/dev/null; then
            log_error "DOMAIN is an IP address. Leave DOMAIN empty and set SERVER_IP for IP-only mode."
        fi
        return 1
    fi

    if [[ ${#missing_vars[@]} -gt 0 ]]; then
        if declare -f log_error >/dev/null; then
            log_error "Missing required configuration variables: ${missing_vars[*]}"
        else
            echo "[ERROR] Missing required configuration variables: ${missing_vars[*]}" >&2
        fi
        return 1
    fi

    # Refuse to deploy with the placeholder secrets from config.example.
    local placeholder_vars=()
    for var in SECRET_KEY DB_PASSWORD; do
        if [[ "${!var}" == change-this* ]]; then
            placeholder_vars+=("${var}")
        fi
    done
    if [[ ${#placeholder_vars[@]} -gt 0 ]]; then
        if declare -f log_error >/dev/null; then
            log_error "Still set to the config.example placeholder: ${placeholder_vars[*]}"
        else
            echo "[ERROR] Still set to the config.example placeholder: ${placeholder_vars[*]}" >&2
        fi
        return 1
    fi

    return 0
}
