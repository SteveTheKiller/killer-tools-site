<p align="center">
  <a href="https://killertools.net">
    <picture>
      <source media="(prefers-color-scheme: light)" srcset="./public/brand/killertools-wordmark-light.png">
      <img src="./public/brand/killertools-wordmark-dark.png" alt="KillerTools" width="640">
    </picture>
  </a>
</p>

Field techs don't have time for bloat. Every tool here exists because I needed it on the job and couldn't find something that just worked without an account, an install, or telemetry.

I built this as a field tech for a large MSP, handling networking, sysadmin work, and endpoint support. KillerTools started as a fork of the excellent [IT-Tools](https://github.com/CorentinTh/it-tools) project by [Corentin Thomasset](https://github.com/CorentinTh) and grew into something built for the kind of work I actually do. I use it to look up Group Policy settings mid-ticket, work out a client's subnet, and pull port references without leaving the browser.

[KillerTools.net](https://killertools.net) has 82 tools in 28 languages, and none of them need an account. What you type stays in your browser, except in the few tools that have to ask an outside service, such as CVE, domain and GIF searches. The site counts page views with [Umami](https://umami.is), which uses no cookies and collects nothing that identifies you. The [privacy policy](https://killertools.net/privacy) has the details.

Built and maintained by [Steve the Killer](https://theKiller.net).

---

## IT Tools

| Tool | Description |
|------|-------------|
| **Exchange NDR Lookup** | Look up Exchange and M365 bounce codes with plain-language cause and fix guidance |
| **Group Policy Reference** | Search common Windows GPO settings by name, path, registry key, or description |
| **M365 License SKU Decoder** | Convert Microsoft 365 license SKU strings and GUIDs to readable product names |
| **PowerShell Builder** | Pick a cmdlet, fill in the parameters, and copy the finished command |
| **Windows Error Code Lookup** | Hex or decimal lookup covering system errors, BSODs, WMI, RPC, and MSI errors |
| **Windows Event Lookup** | Event IDs with descriptions, severity levels, and common causes |
| **CVE Lookup** | Live search against the NIST NVD by ID or keyword |
| **Domain Lookup** | Registration details and email DNS checks (MX, SPF, DKIM, DMARC) for any domain in a single view |
| **Email Header Parser** | Paste raw headers to trace the delivery hop chain and view SPF, DKIM, and DMARC results |
| **Email Record Generator** | Build SPF and DMARC records from your mail providers and policies |
| **IPv4 and IPv6 tools** | Subnet calculator, range expander, and IPv6 ULA generator |
| **MAC Address Lookup** | Find the vendor of a device by its MAC address |
| **Port & Protocol Reference** | Common ports and protocols with security notes and dangerous port flags |
| **[Killer Scripts](https://github.com/SteveTheKiller/killer-scripts)** | PowerShell scripts for Windows administration and MSP field work |
| **Killer Modules** | PowerShell modules you can install from the PowerShell Gallery |

## Everything Else

| Category | Tools |
|----------|-------|
| **Conversion** | Base64 text and files, number bases, text case, colors, dates and times, JSON, YAML, TOML, XML, Markdown to HTML, math, percentages, Roman numerals, temperatures, text to binary, NATO alphabet |
| **Web** | Device information, HTML entities, HTML editor, HTTP status codes, JSON diff, JWT parser, keycode info, meta tags, OTP codes, phone numbers, URL parser, user agent parser |
| **Text** | ASCII word art, emoji picker, lorem ipsum, text diff, text statistics |
| **Crypto** | Passwords and passphrases, password strength, bcrypt, BIP39, text encryption, hashes, HMAC, PDF signature checker, RSA keys, ULIDs, UUIDs |
| **Development** | Chmod calculator, crontab generator, JSON viewer, minifier and CSV export, regex tester, SQL, XML and YAML formatting |
| **Photography** | Depth of field, exposure equivalence, film development, ND filters, reciprocity failure |
| **Images and video** | GIF search, camera recorder, QR code generator and reader, signature creator, SVG placeholders |

---

## Killer Apps

| App | Runs on | Description |
|-----|---------|-------------|
| [KillerPDF](https://killerpdf.net) | Windows | PDF editor with its own engine. View, annotate, OCR, edit text, redact, sign, fill forms, compare, merge, split, and export to Word, Excel and PowerPoint. |
| [KillerShell](https://killershell.net) | Windows | File manager with tiled panes, a terminal, a text editor, file search, and system administration tools. |
| [KillerNotes](https://killernotes.net) | Windows | Encrypted rich-text notes with full-text search, tags, groups, links between notes, images, and tables. |
| [The Killendar](https://killendar.net) | Windows, Linux, Android | Private calendar with month, week, day, agenda and year views, recurring appointments, ICS import and export, and optional password encryption. |
| [KillerScan](https://killerscan.net) | Windows, Linux | Network scanner with ARP and ping discovery, port probing, vendor lookup, and automatic device classification. |
| [KillerBench](https://killerbench.net) | Windows | Diagnostic and repair workbench with automated checks and guarded repairs. |
| [KillerShot](https://killershot.net) | Windows, Linux | Screenshots and MP4 or GIF recording, with an encrypted album, text search inside captures, and an editor with redaction. |
| [ReMynd](https://remyndai.com) | - | Desktop app that gives your computer local photographic memory for you and your AI agents, stored on your computer by default. |

[KillerMCP](https://killertools.net/mcp) connects AI agents to the KillerTools utilities and the Killer apps you have installed, on Windows and Linux.

---

## Contributing

Open a feature request or bug report in the [issues section](https://github.com/SteveTheKiller/killer-tools-site/issues/new/choose). I read them.

If this saves you time on the job, [buying me a coffee](https://www.buymeacoffee.com/StevetheKiller) is appreciated but never expected.

---

## License

This project is under the [GNU GPLv3](LICENSE).
