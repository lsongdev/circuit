#!/bin/sh
set -eu
cd "$(dirname "$0")"
echo "Checking against the retained translation catalog"
for catalog in ../../public/locale/locale_*.txt
do
  lang=${catalog##*/locale_}
  lang=${lang%.txt}
  [ "$lang" = en ] && continue
  python3 findmissing.py "$catalog" > "missing_$lang.txt"
done
