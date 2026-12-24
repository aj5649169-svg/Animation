# Transcript and edit record (PRIVATE — not in this public repository)

The full verbatim transcript (ASR, word timestamps), the lightly edited script and the timecoded
change log are **private review material**: they are kept in `private/transcript/` locally (gitignored)
and uploaded to the project's private Drive **Review** folder. They are not committed here because
RULES.txt forbids committing private audio or transcripts to a public repository.

Local rebuild (needs the private narration MP3 at `private/input/narration.mp3`):

```bash
. .venv/bin/activate
python3 scripts/transcribe.py        # faster-whisper small.en -> work/transcript_small.json
python3 scripts/build_transcript_docs.py   # regenerates private/transcript/*.md and change_log.csv
```

Files kept in this public repo (short claim quotes only, for rights and fact-check records):
- `credits_rights.md` — attribution, input hashes, private-review/rights status.
- `fact_check_M01.md` — minute 01 claim-by-claim verification with sources.
- `fact_check_queue.md` — full-track claims still to verify (M02–M16), with quoted phrases for checking.
