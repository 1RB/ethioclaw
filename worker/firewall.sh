#!/usr/bin/env bash
# For servers whose nftables rules block forwarded traffic, which cuts containers
# off. Lets EthioClaw's two networks through, and nothing else, and keeps them
# away from this server's own ports. Other containers and rules stay as they are.
#   sudo worker/firewall.sh show     what it would add
#   sudo worker/firewall.sh apply    adds it now and after each restart
#   sudo worker/firewall.sh remove   takes it out again
set -euo pipefail

unit=/etc/systemd/system/ethioclaw-firewall.service
copy=/usr/local/sbin/ethioclaw-firewall
mark=ethioclaw

# These names are set in compose.yml.
input_rules=(
  "iifname { \"ec-out\", \"ec-browser\" } ct state established,related accept"
  "iifname { \"ec-out\", \"ec-browser\" } drop"
)
forward_rules=(
  "iifname \"ec-browser\" oifname \"ec-browser\" accept"
  "iifname \"ec-browser\" drop"
  "iifname \"ec-out\" accept"
  "oifname \"ec-out\" ct state established,related accept"
)

remove_rules() {
  for chain in input forward; do
    nft -a list chain inet filter "$chain" |
      sed -n "s/.*comment \"$mark\" # handle \([0-9]*\)$/\1/p" |
      while read -r handle; do
        nft delete rule inet filter "$chain" handle "$handle"
      done
  done
}

# Each one goes to the top, so the last is added first. All of them or none.
print_rules() {
  local i
  for ((i = ${#input_rules[@]} - 1; i >= 0; i--)); do
    echo "insert rule inet filter input ${input_rules[i]} comment \"$mark\""
  done
  for ((i = ${#forward_rules[@]} - 1; i >= 0; i--)); do
    echo "insert rule inet filter forward ${forward_rules[i]} comment \"$mark\""
  done
}

case "${1:-show}" in
  show) print_rules ;;
  rules)
    remove_rules
    print_rules | nft -f -
    ;;
  apply)
    print_rules | nft -c -f -
    install -m 755 "$0" "$copy"
    cat > "$unit" <<UNIT
[Unit]
Description=Lets EthioClaw's containers through the firewall
After=nftables.service
PartOf=nftables.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=$copy rules

[Install]
WantedBy=multi-user.target nftables.service
UNIT
    systemctl daemon-reload
    systemctl enable ethioclaw-firewall.service
    systemctl restart ethioclaw-firewall.service
    ;;
  remove)
    remove_rules
    systemctl disable ethioclaw-firewall.service 2>/dev/null || true
    rm -f "$unit" "$copy"
    systemctl daemon-reload
    ;;
  *)
    echo "Usage: $0 show|apply|remove" >&2
    exit 1
    ;;
esac
