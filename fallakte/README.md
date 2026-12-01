# Fallakte Häuserhofer

> **Fiktiver Beispielbetrieb.** Die Häuserhofer Haustechnik GmbH gibt es nicht. Personen, Abläufe und Dokumente sind erfunden.

`fallakte.json` is the single source for the Häuserhofer case study (season 1, stations `s1`–`s14`).
ki-in-betrieb.de (`/fallstudie`, `/vorgehen`), the Häuserhofer demo site (KI-Weg) and the episode scripts read from it and never contradict it.

## Rules

- Change content only here, then bump `version` (semver) and tag the commit `fallakte-vX.Y.Z`.
- Station ids never change. New stations are appended.
- Company facts (people, departments, history) come from the company bible; this file only references them.
- Zahlenregel: no results in percent, euro or time units. `check.mjs` enforces this.

## Check

```bash
node fallakte/check.mjs
```

The same `check.mjs` is vendored into ki-in-betrieb together with the JSON (`scripts/sync-fallakte.mjs` there).
