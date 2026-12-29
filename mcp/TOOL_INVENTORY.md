# KillerTools MCP tool inventory

The site registers 91 entries from `src/tools/index.ts`: 84 website tools and seven links to desktop apps. All of them except `speed-test`, which measures the browser's own connection, have an MCP interface. The [coverage map](coverage.json) gives the exact operation names, and `pnpm coverage` checks it against the site registry and server source.

## Public Worker

The deployed Worker exposes 76 operations across 65 website tools. These cover calculations, text and data conversion, network and reference lookup, catalog search, and formatting. Public operations include case conversion, Base64 text conversion, IP calculations, DNS and registration lookup, CVE lookup, email header parsing, QR generation, and PowerShell command building. Public tool inputs go to Cloudflare. External lookup tools can contact other services. Network results depend on provider availability and may change over time.

## Local server

The local stdio server includes all 76 Worker operations and 21 additional operations for the remaining 18 website tools and browser setup. It provides 97 operations in one connection. The local Worker runs on the user's computer. The MCP client and agent may still receive local tool inputs and outputs.

## Unregistered directories

These directories are not listed on the live site's tool menu and are outside the 84-tool target: `basic-auth-generator`, `ipv4-address-converter`, `mime-types`, `service-tag-lookup`, `text-to-unicode`.

## Desktop product links

These are links to separate apps. They do not belong in the KillerTools website server: `killendar`, `killer-notes`, `killer-pdf`, `killer-scan`, `killer-shell`.

## Network or external data

The public Worker includes `cve-lookup`, `domain-lookup`, `gif-search`, and `ip-lookup`. Their external services can be unavailable or rate limited. `mac-address-lookup` uses the site's bundled vendor data.

## Browser, device, file, or interactive surface

The local stdio server covers file conversion from `base64-file-converter` and signature inspection from `pdf-signature-checker`, and QR reading from `qr-code-reader`. Their inputs are local paths with size limits. `read_qr_code_local` reads PNG, JPEG and BMP images with the website's KillerTools decoder and link checks, and never visits a decoded link. Base64 decoding creates a new file rather than overwriting an existing one. A token-protected page on the user's own computer supplies the five browser interactions: `camera-recorder`, `device-information`, `html-wysiwyg-editor`, `keycode-info`, and `signature-creator`. Call `open_browser_companion_local`, open its URL, provide input in the page, then call the matching `get_browser_*_local` operation. The result includes an update timestamp. Camera permission and actual capture still need a manual browser and hardware check.

## Credentials, secrets, or cryptographic material

The local stdio server covers `bcrypt`, `bip39-generator`, `encryption`, `hash-text`, `hmac-generator`, `jwt-parser`, `otp-code-generator-and-validator`, `password-generator`, `password-strength-analyser`, and `rsa-key-pair-generator`. It processes inputs on the user's machine, but the MCP client and agent may receive them. These operations are not on the public endpoint. `parse_jwt_private` decodes a token but does not verify its signature.

## Coverage and release status

Across the deployed Worker and local stdio server, 97 MCP operations provide interfaces for 83 of the 84 website tools. [The coverage map](coverage.json) lists each website tool and its MCP operations. One operation opens the browser companion; the others process or retrieve tool results. Browser interactions require a live page and user action.
