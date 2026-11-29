#!/usr/bin/env python3
"""Filter the classifier output for the daily "what needs a reply" report.

Usage:
  python3 summ.py need.txt > s.txt
  python3 report.py need.txt s.txt

Drops recruitment conversations and trivial (T|) replies such as OK / Received,
keeps N / A / W / BOOKED / OTHER lines plus the customer lines under them.
"""
import re
import sys

need_path, summ_path = sys.argv[1], sys.argv[2]

txt = open(need_path, encoding="utf-8", errors="replace").read()
blocks = re.split(r"\n(?=## )", txt)


def key(s):
    return (s.split(" +")[0].split(" [")[0].split(" undefined")[0]
             .split(" null")[0].split(" |")[0].strip())


recruit = set()
for b in blocks:
    if b.startswith("## ") and re.search(r"招聘|Recruitment|recruitment|resume|Resume", b):
        recruit.add(key(b.split("\n")[0][3:]))

out = []
skip = False
for line in open(summ_path, encoding="utf-8", errors="replace"):
    line = line.rstrip("\n")
    m = re.match(r"^(N|A|W|BOOKED|T)\| (.*)", line)
    if m:
        skip = (key(m.group(2)) in recruit) or m.group(1) == "T"
        if not skip:
            out.append(line)
        continue
    if line.startswith("FAILED"):
        continue
    if line.startswith("OTHER|"):
        out.append(line)
        continue
    if not skip and "顾客：" in line:
        out.append(line)

print("\n".join(out))
print("RECRUIT", len(recruit))
