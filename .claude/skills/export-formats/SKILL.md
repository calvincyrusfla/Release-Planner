---
name: export-formats
description: "Implement and verify the app's export actions — copy to clipboard, print, .txt/.md download and RFC 5545 .ics calendar export. Use when building or testing any export button."
---

# Export formats

Read first: `knowledge/frontend-developer/browser-apis.md` and `knowledge/frontend-developer/ics-format.md`.

## Clipboard
Use `navigator.clipboard.writeText(text)`. If that fails (insecure context or permission denied), fall back to a hidden `<textarea>` plus `document.execCommand('copy')`. Announce "Copied" in a live region.

## Download
`new Blob([text], {type})` → `URL.createObjectURL` → temporary `<a download="file">` → `click()` → `revokeObjectURL`. File names are `<artist>-<title>-<kind>.<ext>`, slugified.

## Print
`window.print()` plus `print.css`; print only the active tab's content.

## .ics (RFC 5545)
- `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID:-//Release-Plan Generator//EN`, `CALSCALE:GREGORIAN`, `METHOD:PUBLISH`.
- One `VEVENT` per item: `UID:<id>-<yyyymmdd>@release-plan-generator`, `DTSTAMP:<UTC yyyymmddThhmmssZ>`, `DTSTART;VALUE=DATE:yyyymmdd`, `DTEND;VALUE=DATE:<next day>` (exclusive), `SUMMARY`, `DESCRIPTION`, `CATEGORIES`.
- Escape `\` `;` `,` and newlines (`\n`) in TEXT values. Lines end with CRLF and are folded at 75 octets (continuation lines start with a space).
- Content type: `text/calendar;charset=utf-8`.
