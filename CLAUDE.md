Work is split into tickets in `tickets/` (at the git root). Before you pick, start or finish a ticket, read
`tickets/README.md`: it has the board, the claim rule and the ticket lifecycle. Prefix commit messages with the
ticket ID (`T03: …`).

- The git root is the public GitHub Pages site (`index.html`, `pdfs/`, `reports/`). The app lives in `project/`; its
  plan is `project/PLAN.md`.
- Never commit `.env` files or keys: this repo is public.
- Commit freely; push only when the user says so (a push updates the live site).
