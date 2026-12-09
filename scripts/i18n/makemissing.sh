#!/bin/sh
cd "$(dirname "$0")"
echo "Checking against the retained translation catalog"
for i in csx da de es fi fr it ja kr nb pl pt ru zh zh-tw
do
  python3 findmissing.py ../../public/locale/locale_$i.txt > missing_$i.txt
done
