#!/usr/bin/env bash
# The daily update. GitHub runs this every morning. Each part is checked and saved on its own,
# so a problem with one source doesn't hold up the other.
cd "$(dirname "$0")/.." || exit 1
report="${GITHUB_STEP_SUMMARY:-/dev/null}"
failed=0

update() {
  local name="$1" result check; shift
  if result=$("$@" 2>&1) && check=$(python3 scripts/check.py 2>&1); then
    git add index.html data scripts
    git diff --cached --quiet || git commit -qm "Update $name"
  else
    git checkout -q -- index.html data scripts
    failed=1
    echo "::warning::$name was not updated. Open this run's summary to see why."
  fi
  printf '%s\n%s\n\n' "$result" "$check"
  printf '### %s\n\n%s\n\n%s\n\n' "$name" "$result" "$check" >> "$report"
}

update "salaries and transactions" node scripts/update-jjnba.mjs ${JJNBA_FILES:+--from "$JJNBA_FILES"}
update "standings and stats" python3 scripts/update.py
echo "failed=$failed" >> "${GITHUB_OUTPUT:-/dev/null}"
