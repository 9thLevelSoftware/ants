#!/bin/bash
# early-growth: one uninterrupted firstplay run, title to beat 25, seed $1
cd /home/user/foundress
s=$1; o=test-output/early-growth/b-s${s}fullh
mkdir -p $o
while pgrep -f chrome-headless >/dev/null; do sleep 5; done
echo "full seed $s start $(date -u +%H:%M:%S)" >> test-output/early-growth/run-full.log
FIRSTPLAY_SEED=0000000$s FIRSTPLAY_DAYS_CHECKPOINT=$o/days.save node tools/harness/play.mjs --root . --query "test=1&quality=test" --script tests/e2e/firstplay.mjs --out $o --script-timeout 6000000 > $o/run.log 2>&1
echo "full seed $s exit $? end $(date -u +%H:%M:%S) $(grep -o 'no growth[^]]*' $o/run.log | head -1)" >> test-output/early-growth/run-full.log
echo DONE >> test-output/early-growth/run-full.log
