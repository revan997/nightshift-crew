#!/bin/bash
# Watchdog: keep the 6h overnight run alive, commit/push evidence hourly.
cd "$HOME/workspace/hackathons/nightshift" || exit 1
LOG=run-log/watchdog.log
echo "$(date -u +%FT%TZ) watchdog start pid=$$" >> "$LOG"
last_commit=$(date +%s)
while true; do
  pid=$(cat run-log/overnight.pid 2>/dev/null)
  if grep -q shift_complete run-log/shift.jsonl 2>/dev/null; then
    git add run-log runs demo/demo-final.mp4 2>/dev/null
    git -c user.name=revan997 -c user.email=revanivand97@gmail.com commit -qm "Night Shift 6h run complete: final log, passes, morning report, demo video" 2>>"$LOG"
    git push -q origin main 2>>"$LOG"
    echo "$(date -u +%FT%TZ) shift_complete committed+pushed, watchdog exit" >> "$LOG"
    break
  fi
  if [ -z "$pid" ] || ! kill -0 "$pid" 2>/dev/null; then
    echo "$(date -u +%FT%TZ) run dead (pid=$pid), restarting from state" >> "$LOG"
    setsid nohup env SHIFT_HOURS=6 INTERVAL_MIN=15 node src/overnight.mjs >> run-log/overnight.out 2>&1 < /dev/null &
    echo $! > run-log/overnight.pid
    echo "$(date -u +%FT%TZ) restarted pid=$(cat run-log/overnight.pid)" >> "$LOG"
  fi
  now=$(date +%s)
  if [ $((now-last_commit)) -ge 3600 ]; then
    git add run-log/shift.jsonl run-log/shift-state.json runs 2>/dev/null
    git -c user.name=revan997 -c user.email=revanivand97@gmail.com commit -qm "Night Shift run evidence snapshot $(date -u +%FT%TZ)" 2>>"$LOG"
    git push -q origin main 2>>"$LOG"
    echo "$(date -u +%FT%TZ) hourly snapshot committed+pushed" >> "$LOG"
    last_commit=$now
  fi
  sleep 300
done
