# The visitor's own address

A web page can't see its own public address. This Worker answers with the address Cloudflare
sees, the provider and the approximate place. It keeps nothing: no logs, no storage, no
requests to anyone else, and `observability` is off.

`GET https://killertools.net/api/my-ip`

```json
{ "address": "203.0.113.7", "asn": 64500, "provider": "Example Net", "city": "Chicago", "region": "Illinois", "country": "US" }
```

Everything except `address` can be `null`. The city is Cloudflare's guess and can be wrong or
missing. The Worker takes no parameters. The IP lookup sends an address someone types in
straight to the registry that gave it out, never here.

## Local verification

Run `node --test test.mjs` in this directory. `npx wrangler dev` runs the Worker on this
computer, and its route is only used once it is deployed.

## Deployment

From this directory, run `npx wrangler deploy` only when publication is authorized. It needs
the account with the killertools.net zone. Then open https://killertools.net/api/my-ip.
