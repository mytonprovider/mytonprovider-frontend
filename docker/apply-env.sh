#!/bin/sh
set -eu

html=/usr/share/nginx/html

if ! grep -Eq '%(SITE_URL|API_URL)%' "$html/index.html"; then
  echo "$0: no placeholders in index.html, the urls stay as built"
  exit 0
fi

site_url=${SITE_URL:-https://mytonprovider.org}
api_url=${API_URL:-https://mytonprovider.org/api/v1}

check() {
  case $2 in
    *[!A-Za-z0-9.:/_~-]*) ;;
    *) printf '%s\n' "$2" | grep -Eqx 'https?://[A-Za-z0-9.-]+(:[0-9]+)?(/[A-Za-z0-9._~-]+)*' && return ;;
  esac
  echo "$0: $1 must be an http(s) url without a trailing slash, got '$2'" >&2
  exit 1
}

check SITE_URL "$site_url"
check API_URL "$api_url"

sed -e "s|%SITE_URL%|$site_url|g" \
  -e "s|%API_URL%|$api_url|g" \
  "$html/index.html" > "$html/index.html.tmp"
mv "$html/index.html.tmp" "$html/index.html"

echo "$0: SITE_URL=$site_url API_URL=$api_url"
