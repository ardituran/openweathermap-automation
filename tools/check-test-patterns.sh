#!/usr/bin/env bash
# Fails when a pattern we decided against comes back.
#
# Three of these were removed once already because they make a run slow and
# unpredictable instead of wrong. The guardrail exists so the removal stays
# removed, and so a reviewer can point at a file instead of an opinion.
#
# Usage: bash tools/check-test-patterns.sh

set -uo pipefail

cd "$(dirname "$0")/.." || exit 1

# pattern | why it is banned
CHECKS=(
  'waitForTimeout\(|Sleeping for a fixed time trades a fast green run for a slow one, and hides the real wait. Wait for the thing you expect instead.'
  'networkidle|networkidle never settles on pages with polling or analytics, and Playwright itself tells you not to use it. Assert on a visible element or a response.'
  'xpath=\.\.|Walking up the DOM from a child couples the test to markup order. Give the element a role or a data attribute and select that.'
)

status=0
for entry in "${CHECKS[@]}"; do
  pattern="${entry%%|*}"
  reason="${entry#*|}"

  hits=$(grep -rnE "$pattern" tests pages helpers 2>/dev/null || true)
  if [ -n "$hits" ]; then
    echo "BANNED PATTERN: $pattern"
    echo "  why: $reason"
    echo "$hits" | sed 's/^/  /'
    echo
    status=1
  fi
done

# expect(true).toBeTruthy() asserts nothing. It usually appears when someone
# wants to swallow a failure, which is the opposite of what a suite is for.
hits=$(grep -rn "expect(true)\.toBeTruthy" tests pages helpers 2>/dev/null || true)
if [ -n "$hits" ]; then
  echo "BANNED PATTERN: expect(true).toBeTruthy()"
  echo "  why: It cannot fail, so it covers nothing. Assert the value you actually care about."
  echo "$hits" | sed 's/^/  /'
  echo
  status=1
fi

if [ "$status" -eq 0 ]; then
  echo "HASIL: bersih, tidak ada pola terlarang di tests/, pages/, helpers/."
else
  echo "HASIL: ada pola terlarang. Perbaiki berkas di atas, jangan tambahkan ke daftar pengecualian."
fi

exit "$status"
