from pathlib import Path
import re
import sys

missing = {}

with open(Path(__file__).with_name("all_strings.txt"), encoding="utf-8") as stream:
  for line in stream.read().splitlines():
    missing[line[1:-1]] = True

with open(sys.argv[1], encoding="utf-8") as stream:
  text = stream.read().splitlines()

for line in text:
  a = line.find('"="')
  if a >= 0:
    missing[line[1:a]] = False

for key in sorted(missing.keys()):
  if missing[key]:
    print('"'+key+'"')

