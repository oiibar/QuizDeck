// k6 load test: the read-heavy paths a visitor and a logged-in user hit most.
//
//   docker run --rm -i --network quizdeck_default -e BASE_URL=http://api:4000 \
//     grafana/k6:1.3.0 run - < tests/load/browse.js
//
// Rate limiting is per client IP; a single load generator must run against an
// API started with a raised THROTTLE_LIMIT (see docs/performance.md).
import http from 'k6/http'
import { check, group, sleep } from 'k6'

const BASE = `${__ENV.BASE_URL || 'http://localhost:4000'}/api/v1`

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '15s', target: 25 },
        { duration: '45s', target: 50 },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:public_list}': ['p(95)<300'],
    'http_req_duration{name:deck_detail}': ['p(95)<300'],
    'http_req_duration{name:own_list}': ['p(95)<300'],
  },
}

export function setup() {
  const res = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ email: 'demo@quizdeck.dev', password: 'Demo-password-1' }),
    { headers: { 'Content-Type': 'application/json' } },
  )
  check(res, { 'login ok': (r) => r.status === 200 })
  const access = res.cookies.qd_access?.[0]?.value
  const decks = http.get(`${BASE}/decks/public?limit=20`).json('items')
  return { access, ids: decks.map((d) => d.id) }
}

export default function (data) {
  group('anonymous', () => {
    const list = http.get(`${BASE}/decks/public?limit=12&sort=updatedAt`, { tags: { name: 'public_list' } })
    check(list, { 'public 200': (r) => r.status === 200 })
    const id = data.ids[Math.floor(Math.random() * data.ids.length)]
    const deck = http.get(`${BASE}/decks/${id}`, { tags: { name: 'deck_detail' } })
    check(deck, { 'deck 200': (r) => r.status === 200 })
  })

  group('authenticated', () => {
    const own = http.get(`${BASE}/decks?limit=12`, {
      headers: { Authorization: `Bearer ${data.access}` },
      tags: { name: 'own_list' },
    })
    check(own, { 'own 200': (r) => r.status === 200 })
  })

  sleep(0.5)
}
