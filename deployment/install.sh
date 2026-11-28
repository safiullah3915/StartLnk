#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
#  StartLnk — Production System Dependencies Installer
# ══════════════════════════════════════════════════════════════════════════════
#  Prepares a fresh Ubuntu VPS (24.04 / 26.04) by installing all required
#  system packages, Python runtimes, Node.js, database servers, web servers,
#  and security tooling.
#
#  NOTE: This installer ONLY prepares system dependencies.
#  It DOES NOT deploy code, configure databases, or build the application.
# ══════════════════════════════════════════════════════════════════════════════

set -Eeuo pipefail

# Determine framework root directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

# Source shared library modules
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/common.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/logging.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/config.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/validation.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/packages.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/permissions.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/services.sh"
# shellcheck disable=SC1091
source "${SCRIPT_DIR}/lib/helpers.sh"

# Script Metadata
FRAMEWORK_VERSION="2.0.0"
SCRIPT_NAME="install.sh"
SCRIPT_DESC="Prepares fresh Ubuntu VPS system dependencies for StartLnk"
SCRIPT_USAGE="sudo bash deployment/install.sh [--dry-run] [--help]"

# Parse common arguments (--help, --dry-run)
parse_common_args "${SCRIPT_NAME}" "${SCRIPT_DESC}" "${SCRIPT_USAGE}" "$@"

# Log File Setup
LOG_FILE="/var/log/startlnk_install.log"
if [[ ! -w "/var/log" ]]; then
    LOG_FILE="/tmp/startlnk_install.log"
fi

# Track execution statistics
INSTALLED_PKGS=()
SKIPPED_PKGS=()
WARNINGS=()
ERRORS=()

# Gather System Information
SYSTEM_USER="$(whoami 2>/dev/null || echo "${USER:-unknown}")"
ARCH="$(uname -m 2>/dev/null || echo "unknown")"
UBUNTU_VER="Unknown"
if [[ -f /etc/os-release ]]; then
    # shellcheck disable=SC1091
    source /etc/os-release
    UBUNTU_VER="${VERSION_ID:-${PRETTY_NAME:-Ubuntu}}"
fi

# Print System Banner
log_header "StartLnk Deployment Framework — System Installer v${FRAMEWORK_VERSION}"
log_info "Framework Version : ${FRAMEWORK_VERSION}"
log_info "Execution Date    : $(generate_timestamp)"
log_info "Operating System  : Ubuntu ${UBUNTU_VER}"
log_info "Architecture      : ${ARCH}"
log_info "Detected User     : ${SYSTEM_USER}"
log_info "Log File Location : ${LOG_FILE}"
echo ""

# Pre-flight Privilege & OS Verification
log_info "Performing pre-flight system checks..."
if ! check_root; then
    ERRORS+=("Privilege Check: Root/sudo required to install system packages.")
    log_error "Installer must be run as root or with sudo privileges."
    exit 1
fi

if ! check_ubuntu; then
    WARNINGS+=("OS Verification: System is not explicitly recognized as Ubuntu 24.04/26.04.")
fi

# Load Master Configuration (if config exists)
CONFIG_FILE="${PROJECT_ROOT}/deployment/config"
if [[ -f "${CONFIG_FILE}" ]]; then
    log_info "Loading master deployment config: ${CONFIG_FILE}"
    load_config "${CONFIG_FILE}" || true
else
    log_warn "Master config '${CONFIG_FILE}' not found. Using system defaults for installation phase."
fi

# Define Mandatory System Packages
REQUIRED_PACKAGES=(
    "git"
    "python3"
    "python3-pip"
    "python3-venv"
    "python3-dev"
    "build-essential"
    # "postgresql" pulls in the current major (16 on 24.04, 18 on 26.04),
    # which already includes the contrib extensions. The separate
    # postgresql-contrib package no longer exists on Ubuntu 26.04.
    "postgresql"
    "redis-server"
    # nodejs: see the Node.js section below (version-dependent source).
    # certbot: installed as a snap below. Ubuntu's apt certbot (4.0 on
    # 26.04) cannot issue Let's Encrypt IP-address certificates (5.3+).
    "nginx"
    "openssl"
    "curl"
    "unzip"
    "tree"
    "ufw"
)

log_header "Evaluating & Installing System Package Dependencies"

# Evaluate packages to separate installed vs missing
TO_INSTALL=()
for pkg in "${REQUIRED_PACKAGES[@]}"; do
    if pkg_is_installed "${pkg}"; then
        SKIPPED_PKGS+=("${pkg}")
        log_info "  [SKIPPED] Package already installed: ${pkg}"
    else
        TO_INSTALL+=("${pkg}")
    fi
done

# Install missing packages
if [[ ${#TO_INSTALL[@]} -gt 0 ]]; then
    log_info "Installing missing packages: ${TO_INSTALL[*]}"
    pkg_update
    for pkg in "${TO_INSTALL[@]}"; do
        if pkg_install "${pkg}"; then
            INSTALLED_PKGS+=("${pkg}")
            log_success "  [INSTALLED] Successfully installed package: ${pkg}"
        else
            ERRORS+=("Package Installation Failed: ${pkg}")
            log_error "Failed to install package: ${pkg}"
        fi
    done
else
    log_success "All mandatory system packages are already installed."
fi

# ── Swap (small instances) ───────────────────────────────────────────────────
# A t3.micro has 1 GiB of RAM. PostgreSQL, Redis and Gunicorn fit, but the
# Vite build and pip installs during a deploy can push past it and get
# killed by the OOM killer. A 2 GiB swap file gives them headroom.
log_header "Ensuring swap space"
MEM_KB="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)"
SWAP_KB="$(awk '/^SwapTotal:/ {print $2}' /proc/meminfo)"
if [[ "${SWAP_KB}" -gt 0 ]]; then
    log_info "  [SKIPPED] Swap already configured ($((SWAP_KB / 1024)) MiB)"
elif [[ "${MEM_KB}" -ge 4000000 ]]; then
    log_info "  [SKIPPED] $((MEM_KB / 1024)) MiB RAM — no swap needed"
elif is_dry_run; then
    echo -e "\033[0;33m[DRY-RUN]\033[0m Create and enable 2 GiB /swapfile"
else
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
    swapon /swapfile
    grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    INSTALLED_PKGS+=("2 GiB swap file")
    log_success "  [INSTALLED] 2 GiB swap file enabled (persists across reboots)"
fi

# ── Node.js ──────────────────────────────────────────────────────────────────
# Vite 7 needs Node 20.19+ (or 22.12+). Ubuntu 26.04's own nodejs is 22.x
# and is used as-is; Ubuntu 24.04's is 18.x, so there the Node 22 LTS line
# is installed from NodeSource instead.
NODE_MIN_VERSION="20.19.0"
NODE_MAJOR=22
log_header "Ensuring Node.js ${NODE_MIN_VERSION}+"

CURRENT_NODE="$(node -v 2>/dev/null | sed 's/^v//' || true)"
# Fresh package lists, so the candidate version below is current
pkg_update
# Upstream version of Ubuntu's candidate, e.g. "22.22.1+dfsg+..." -> "22.22.1"
APT_NODE="$(apt-cache policy nodejs 2>/dev/null | awk '/Candidate:/ {print $2}' | sed -E 's/^[0-9]+://; s/[^0-9.].*$//')"
if [[ -n "${CURRENT_NODE}" ]] && version_at_least "${CURRENT_NODE}" "${NODE_MIN_VERSION}"; then
    SKIPPED_PKGS+=("nodejs (${CURRENT_NODE})")
    log_info "  [SKIPPED] Node.js ${CURRENT_NODE} already satisfies >= ${NODE_MIN_VERSION}"
elif [[ -n "${APT_NODE}" ]] && version_at_least "${APT_NODE}" "${NODE_MIN_VERSION}"; then
    log_info "Ubuntu's nodejs ${APT_NODE} is new enough; installing it from the Ubuntu archive..."
    pkg_install nodejs npm
    if ! is_dry_run; then
        INSTALLED_PKGS+=("nodejs ($(node -v))")
        log_success "  [INSTALLED] Node.js $(node -v) with npm $(npm -v)"
    fi
elif is_dry_run; then
    echo -e "\033[0;33m[DRY-RUN]\033[0m Install Node.js ${NODE_MAJOR}.x from NodeSource"
else
    log_info "Ubuntu's nodejs (${APT_NODE:-none}) is too old; installing ${NODE_MAJOR}.x from NodeSource..."
    # Ubuntu's separate npm package conflicts with NodeSource's nodejs (which
    # bundles npm), so remove it first if a previous install pulled it in.
    if pkg_is_installed "npm"; then
        DEBIAN_FRONTEND=noninteractive apt-get remove -y -qq npm
    fi
    NODESOURCE_SETUP="$(mktemp)"
    curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" -o "${NODESOURCE_SETUP}"
    bash "${NODESOURCE_SETUP}"
    rm -f "${NODESOURCE_SETUP}"
    DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nodejs
    INSTALLED_PKGS+=("nodejs ($(node -v))")
    log_success "  [INSTALLED] Node.js $(node -v) with npm $(npm -v)"
fi

# ── Certbot (snap) ───────────────────────────────────────────────────────────
# Certbot's own documentation recommends the snap. It is also the only way to
# get Certbot 5.4+ on Ubuntu 24.04/26.04, which Let's Encrypt IP-address
# certificates require (used until the site has a domain). The snap brings
# its own renewal timer (snap.certbot.renew.timer).
log_header "Ensuring Certbot (snap)"
if is_dry_run; then
    echo -e "\033[0;33m[DRY-RUN]\033[0m apt-get remove certbot; snap install --classic certbot"
else
    # An apt certbot would shadow or fight with the snap; Certbot's
    # instructions say to remove it first.
    if pkg_is_installed "certbot"; then
        DEBIAN_FRONTEND=noninteractive apt-get remove -y -qq certbot python3-certbot-nginx || true
    fi
    if ! command -v snap >/dev/null 2>&1; then
        pkg_install snapd
    fi
    if snap list certbot >/dev/null 2>&1; then
        snap refresh certbot >/dev/null 2>&1 || true
        SKIPPED_PKGS+=("certbot snap")
    else
        snap install --classic certbot
        INSTALLED_PKGS+=("certbot snap")
    fi
    ln -sf /snap/bin/certbot /usr/local/bin/certbot
    log_success "  ✓ $(certbot --version 2>&1)"
fi

# ── Python version ───────────────────────────────────────────────────────────
# Django 6.0 supports Python 3.12–3.14 (Ubuntu 24.04: 3.12, 26.04: 3.14).
PYTHON_VERSION="$(python3 -c 'import sys; print("%d.%d.%d" % sys.version_info[:3])' 2>/dev/null || echo "0")"
if ! version_at_least "${PYTHON_VERSION}" "3.12.0"; then
    ERRORS+=("Python ${PYTHON_VERSION} is too old: Django 6 needs 3.12+ (use Ubuntu 24.04 or 26.04).")
    log_error "Python ${PYTHON_VERSION} is too old: Django 6 needs Python 3.12+. Use Ubuntu 24.04 or 26.04."
else
    log_success "  ✓ Python ${PYTHON_VERSION} satisfies >= 3.12"
fi

# ── Services ─────────────────────────────────────────────────────────────────
# PostgreSQL and Redis must be running and start on boot (Redis is required:
# login tokens live in it).
for svc in postgresql redis-server nginx; do
    if is_dry_run; then
        echo -e "\033[0;33m[DRY-RUN]\033[0m systemctl enable --now ${svc}"
    else
        systemctl enable --now "${svc}" >/dev/null 2>&1 \
            && log_success "  ✓ ${svc} enabled and running" \
            || WARNINGS+=("Service: could not enable/start ${svc}")
    fi
done

# System Dependency Validation Checks
log_header "Validating Core Binary & Service Binaries"

VALIDATION_COMMANDS=(
    "git"
    "python3"
    "pip3"
    "node"
    "npm"
    "psql"
    "redis-cli"
    "nginx"
    "certbot"
    "ufw"
)

for cmd in "${VALIDATION_COMMANDS[@]}"; do
    if check_command "${cmd}"; then
        log_success "  ✓ Binary verified in PATH: ${cmd}"
    else
        WARNINGS+=("Binary Check: Command '${cmd}' not found in system PATH.")
    fi
done

# Ensure System Deploy User & Group
TARGET_USER="${DEPLOY_USER:-safi}"
TARGET_GROUP="${DEPLOY_GROUP:-www-data}"
log_info "Ensuring system deployment user '${TARGET_USER}' belongs to group '${TARGET_GROUP}'..."
ensure_user "${TARGET_USER}" "${TARGET_GROUP}"

# Installation Summary Report
log_header "Installer Execution Summary Report"

log_info "Installed Packages (${#INSTALLED_PKGS[@]}):"
if [[ ${#INSTALLED_PKGS[@]} -gt 0 ]]; then
    for pkg in "${INSTALLED_PKGS[@]}"; do
        echo -e "  - ${pkg}"
    done
else
    echo "  (None - system was already up to date)"
fi

echo ""
log_info "Skipped / Pre-existing Packages (${#SKIPPED_PKGS[@]}):"
if [[ ${#SKIPPED_PKGS[@]} -gt 0 ]]; then
    for pkg in "${SKIPPED_PKGS[@]}"; do
        echo -e "  - ${pkg}"
    done
fi

echo ""
log_info "Warnings (${#WARNINGS[@]}):"
if [[ ${#WARNINGS[@]} -gt 0 ]]; then
    for warn in "${WARNINGS[@]}"; do
        log_warn "${warn}"
    done
else
    echo "  (None)"
fi

echo ""
log_info "Errors (${#ERRORS[@]}):"
if [[ ${#ERRORS[@]} -gt 0 ]]; then
    for err in "${ERRORS[@]}"; do
        log_error "${err}"
    done
else
    echo "  (None)"
fi

echo ""
log_info "Log File Location: ${LOG_FILE}"

if [[ ${#ERRORS[@]} -gt 0 ]]; then
    log_error "Installer completed with errors. Please check the log file."
    exit 1
else
    log_success "System dependencies installation completed successfully."
    log_info "Next steps: sudo bash deployment/postgres.sh, then sudo bash deployment/deploy.sh"
fi
