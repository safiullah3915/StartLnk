#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
#  StartLnk — Roll Back to a Previous Release
# ══════════════════════════════════════════════════════════════════════════════
#  Points the `current` symlink at an earlier release in releases/ and restarts
#  Gunicorn. Systemd and Nginx read every path through `current`, so nothing
#  else needs re-rendering.
#
#  Database migrations are NOT reversed. Rolling back across a migration that
#  removed or renamed a column can leave the older code unable to run; in that
#  case restore the pre-deploy database backup as well.
#
#  Usage:
#    sudo bash deployment/rollback.sh                 # previous release
#    sudo bash deployment/rollback.sh 20261128-101500 # a specific release
#    sudo bash deployment/rollback.sh --list          # show releases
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

SCRIPT_NAME="rollback.sh"
SCRIPT_DESC="Switches the live site back to a previous release"
SCRIPT_USAGE="sudo bash deployment/rollback.sh [RELEASE_TIMESTAMP | --list] [--dry-run] [--help]"
parse_common_args "${SCRIPT_NAME}" "${SCRIPT_DESC}" "${SCRIPT_USAGE}" "$@"

TARGET=""
LIST_ONLY=0
for arg in "$@"; do
    case "${arg}" in
        --list) LIST_ONLY=1 ;;
        --dry-run|--help|-h) ;;
        *) TARGET="${arg}" ;;
    esac
done

load_config "${PROJECT_ROOT}/deployment/config"
check_root

# Share deploy.sh's lock so a rollback can never interleave with a deploy.
LOCK_FILE="/var/lock/startlnk_deploy.lock"
[[ -w "/var/lock" ]] || LOCK_FILE="/tmp/startlnk_deploy.lock"
exec 200>"${LOCK_FILE}"
if ! flock -n 200; then
    log_error "A deployment is running (lock: ${LOCK_FILE}). Try again when it finishes."
    exit 1
fi

ACTIVE="$(basename "$(readlink -f "${CURRENT_SYM_DIR}" 2>/dev/null || echo none)")"
mapfile -t RELEASES < <(find "${RELEASES_DIR}" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' 2>/dev/null | sort)

if [[ ${#RELEASES[@]} -eq 0 ]]; then
    log_error "No releases found in ${RELEASES_DIR}."
    exit 1
fi

if [[ ${LIST_ONLY} -eq 1 ]]; then
    log_header "Releases in ${RELEASES_DIR} (oldest first)"
    for r in "${RELEASES[@]}"; do
        if [[ "${r}" == "${ACTIVE}" ]]; then echo "  * ${r}  (active)"; else echo "    ${r}"; fi
    done
    exit 0
fi

# Default target: the release immediately before the active one.
if [[ -z "${TARGET}" ]]; then
    for i in "${!RELEASES[@]}"; do
        if [[ "${RELEASES[$i]}" == "${ACTIVE}" && ${i} -gt 0 ]]; then
            TARGET="${RELEASES[$((i - 1))]}"
        fi
    done
    if [[ -z "${TARGET}" ]]; then
        log_error "No release older than the active one (${ACTIVE}) to roll back to."
        exit 1
    fi
fi

TARGET_DIR="${RELEASES_DIR}/${TARGET}"
if [[ ! -d "${TARGET_DIR}" ]]; then
    log_error "Release '${TARGET}' not found. Use --list to see available releases."
    exit 1
fi
if [[ "${TARGET}" == "${ACTIVE}" ]]; then
    log_warn "Release ${TARGET} is already active. Nothing to do."
    exit 0
fi

# Only switch to a release that finished building.
for required in backend/venv/bin/gunicorn backend/.env frontend/dist/index.html; do
    if [[ ! -e "${TARGET_DIR}/${required}" ]]; then
        log_error "Release ${TARGET} is incomplete (missing ${required}); refusing to activate it."
        exit 1
    fi
done

log_header "Rolling back: ${ACTIVE} → ${TARGET}"
log_warn "Database migrations are not reversed by a rollback."

if is_dry_run; then
    echo -e "\033[0;33m[DRY-RUN]\033[0m ln -sfn ${TARGET_DIR} ${CURRENT_SYM_DIR}"
    echo -e "\033[0;33m[DRY-RUN]\033[0m systemctl restart ${APP_NAME}.service && systemctl reload nginx"
    exit 0
fi

atomically_symlink "${TARGET_DIR}" "${CURRENT_SYM_DIR}"
service_restart "${APP_NAME}.service"
service_reload nginx

sleep 2
if service_is_active "${APP_NAME}.service"; then
    log_success "Rolled back to ${TARGET}. ${APP_NAME}.service is active."
else
    log_error "${APP_NAME}.service is not active after rollback — check: journalctl -u ${APP_NAME}.service"
    exit 1
fi
