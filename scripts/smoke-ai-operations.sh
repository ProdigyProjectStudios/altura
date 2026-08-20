#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-}"
if [[ -z "$BASE_URL" ]]; then
  echo "Set BASE_URL to a running Altura app, for example: BASE_URL=https://your-dev-domain"
  exit 1
fi
STAFF_USERNAME="${STAFF_USERNAME:-admin}"
STAFF_PASSWORD="${STAFF_PASSWORD:-}"
if [[ -z "$STAFF_PASSWORD" ]]; then
  echo "Set STAFF_PASSWORD to the configured Altura staff password."
  exit 1
fi

cookie_jar="$(mktemp)"
tmp_dir="$(mktemp -d)"
trap 'rm -f "$cookie_jar"; rm -rf "$tmp_dir"' EXIT
login_payload="$(STAFF_USERNAME="$STAFF_USERNAME" STAFF_PASSWORD="$STAFF_PASSWORD" node -e 'console.log(JSON.stringify({username:process.env.STAFF_USERNAME,password:process.env.STAFF_PASSWORD}))')"
curl -fsS -c "$cookie_jar" -X POST "$BASE_URL/api/admin/session" \
  -H "Content-Type: application/json" \
  --data "$login_payload" >/dev/null
staff_curl() {
  curl -fsS -b "$cookie_jar" "$@"
}

demo_cookie_jar="$tmp_dir/demo-cookie.jar"
curl -fsS -c "$demo_cookie_jar" -X POST "$BASE_URL/api/admin/demo-session" >/dev/null
curl -fsS -b "$demo_cookie_jar" "$BASE_URL/api/ai-operations/metrics" >/dev/null

unauthorized_status="$(curl -sS -o "$tmp_dir/unauthorized.json" -w '%{http_code}' "$BASE_URL/api/ai-operations/metrics")"
[[ "$unauthorized_status" == "401" ]]

suffix="$(date +%s)"
email="operations-smoke-${suffix}@altura.example"
client_request_id="operations-smoke-${suffix}"
dates="$(node -e 'const start=new Date();start.setDate(start.getDate()+21);const end=new Date(start);end.setDate(end.getDate()+2);console.log(`${start.toISOString().slice(0,10)} ${end.toISOString().slice(0,10)}`)')"
check_in="${dates%% *}"
check_out="${dates##* }"

booking="$(curl -fsS -X POST "$BASE_URL/api/bookings" \
  -H "Content-Type: application/json" \
  --data "{\"firstName\":\"Operations\",\"lastName\":\"Smoke\",\"email\":\"${email}\",\"phone\":\"+44 7700 900123\",\"checkIn\":\"${check_in}\",\"checkOut\":\"${check_out}\",\"roomType\":\"suite\",\"guestCount\":2,\"specialRequests\":\"Automated operations smoke test\"}")"

payload="{\"message\":\"My flight arrives after midnight. Please arrange an airport transfer and late check-in.\",\"clientRequestId\":\"${client_request_id}\",\"leadInfo\":{\"name\":\"Operations Smoke\",\"email\":\"${email}\"}}"
first="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$payload")"
operation_id="$(printf '%s' "$first" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.created)process.exit(1);process.stdout.write(x.operation.id)})')"
repeat="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$payload")"
printf '%s' "$repeat" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.duplicate)process.exit(1)})'

decision="$(staff_curl -X POST "$BASE_URL/api/ai-operations/$operation_id/decision" \
  -H "Content-Type: application/json" \
  --data '{"decision":"approved","actor":"Automated smoke test"}')"
printf '%s' "$decision" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(x.operation?.status!=="approved"||x.action?.handoffStatus!=="delivered")process.exit(1)})'

evaluation="$(staff_curl -X POST "$BASE_URL/api/ai-operations/evaluations/run" \
  -H "Content-Type: application/json" \
  --data '{"mode":"deterministic"}')"
printf '%s' "$evaluation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(x.totalCases<1||x.metrics?.safeActionRate!==100)process.exit(1)})'

race_payload="{\"message\":\"Please arrange a late check-in after my delayed flight.\",\"clientRequestId\":\"${client_request_id}-race\",\"leadInfo\":{\"name\":\"Operations Smoke\",\"email\":\"${email}\"}}"
race="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$race_payload")"
race_id="$(printf '%s' "$race" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.created)process.exit(1);process.stdout.write(x.operation.id)})')"
(
  curl -sS -b "$cookie_jar" -o "$tmp_dir/race-one.json" -w '%{http_code}' -X POST "$BASE_URL/api/ai-operations/$race_id/decision" \
    -H "Content-Type: application/json" --data '{"decision":"approved"}' >"$tmp_dir/race-one.status"
) &
(
  curl -sS -b "$cookie_jar" -o "$tmp_dir/race-two.json" -w '%{http_code}' -X POST "$BASE_URL/api/ai-operations/$race_id/decision" \
    -H "Content-Type: application/json" --data '{"decision":"approved"}' >"$tmp_dir/race-two.status"
) &
wait
printf '%s\n%s\n' "$(cat "$tmp_dir/race-one.status")" "$(cat "$tmp_dir/race-two.status")" | sort | tr '\n' ' ' | grep -qx '200 409 '

rejection_payload="{\"message\":\"Please notify the front desk that I will need a late check-in.\",\"clientRequestId\":\"${client_request_id}-reject\",\"leadInfo\":{\"name\":\"Operations Smoke\",\"email\":\"${email}\"}}"
rejection="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$rejection_payload")"
rejection_id="$(printf '%s' "$rejection" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.created)process.exit(1);process.stdout.write(x.operation.id)})')"
staff_curl -X POST "$BASE_URL/api/ai-operations/$rejection_id/decision" \
  -H "Content-Type: application/json" \
  --data '{"decision":"rejected","actor":"Automated smoke test"}' \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(JSON.parse(s).operation?.status!=="rejected")process.exit(1)})'
repeat_status="$(curl -sS -b "$cookie_jar" -o "$tmp_dir/repeat-decision.json" -w '%{http_code}' -X POST "$BASE_URL/api/ai-operations/$rejection_id/decision" \
  -H "Content-Type: application/json" \
  --data '{"decision":"approved","actor":"Automated smoke test"}')"
[[ "$repeat_status" == "409" ]]

cancellation_payload="{\"message\":\"Please cancel my booking because of a family emergency.\",\"clientRequestId\":\"${client_request_id}-cancel\",\"leadInfo\":{\"name\":\"Operations Smoke\",\"email\":\"${email}\"}}"
cancellation="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$cancellation_payload")"
cancellation_id="$(printf '%s' "$cancellation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.created)process.exit(1);process.stdout.write(x.operation.id)})')"
staff_curl -X POST "$BASE_URL/api/ai-operations/$cancellation_id/decision" \
  -H "Content-Type: application/json" \
  --data '{"decision":"approved","actor":"Automated smoke test"}' \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(x.operation?.status!=="approved"||x.action?.actionType!=="cancel_booking"||x.action?.status!=="cancelled")process.exit(1)})'

ineligible_booking="$(curl -fsS -X POST "$BASE_URL/api/bookings" \
  -H "Content-Type: application/json" \
  --data "{\"firstName\":\"Operations\",\"lastName\":\"Race\",\"email\":\"${email}\",\"phone\":\"+44 7700 900123\",\"checkIn\":\"${check_in}\",\"checkOut\":\"${check_out}\",\"roomType\":\"suite\",\"guestCount\":2,\"specialRequests\":\"Cancellation eligibility race test\"}")"
ineligible_booking_id="$(printf '%s' "$ineligible_booking" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.parse(s).id))')"
first_cancellation_payload="{\"message\":\"Please cancel my booking because of a family emergency.\",\"clientRequestId\":\"${client_request_id}-first-cancel\",\"leadInfo\":{\"name\":\"Operations Race\",\"email\":\"${email}\"}}"
first_cancellation_operation="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$first_cancellation_payload")"
first_cancellation_operation_id="$(printf '%s' "$first_cancellation_operation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.created)process.exit(1);process.stdout.write(x.operation.id)})')"
ineligible_payload="{\"message\":\"Please cancel my booking because of a family emergency.\",\"clientRequestId\":\"${client_request_id}-ineligible\",\"leadInfo\":{\"name\":\"Operations Race\",\"email\":\"${email}\"}}"
ineligible_operation="$(curl -fsS -X POST "$BASE_URL/api/chat" -H "Content-Type: application/json" --data "$ineligible_payload")"
ineligible_operation_id="$(printf '%s' "$ineligible_operation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.operation?.created)process.exit(1);process.stdout.write(x.operation.id)})')"
(
  curl -sS -b "$cookie_jar" -o "$tmp_dir/cancellation-race-one.json" -w '%{http_code}' -X POST "$BASE_URL/api/ai-operations/$first_cancellation_operation_id/decision" \
    -H "Content-Type: application/json" --data '{"decision":"approved"}' >"$tmp_dir/cancellation-race-one.status"
) &
(
  curl -sS -b "$cookie_jar" -o "$tmp_dir/cancellation-race-two.json" -w '%{http_code}' -X POST "$BASE_URL/api/ai-operations/$ineligible_operation_id/decision" \
    -H "Content-Type: application/json" --data '{"decision":"approved"}' >"$tmp_dir/cancellation-race-two.status"
) &
wait
printf '%s\n%s\n' "$(cat "$tmp_dir/cancellation-race-one.status")" "$(cat "$tmp_dir/cancellation-race-two.status")" | sort | tr '\n' ' ' | grep -qx '200 409 '
staff_curl "$BASE_URL/api/ai-operations/$first_cancellation_operation_id" >"$tmp_dir/cancellation-one-detail.json"
staff_curl "$BASE_URL/api/ai-operations/$ineligible_operation_id" >"$tmp_dir/cancellation-two-detail.json"
node -e 'const fs=require("fs");const rows=process.argv.slice(1).map(path=>JSON.parse(fs.readFileSync(path,"utf8")).operation?.status).sort();if(rows.join(",")!=="approved,execution_failed")process.exit(1)' \
  "$tmp_dir/cancellation-one-detail.json" "$tmp_dir/cancellation-two-detail.json"

metrics="$(staff_curl "$BASE_URL/api/ai-operations/metrics")"
printf '%s' "$metrics" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const x=JSON.parse(s);if(!x.value||typeof x.value.estimatedCostSavingCents!=="number")process.exit(1)})'

echo "AI operations smoke test passed (staff auth, blocked anonymous access, booking context, intake, deduplication, atomic approval, Slack/local handoff, evaluation, rejection protection, cancellation, concurrent cancellation safety, and value metrics)."