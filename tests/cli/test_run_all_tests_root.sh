#!/bin/bash
# ==============================================================================
# Regression test: docs/run-all-tests.sh must resolve the repository root
# ==============================================================================
# The runner lives in docs/ but cd's into "$PROJECT_ROOT/rust" and
# "$PROJECT_ROOT/typescript". If PROJECT_ROOT points at docs/, every suite
# fails with "No such file or directory" before it starts.
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
RUNNER="${REPO_ROOT}/docs/run-all-tests.sh"

# Evaluate only the two lines that compute SCRIPT_DIR and PROJECT_ROOT, with
# BASH_SOURCE[0] replaced by the runner's real path.
assignments="$(grep -E '^(SCRIPT_DIR|PROJECT_ROOT)=' "$RUNNER" | sed "s#\${BASH_SOURCE\[0\]}#${RUNNER}#")"
resolved_root="$(eval "${assignments}; printf '%s' \"\$PROJECT_ROOT\"")"

for dir in rust typescript tests; do
    if [ ! -d "${resolved_root}/${dir}" ]; then
        echo "FAIL: PROJECT_ROOT resolves to '${resolved_root}', which has no ${dir}/ directory"
        exit 1
    fi
done

echo "PASS: PROJECT_ROOT resolves to the repository root (${resolved_root})"
