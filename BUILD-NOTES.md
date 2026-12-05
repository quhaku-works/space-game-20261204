# WINDOWDRIFT build notes

The SSV Kestrel explores 48 systems with 240 landable worlds and stations, 120 survey anomalies, and 12 contracts. Independent lane cycles drive route timing. Missing a window strands the ship and increases oxygen and fuel consumption until the lane reopens. Survey discoveries award DATA and can restore supplies or change local lane timing. Stations refit the ship and transmit carried DATA.

The game uses original Canvas drawing and synthesized WebAudio. The JavaScript modules total about 54 KiB. The kit vendor and MIT license were copied byte for byte.

## Frame review

I inspected the four PNG frames at 1280×800, revised map and HUD label placement, and inspected all four again. The cover shows the Kestrel mid-crossing with 0:42 remaining. The other frames show an active scan, progress across several contracts while docked, and the launch screen.

| JPEG | Dimensions | Bytes |
| --- | --- | ---: |
| `1-cover.jpg` | 1280×800 | 189,553 |
| `2-scan.jpg` | 1280×800 | 179,896 |
| `3-contracts.jpg` | 1280×800 | 172,098 |
| `4-title.jpg` | 1280×800 | 118,028 |

The submitted screenshots were captured in headless desktop Chrome from the game's own `?shot=` modes at 1280×800. Each JPEG is under 256 KiB. A plain load without `?shot=` renders the title screen byte-identically to `4-title.jpg`. Chrome reported zero Uncaught errors. The earlier Cairo renders were superseded and are not submitted.

## Play and packaging checks

- Scripted keyboard and pointer input through the normal game handlers verified thrust and fuel burn, a scan reveal, three surveys, a paid relay delivery contract, an unshielded Helios Wrath hit, the loss debrief, and instant restart.
- A lane simulation verified progress before closing, increased resource drain during drift, and resumed progress after reopening.
- `node --check` passed for each game JavaScript module.
- Two runs of `MAKEFUN_OUTPUT_DIR=out node main.ts` produced byte-identical copies of the game, screenshots, and dossier. The second run cleared a seeded stale file. The coordinator verified that two runs using the submitted screenshots produced byte-identical dossiers. Dossier SHA-256 is `17d5ff8517d7fa63fb1be89523377f392159e1566cbea7be8bf0c0f2fea98e60`.
