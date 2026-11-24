#!/usr/bin/env bash
# Initial preparation only: does not restore a database or switch production.
set -euo pipefail
umask 027
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
. /etc/os-release
[[ $ID == ubuntu && $VERSION_ID == 24.04 ]] || {
  echo 'This bootstrap is intended for Ubuntu 24.04.' >&2; exit 1;
}
if ss -lnt '( sport = :3000 or sport = :4000 )' | grep -q LISTEN; then
  echo 'An application is already running. Audit the existing setup instead of rerunning initial bootstrap.' >&2
  exit 1
fi
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg xz-utils git build-essential \
  nginx ufw fail2ban unattended-upgrades postgresql-common certbot \
  python3-certbot-nginx rsync

# Match the source database major version; Ubuntu's default is a different major.
install -d /usr/share/postgresql-common/pgdg
curl --fail --silent --show-error --location \
  https://www.postgresql.org/media/keys/ACCC4CF8.asc \
  -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc
architecture=$(dpkg --print-architecture)
cat > /etc/apt/sources.list.d/pgdg.sources <<EOF
Types: deb
URIs: https://apt.postgresql.org/pub/repos/apt
Suites: noble-pgdg
Architectures: $architecture
Components: main
Signed-By: /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc
EOF
apt-get update
apt-get install -y postgresql-17 postgresql-client-17

# Fetch the current maintained Node 22 patch, with the published SHA-256.
case "$architecture" in
  amd64) node_arch=x64 ;;
  arm64) node_arch=arm64 ;;
  *) echo 'Unsupported Node architecture.' >&2; exit 1 ;;
esac
task_dir=$(mktemp -d)
trap 'rm -rf "$task_dir"' EXIT
cd "$task_dir"
curl --fail --silent --show-error --location \
  https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt -o SHASUMS256.txt
node_file=$(awk -v suffix="-linux-${node_arch}.tar.xz" \
  '$2 ~ /^node-v22\.[0-9]+\.[0-9]+-linux-/ && substr($2,length($2)-length(suffix)+1)==suffix {print $2}' SHASUMS256.txt)
[[ $node_file =~ ^node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)\.tar\.xz$ ]] || {
  echo 'Node release metadata was not recognized.' >&2; exit 1;
}
curl --fail --silent --show-error --location \
  "https://nodejs.org/dist/latest-v22.x/$node_file" -o "$node_file"
awk -v file="$node_file" '$2==file' SHASUMS256.txt | sha256sum --check -
tar -xJf "$node_file" -C /usr/local --strip-components=1
npm install --global pnpm@11.9.0 pm2@6

# Application and PostgreSQL run under separate unprivileged accounts.
if ! id posmivo >/dev/null 2>&1; then
  useradd --system --create-home --home-dir /var/lib/posmivo --shell /bin/bash posmivo
fi
install -d -o posmivo -g posmivo -m 0750 /srv/posmivo /srv/posmivo/releases /srv/posmivo/shared
install -d -o postgres -g postgres -m 0700 /var/backups/posmivo

# Network configuration: do not expose database, API, or Next directly.
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw default deny incoming
ufw default allow outgoing
ufw --force enable
systemctl enable --now postgresql nginx fail2ban

echo 'Bootstrap complete. Database restore, application deployment and HTTPS are separate steps.'
node --version
pnpm --version
sudo -u postgres psql -Atc 'show server_version'
ufw status
