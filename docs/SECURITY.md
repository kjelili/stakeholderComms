# Security Notes

## API key safety

- Never commit `.env` files with secrets.
- Use `ANTHROPIC_API_KEY` only on server side in production.
- Prefer proxy mode over direct browser key mode.

## CORS

- Restrict `ALLOWED_ORIGIN` in proxy to trusted frontend domain.
- Avoid wildcard CORS in production.

## Input handling

- Proxy validates request body as JSON.
- Payload size guard prevents oversized request abuse.

## Operational controls

- Use HTTPS for all environments.
- Rotate API keys regularly.
- Keep dependencies updated.
- Add server logging and monitoring in hosted environments.

## Remaining risks for enterprise use

- No user authentication yet.
- No RBAC/permissions.
- No audit log of edits/exports.

These should be added before regulated or multi-tenant deployments.
