#!/bin/bash
set -eux
dnf install -y docker
systemctl enable --now docker
usermod -aG docker ec2-user
mkdir -p /usr/local/lib/docker/cli-plugins
curl -fsSL "https://github.com/docker/compose/releases/download/v2.32.4/docker-compose-linux-x86_64" -o /usr/local/lib/docker/cli-plugins/docker-compose
chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
mkdir -p /opt/naab
chown ec2-user:ec2-user /opt/naab
echo "Docker ready. Copy naab-be project and .env to /opt/naab then: docker compose -f docker-compose.prod.yml up -d" > /opt/naab/README-BOOTSTRAP.txt
