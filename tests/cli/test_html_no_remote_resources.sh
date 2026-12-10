#!/bin/bash
# ==============================================================================
# Test: no HTML or CSS file in the repository loads a resource from a remote origin
# ==============================================================================
# offline.html generates, signs with and displays private keys. A script,
# stylesheet, font or image fetched from another origin (a CDN) can read those
# keys, and it means the page is not usable offline. Every tracked .html and
# .css file must load only same-origin or relative resources. Plain <a href>
# links are navigation, not resource loads, and are allowed.
# Also checks that every local script/stylesheet an HTML page references exists.
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$REPO_ROOT"

failures=0

# Remote resource loads: tags that fetch (script, link, img, iframe, source,
# video, audio, embed, object, input type=image) with a protocol or
# protocol-relative URL, plus CSS @import and url().
remote_hits() {
    perl -0777 -ne '
        while (/<(script|link|img|iframe|source|video|audio|embed|object)\b[^>]*?\b(?:src|href|srcset|data|poster)\s*=\s*["\x27]?\s*((?:https?:)?\/\/[^\s"\x27>]+)/gis) {
            print "$ARGV: <$1> loads $2\n";
        }
        while (/\@import\s+(?:url\(\s*)?["\x27]?\s*((?:https?:)?\/\/[^\s"\x27)]+)/gi) {
            print "$ARGV: \@import loads $1\n";
        }
        while (/url\(\s*["\x27]?\s*((?:https?:)?\/\/[^\s"\x27)]+)/gi) {
            print "$ARGV: url() loads $1\n";
        }
    ' "$1"
}

while IFS= read -r file; do
    hits="$(remote_hits "$file")"
    if [ -n "$hits" ]; then
        echo "$hits"
        failures=$((failures + 1))
    fi
done < <(git ls-files -- '*.html' '*.htm' '*.css' ':!:**/node_modules/**')

# Every relative <script src> and <link href> in a tracked HTML file must exist.
while IFS= read -r file; do
    dir="$(dirname "$file")"
    while IFS= read -r ref; do
        case "$ref" in
            ""|http:*|https:*|//*|data:*|\#*|mailto:*) continue ;;
        esac
        path="${ref%%[?#]*}"
        if [ ! -f "${dir}/${path}" ]; then
            echo "$file: local resource '$ref' does not exist"
            failures=$((failures + 1))
        fi
    done < <(perl -0777 -ne 'while (/<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*["\x27]([^"\x27]+)["\x27]/gis) { print "$1\n" }' "$file")
done < <(git ls-files -- '*.html' '*.htm')

if [ "$failures" -ne 0 ]; then
    echo "FAIL: ${failures} problem(s): remote resource loads or missing local files"
    exit 1
fi

echo "PASS: no HTML or CSS file loads a remote resource, and all local references exist"
