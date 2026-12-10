#!/bin/sh
# Check a commit message file: at most 20 lines, each at most 100 chars.
# Lines starting with '#' are ignored. Usage: check-msg.sh <file>

max_lines=20
max_len=100
file=$1

if [ ! -r "$file" ]; then
  echo "check-msg: cannot read '$file'" >&2
  exit 2
fi

awk -v max_lines="$max_lines" -v max_len="$max_len" '
  { sub(/\r$/, "") }
  /^#/ { next }
  { n++; lines[n] = $0 }
  END {
    # Drop trailing blank lines, as git does.
    while (n > 0 && lines[n] ~ /^[ \t]*$/) n--
    bad = 0
    if (n > max_lines) {
      printf "commit message: %d lines, max is %d\n", n, max_lines > "/dev/stderr"
      bad = 1
    }
    for (i = 1; i <= n; i++) {
      len = length(lines[i])
      if (len > max_len) {
        printf "commit message: line %d has %d chars, max is %d\n", i, len, max_len > "/dev/stderr"
        bad = 1
      }
    }
    if (bad) print "commit message rejected: shorten it and retry." > "/dev/stderr"
    exit bad
  }
' "$file"
