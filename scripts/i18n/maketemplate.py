from pathlib import Path

with open(Path(__file__).with_name("all_strings.txt"), encoding="utf-8") as stream:
  data = stream.read()

input = data.splitlines()

for line in input:
  print(line + "=" + line)

