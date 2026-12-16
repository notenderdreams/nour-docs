#!/usr/bin/env bash
# Six variants of the "live status line" log: something spins while a build runs, then the line
# turns into its result. Same three simulated edits for each; the times are the simulated work.
#   bash scripts/log-live.sh          all variants
#   bash scripts/log-live.sh 4        only variant 4
#   FAST=1 bash scripts/log-live.sh   no pauses
# The animation is slowed down (SLOW) so you can see it; the milliseconds shown are the real ones.
# Works on macOS's bash 3.2. Colours and in-place redraws need a real terminal.

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
    DIM=$'\e[2m' RED=$'\e[31m' GRN=$'\e[32m' YEL=$'\e[33m' CYN=$'\e[36m' B=$'\e[1m' R=$'\e[0m'
else
    DIM= RED= GRN= YEL= CYN= B= R=
fi
CLR=$'\e[K'
UP=$'\e[A'
trap 'printf "\e[?25h"' EXIT
printf '\e[?25l'

DOTS=(⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏)
FILES=(src/flower.js content/cli.md src/style.css)
GEN=(62 48 71)
SEARCH=(18 9 22)
COPY=(21 14 30)
STEP=50 # ms per frame
SLOW=6  # real builds take ~100ms, too fast to see: the animation runs this many times slower

now() { date +%H:%M:%S; }
nap() { [[ -n "${FAST:-}" ]] || sleep "$1"; }
frame() { nap 0.05; } # one animation tick
stamp() { printf '%s%s%s' "$DIM" "$(now)" "$R"; }
title() { printf '\n%s%s%s\n%s%s%s\n' "$B" "$1" "$R" "$DIM" "$2" "$R"; }
total() { echo $((GEN[$1] + SEARCH[$1] + COPY[$1])); }
# frames needed to show `ms` of work
frames() { local n=$(($1 * SLOW / STEP)); ((n < 1)) && n=1; echo "$n"; }

# 1. braille spinner with a ticking timer ----------------------------------------------------
v1() {
    title "1. spinner + timer" "braille spinner and a live millisecond counter; becomes the result"
    local i n t f
    for i in 0 1 2; do
        t=$(total "$i")
        for ((n = 1; n <= $(frames "$t"); n++)); do
            printf '\r%s%s %s%s%s building %s %s%sms%s' "$CLR" "$(stamp)" "$CYN" "${DOTS[n % 10]}" "$R" "${FILES[i]}" "$DIM" $((n * STEP / SLOW)) "$R"
            frame
        done
        printf '\r%s%s %s✓%s built %s %s%sms%s\n' "$CLR" "$(stamp)" "$GRN" "$R" "${FILES[i]}" "$B" "$t" "$R"
        nap 0.3
    done
}

# 2. progress bar that fills phase by phase ---------------------------------------------------
v2() {
    title "2. progress bar" "a bar fills as each phase completes; the phase name is shown beside it"
    local i p n w=20 filled bar
    local names=(generate search copy)
    for i in 0 1 2; do
        local parts=("${GEN[i]}" "${SEARCH[i]}" "${COPY[i]}") done=0 t
        t=$(total "$i")
        for p in 0 1 2; do
            for ((n = 1; n <= $(frames "${parts[p]}"); n++)); do
                filled=$(((done * w + (parts[p] * n / $(frames "${parts[p]}")) * w) / t))
                ((filled > w)) && filled=$w
                bar=$(printf '%*s' "$filled" '' | tr ' ' '█')$(printf '%*s' $((w - filled)) '' | tr ' ' '░')
                printf '\r%s%s %s%s%s %s%s%s %s' "$CLR" "$(stamp)" "$CYN" "$bar" "$R" "$YEL" "${names[p]}" "$R" "${FILES[i]}"
                frame
            done
            done=$((done + parts[p]))
        done
        printf '\r%s%s %s%s%s %s✓%s built %s %s%sms%s\n' "$CLR" "$(stamp)" "$GRN" "$(printf '%*s' "$w" '' | tr ' ' '█')" "$R" "$GRN" "$R" "${FILES[i]}" "$B" "$t" "$R"
        nap 0.3
    done
}

# 3. pipeline: finished phases keep their time, the current one spins -------------------------
v3() {
    title "3. pipeline" "each phase turns into a tick with its own time; the line ends with the total"
    local i p n line names=(generate search copy) k
    for i in 0 1 2; do
        local parts=("${GEN[i]}" "${SEARCH[i]}" "${COPY[i]}") line=""
        for p in 0 1 2; do
            for ((n = 1; n <= $(frames "${parts[p]}"); n++)); do
                printf '\r%s%s %s  %s%s%s %s' "$CLR" "$(stamp)" "${FILES[i]}" "$line" "$CYN" "${DOTS[n % 10]} ${names[p]}$R" ""
                frame
            done
            line="$line${GRN}✓${R} ${names[p]} ${DIM}${parts[p]}ms${R}  "
        done
        printf '\r%s%s %s  %s%s= %s%sms%s\n' "$CLR" "$(stamp)" "${FILES[i]}" "$line" "$B" "" "$(total "$i")" "$R"
        nap 0.3
    done
}

# 4. live block: a few lines redrawn in place, collapsed to one when done ---------------------
v4() {
    title "4. live block" "a checklist redrawn in place while it builds, then folded into a single line"
    local i p n names=(generate search "reload tab") parts k
    for i in 0 1 2; do
        parts=("${GEN[i]}" "${SEARCH[i]}" "${COPY[i]}")
        printf '%s %s%s%s changed\n' "$(stamp)" "$B" "${FILES[i]}" "$R"
        printf '\n\n\n' # reserve three lines
        for p in 0 1 2; do
            for ((n = 1; n <= $(frames "${parts[p]}"); n++)); do
                printf '%s%s%s' "$UP" "$UP" "$UP"
                for ((k = 0; k < 3; k++)); do
                    if ((k < p)); then printf '\r%s  %s✓%s %-10s %s%sms%s\n' "$CLR" "$GRN" "$R" "${names[k]}" "$DIM" "${parts[k]}" "$R"
                    elif ((k == p)); then printf '\r%s  %s%s%s %-10s\n' "$CLR" "$CYN" "${DOTS[n % 10]}" "$R" "${names[k]}"
                    else printf '\r%s  %s· %-10s%s\n' "$CLR" "$DIM" "${names[k]}" "$R"; fi
                done
                frame
            done
        done
        printf '%s%s%s%s' "$UP" "$UP" "$UP" "$UP" # fold the block into the header line
        printf '\r%s%s %s✓%s %s %s%sms%s %s(generate %s, search %s, reload %s)%s\n' "$CLR" "$(stamp)" "$GRN" "$R" "${FILES[i]}" "$B" "$(total "$i")" "$R" "$DIM" "${parts[0]}" "${parts[1]}" "${parts[2]}" "$R"
        printf '\e[J' # clear whatever is left below
        nap 0.3
    done
}

# 5. result with a comparison to the last build and a sparkline of recent ones ---------------
v5() {
    title "5. delta + sparkline" "the result says if this build was faster or slower than the last, with a trend"
    local bars=(▁ ▂ ▃ ▄ ▅ ▆ ▇ █) i n t prev=0 hist=() d tag idx spark
    local seq=(150 120 190 142 131 205 118)
    for i in 0 1 2 3 4 5 6; do
        t=${seq[i]}
        for ((n = 1; n <= $(frames "$t"); n++)); do
            printf '\r%s%s %s%s%s building %s' "$CLR" "$(stamp)" "$CYN" "${DOTS[n % 10]}" "$R" "${FILES[i % 3]}"
            frame
        done
        idx=$((t / 28))
        ((idx > 7)) && idx=7
        hist=("${hist[@]}" "${bars[idx]}") # an array: bash 3.2 would cut a string in the middle of a bar
        spark=""
        for ((d = ${#hist[@]} > 10 ? ${#hist[@]} - 10 : 0; d < ${#hist[@]}; d++)); do spark="$spark${hist[d]}"; done
        tag=""
        if ((prev)); then
            d=$((t - prev))
            if ((d < 0)); then tag="${GRN}${d}ms${R}"; else tag="${YEL}+${d}ms${R}"; fi
        fi
        printf '\r%s%s %s✓%s %-18s %s%4sms%s  %s %s%s%s\n' "$CLR" "$(stamp)" "$GRN" "$R" "${FILES[i % 3]}" "$B" "$t" "$R" "$tag" "$DIM" "$spark" "$R"
        prev=$t
        nap 0.25
    done
}

# 6. sticky footer: results scroll up, one status line stays at the bottom --------------------
v6() {
    title "6. sticky footer" "finished builds scroll as a log; the last line is always the live status"
    local i n t count=0 last=0
    for i in 0 1 2 3; do
        t=$(total $((i % 3)))
        for ((n = 1; n <= $(frames "$t"); n++)); do
            printf '\r%s%s%s %sbuilding %s%s' "$CLR" "$CYN" "${DOTS[n % 10]}" "$R" "${FILES[i % 3]}" "$R"
            frame
        done
        count=$((count + 1))
        last=$t
        printf '\r%s%s %s✓%s %s %s%sms%s\n' "$CLR" "$(stamp)" "$GRN" "$R" "${FILES[i % 3]}" "$DIM" "$t" "$R"
        printf '%s%s● watching%s · %s builds · last %sms · 1 tab connected%s' "$CLR" "$DIM" "$R$DIM" "$count" "$last" "$R"
        nap 0.9
    done
    printf '\r%s\n' "$CLR"
}

case "${1:-all}" in
    all) for s in v1 v2 v3 v4 v5 v6; do $s; done ;;
    [1-6]) "v$1" ;;
    *) echo "usage: $0 [1-6]" >&2; exit 1 ;;
esac
printf '\n'
