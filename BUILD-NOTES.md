# WINDOWDRIFT build notes

The SSV Kestrel explores 48 systems with 240 landable worlds and stations, 120 survey anomalies, and 12 contracts. Independent lane cycles drive route timing. Missing a window strands the ship and increases oxygen and fuel consumption until the lane reopens. Survey discoveries award DATA and grant a real next-move benefit: fuel, oxygen, hull, a cleared shield cooldown, or a longer local alignment window. Stations refit the ship and transmit carried DATA.

The game uses original Canvas drawing and synthesized WebAudio. The JavaScript modules total about 54 KiB. The kit vendor and MIT license were copied byte for byte.

## Frame review

I inspected the four PNG frames at 1280×800 and the dossier-geometry contact sheet (768×640). The cover shows the Kestrel mid-crossing with 0:42 remaining; its DISCOVERY LOG reward lines now name each surveyed anomaly's benefit next to its DATA value (for example "+16 D · SHIELD READY"), drawn in the existing line, font, and color with a measured-width guard so a long name can never overlap the reward. The scan frame shows an active scan pulse. The third frame is a Cinder Shelf discovery-landing moment: regional planet palettes, a gold resonance burst and survey arc at the surveyed anomaly, a thrust wake, and a DISCOVERY LANDED card surfacing the real benefit. The fourth frame is the launch screen.

| JPEG | Dimensions | Bytes |
| --- | --- | ---: |
| `1-cover.jpg` | 1280×800 | 158,000 |
| `2-scan.jpg` | 1280×800 | 151,045 |
| `3-contracts.jpg` | 1280×800 | 148,733 |
| `4-title.jpg` | 1280×800 | 118,028 |

The submitted screenshots were captured in headless desktop Chrome from the game's own `?shot=` modes at 1280×800. Each JPEG is under 256 KiB. A plain load without `?shot=` renders the title screen. Chrome reported zero Uncaught errors.

## Play and packaging checks

- Scripted keyboard and pointer input through the normal game handlers verified thrust and fuel burn, a scan reveal, three surveys, a paid relay delivery contract, an unshielded Helios Wrath hit, the loss debrief, and instant restart.
- A lane simulation verified progress before closing, increased resource drain during drift, and resumed progress after reopening.
- `node --check` passed for each game JavaScript module.
- Two runs of `MAKEFUN_OUTPUT_DIR=out node main.ts` produced byte-identical dossiers. Dossier SHA-256 is `9a5c4a58715b412185cba4d06afb324d81c50ae6822e1d77c3e5e8b36a1ad9b8`.
- A same-pipeline pixel diff against the previous candidate's frames shows the only changed pixels are the discovery-log reward lines (2,552 px on cover and scan, 2,430 px on the third frame, all inside the log panel); the title frame is pixel-identical.
