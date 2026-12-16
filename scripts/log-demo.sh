#!/usr/bin/env bash
# Preview of the dev server's log (serve.mjs prints the same format): one line per event, with
# a light touch of colour. Plays a few edits, several files at once, and a failed build.
#   bash scripts/log-demo.sh          the dev server (bun dev): startup, edits, a failed build
#   bash scripts/log-demo.sh static   the static server (bun run serve): just the startup line
#   FAST=1 bash scripts/log-demo.sh   no pauses
#   NO_COLOR=1 ...                    plain text

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
    DIM=$'\e[2m' BLU=$'\e[36m' YEL=$'\e[2;33m' GRN=$'\e[32m' CYN=$'\e[2;36m' RED=$'\e[31m' R=$'\e[0m'
else
    DIM= BLU= YEL= GRN= CYN= RED= R=
fi

nap() { [[ -n "${FAST:-}" ]] || sleep "$1"; }
# log <event> <colour> <detail>
log() { printf '%s%s%s  %s%-9s%s%s\n' "$DIM" "$(date +%H:%M:%S)" "$R" "$2" "$1" "$R" "$3"; }

if [[ "${1:-}" == static ]]; then
    printf '\nnour docs serving on\n  %shttp://localhost:6687%s%s  (static, no reload)%s\n\n' "$BLU" "$R" "$DIM" "$R"
    exit 0
fi

printf '\nnour docs serving on\n  %shttp://localhost:6687%s\n\n' "$BLU" "$R"
log watching "$CYN" "content, src, generator  (Ctrl+C to stop)"
log built "$GRN" "10 pages, 63 sections  ${DIM}114ms${R}"
nap 1

# a normal edit: change -> built -> reload
log change "$YEL" "src/flower.js"
nap 0.17
log built "$GRN" "10 pages, 63 sections  ${DIM}172ms${R}"
log reload "$CYN" "1 tab"
nap 1

log change "$YEL" "content/cli.md"
nap 0.17
log built "$GRN" "10 pages, 63 sections  ${DIM}174ms${R}"
log reload "$CYN" "2 tabs"
nap 1

# several files saved at once are one build
log change "$YEL" "src/style.css (+2 more)"
nap 0.18
log built "$GRN" "10 pages, 63 sections  ${DIM}176ms${R}"
log reload "$CYN" "1 tab"
nap 1

# nothing is connected
log change "$YEL" "src/app.js"
nap 0.15
log built "$GRN" "10 pages, 63 sections  ${DIM}151ms${R}"
log reload "$CYN" "no tabs open"
nap 1

# a failed build: the error text sits dimmed under the line, and nothing reloads
log change "$YEL" "generator/pages.mjs"
nap 0.1
log error "$RED" "build failed  ${DIM}93ms${R}"
printf '%s          SyntaxError: Unexpected token ")" at generator/pages.mjs:12%s\n' "$DIM" "$R"
