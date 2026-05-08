# FunPay Automator TODO

## Backend (Schema + API)
- [x] DB schema: accounts, lots_library, activity_log, raise_schedules, publish_jobs, chats tables
- [x] FunPay API integration service (golden key auth, account info, raise lots, lot management)
- [x] tRPC router: account (save key, get info, test connection)
- [x] tRPC router: lots (list, activate, deactivate, edit price)
- [x] tRPC router: library (list items, add, edit, delete)
- [x] tRPC router: publish (bulk publish with random prices, LLM description gen)
- [x] tRPC router: raiser (schedule management, start/stop)
- [x] tRPC router: activityLog (list, clear)
- [x] tRPC router: chats (list chats, get messages, send message)
- [x] Background job: auto-raiser scheduler (via manual trigger + schedule tracking)
- [x] LLM integration for unique description generation
- [x] Owner push notifications for key events

## Frontend
- [x] Dark cyberpunk design system (index.css, fonts, color palette)
- [x] DashboardLayout with sidebar navigation
- [x] Page: Dashboard (account stats, balance, online status, quick actions)
- [x] Page: Settings (golden key input, connection test, raise schedule config)
- [x] Page: Library (50+ digital goods, search/filter, select for bulk publish)
- [x] Page: Publish (bulk publish wizard: select items, set price range, qty, category, delay)
- [x] Page: Lots (active lots table, edit price, activate/deactivate)
- [x] Page: Activity Log (timestamped events, filter by type, clear)
- [x] Page: Chats (buyer conversations, send messages)
- [x] LLM description generator modal
- [x] Real-time status indicators (raise timer, publish progress)
- [x] Notifications for key events

## Digital Goods Library (50+ items)
- [x] ChatGPT prompts pack (10 items)
- [x] Midjourney prompts pack (10 items)
- [x] Claude prompts pack (5 items)
- [x] AI guides and tutorials (10 items)
- [x] Productivity AI packs (5 items)
- [x] Content creation packs (5 items)
- [x] Business AI packs (5 items)
- [x] Coding AI packs (5 items)

## Tests
- [x] Unit tests for FunPay service
- [x] Unit tests for activity log router
- [x] Unit tests for library router
