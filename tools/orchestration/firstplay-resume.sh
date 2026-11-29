#!/bin/bash
# early-growth: firstplay resumed from the hand-over saves (seed save pairs), one at a time
cd /home/user/foundress
tag=$1; shift
for s in "$@"; do
  sv=test-output/app4/s${s}-handover.save
  [ $s = 3 ] && sv=test-output/app4-fix/s3-handover.save
  o=test-output/early-growth/b-s${s}${tag}
  mkdir -p $o
  while pgrep -f chrome-headless >/dev/null; do sleep 5; done
  echo "seed $s start $(date -u +%H:%M:%S)" >> test-output/early-growth/run-resume${tag}.log
  FIRSTPLAY_SEED=0000000$s FIRSTPLAY_RESUME=$sv FIRSTPLAY_DAYS_CHECKPOINT=$o/days.save node tools/harness/play.mjs --root . --query "test=1&quality=test" --script tests/e2e/firstplay.mjs --out $o --script-timeout 3000000 > $o/run.log 2>&1
  echo "seed $s exit $? end $(date -u +%H:%M:%S) $(grep -o 'no growth[^]]*' $o/run.log | head -1)" >> test-output/early-growth/run-resume${tag}.log
done
echo DONE >> test-output/early-growth/run-resume${tag}.log
