#!/usr/bin/env python3
"""Build the PRIVATE transcript/edit-record files from work/transcript_small.json.

Outputs (all in private/transcript/, gitignored, never committed to the public repo):
  transcript_verbatim.md  - all ASR segments with start/end times (machine transcript, not human-verified)
  script_light_edit.md    - lightly edited script (PRIVATE REVIEW; close adaptation, rights unconfirmed)
  change_log.csv          - timecoded change log with reasons and evidence
Run after scripts/transcribe.py.
"""
import csv, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "work", "transcript_small.json")
OUT = os.path.join(ROOT, "private", "transcript")
os.makedirs(OUT, exist_ok=True)

d = json.load(open(SRC))
segs = d["segments"]

with open(os.path.join(OUT, "transcript_verbatim.md"), "w") as f:
    f.write("# M01–M16 narration — verbatim transcript (ASR)\n\n")
    f.write("Source: private input `01 - Swarm Theory - Narration Reference.mp3` (Drive ID 1zkHK0iLffOYPUmPd5QIliJ4DhZL34vvO, 15,812,105 bytes, MD5 8c5ed9ad81af7bb46935802ba9f129cd, 946.200 s, 48 kHz stereo MP3).\n")
    f.write("Generated locally with faster-whisper `small.en` (int8, CPU) on a 16 kHz mono decode; word-level timestamps in `work/transcript_small.json` (private, not committed).\n")
    f.write("ASR output is machine-produced and NOT human-verified. Uncertain words are flagged in `change_log.csv`; do not quote this file as exact wording.\n\n")
    f.write("| # | start | end | text |\n|---|---|---|---|\n")
    for i, s in enumerate(segs):
        f.write(f"| {i+1} | {s['start']:.2f} | {s['end']:.2f} | {s['text'].strip().replace('|', '/')} |\n")

repl = [
    ("Argentine Rat.", "Argentine ant."),
    ("There was literally nothing to actually wipe the mouth.", "There was literally nothing to actually wipe them out."),
    ("tapped their antennas", "tapped their antennae"),
    ("spanning every single continent on Earth.", "spanning every continent except Antarctica."),
    ("Millions of bodies are piled up every single day", "Millions of bodies are piled up every single year"),
    ("thrown into the meat grinder daily", "thrown into the meat grinder year after year"),
    ("Well, ants are basically blind. They don't recognize their nest mates by looking at their smell.", "Well, ants don't recognize their nest mates by sight — they smell."),
    ("coastal horn lizard", "coastal horned lizard"),
    ("An army of millions cannot fight if it doesn't need.", "An army of millions cannot fight if it doesn't eat."),
    ("fighting. Themselves.", "fighting themselves."),
]
full = " ".join(s["text"].strip() for s in segs)
for a, b in repl:
    full = full.replace(a, b)
i = full.find("And honestly, after learning about all of this")
if i > 0:
    outro_new = (
        "And honestly, after learning about all of this, it's hard not to look down at the pavement a little differently. "
        "So here's a question to sit with: if two ant colonies look identical, share the same sidewalk, and answer to the same chemical barcode, "
        "what actually turns neighbors into enemies? Maybe the border under our feet is less about territory, and more about chemistry. "
        "[DEBUNKER CLOSE, final ~10 s] This has been a DEBUNKER story. The trail continues at @DEBUNKER69. Thanks for watching — and watch your step."
    )
    full = full[:i] + outro_new
with open(os.path.join(OUT, "script_light_edit.md"), "w") as f:
    f.write("# M01–M16 narration reference — lightly edited script (PRIVATE REVIEW)\n\n")
    f.write("Status: **PRIVATE REVIEW only.** This is a close adaptation of the supplied narration; reuse rights are NOT confirmed. Do not publish or claim clearance. The private timing master uses the supplied MP3 intact within its own window (no added music bed).\n\n")
    f.write("Changes are listed with timecodes and reasons in `change_log.csv`.\n\n")
    f.write(full + "\n")

# The change log rows are maintained in docs/transcript/private_change_log.csv (private quotes)
rows = [
    ("CL-01", "11.26", "16.44", "00:11.26–00:16.44", "This is a global conflict spanning every single continent on Earth.", "This is a global conflict spanning every continent except Antarctica.", "factual correction", "Argentine ants are established on all continents except Antarctica (six continents).", "Entomologia Generalis 2024; IUCN GISD; UCR CISR. See docs/transcript/fact_check_M01.md.", "edited script / future narration only; private timing master keeps supplied MP3; map label already says 'all continents except Antarctica'"),
    ("CL-02", "27.00", "28.82", "00:27.00–00:28.82", "Millions of bodies are piled up every single day", "Millions of bodies are piled up every single year", "factual correction", "Published estimates are annual, not daily (~30M/yr secondary; 15M over six months at Lake Hodges; >1M/month between two colonies).", "SQ Online 2019 (UCSD); UCSD News 2006; Moffett 2012; Thomas et al. 2007.", "edited script / future narration only; no daily figure shown on screen in M01"),
    ("CL-03", "113.93", "118.35", "01:53.93–01:58.35", "thrown into the meat grinder daily", "thrown into the meat grinder year after year", "factual correction", "Same as CL-02.", "See CL-02.", "edited script / future narration only"),
    ("CL-04", "135.59", "140.85", "02:15.59–02:20.85", "Argentine Rat", "Argentine ant", "ASR error", "Species name is the Argentine ant (Linepithema humile).", "GISD; Entomologia Generalis 2024.", "script spelling only"),
    ("CL-05", "211.59", "216.73", "03:31.59–03:36.73", "There was literally nothing to actually wipe the mouth.", "There was literally nothing to actually wipe them out.", "ASR probable error", "'Mouth' is not meaningful here; 'wipe them out' fits the sentence. Human audio spot-check still required.", "ASR plausibility; UNVERIFIED until listened to.", "edited script; flag for audio spot check"),
    ("CL-06", "276.00", "282.02", "04:36.00–04:42.02", "tapped their antennas", "tapped their antennae", "grammar", "Correct plural is 'antennae'.", "Entomological usage.", "script spelling only"),
    ("CL-07", "322.46", "336.22", "05:22.46–05:36.22", "Well, ants are basically blind. They don't recognize their nest mates by looking at their smell.", "Well, ants don't recognize their nest mates by sight — they smell.", "clarity + ASR uncertain", "ASR output garbled; recognition is mainly chemical; 'basically blind' is loose.", "Recognition literature; full audio spot-check required before re-record.", "edited script; flagged UNVERIFIED"),
    ("CL-08", "466.16", "472.76", "07:46.16–07:52.76", "An army of millions cannot fight if it doesn't need.", "An army of millions cannot fight if it doesn't eat.", "ASR probable error + clarity", "'if it doesn't need' is ungrammatical; the logistics argument is about food.", "Internal logic of the passage.", "edited script; flag for audio spot check"),
    ("CL-09", "781.52", "802.88", "13:01.52–13:22.88", "coastal horn lizard", "coastal horned lizard", "ASR error", "Species is the coastal horned lizard (Phrynosoma blainvillii).", "ASR correction; verify in M13 fact check.", "script spelling only"),
    ("CL-10", "925.97", "944.43", "15:25.97–15:44.43", "creator outro (channel age, subscriber appeal, farewell)", "viewer question + DEBUNKER close (DEBUNKER stamp, @DEBUNKER69, thanks)", "creator-specific replacement", "Removes another creator's channel-age/subscriber appeal; keeps the timing window per brief.", "Production brief narration contract and 15:23–15:46.2 beat.", "edited script / future narration only; private timing master keeps supplied MP3; no second outro added"),
    ("CL-11", "322.46", "330.84", "05:22.46–05:30.84", "fighting. Themselves.", "fighting themselves.", "punctuation", "Sentence continues from previous segment.", "n/a", "script formatting only"),
    ("CL-12", "63.17", "68.71", "01:03.17–01:08.71", "a literal front line that stretches over 30 miles long", "(unchanged; flagged)", "claim flagged", "Borders extend for kilometers/'miles'; a specific 30-mile length needs a primary citation.", "Thomas et al. 2007; Moffett 2012; SQ Online 2019. Source for '30 miles' not located — FLAGGED.", "no change to private timing master; visuals label corridor 'illustrative'"),
    ("CL-13", "80.73", "90.93", "01:20.73–01:30.93", "roughly 30 million casualties occur along this single front line every year", "(unchanged; flagged as estimate)", "claim flagged", "Consistent with published estimates; geographic scope uncertain.", "UCSD News 2006; Moffett 2012; SQ Online 2019.", "no change; described as estimate in fact-check notes"),
]
with open(os.path.join(OUT, "change_log.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["change_id", "start_s", "end_s", "timecode", "verbatim_asr", "lightly_edited", "type", "reason", "evidence_or_basis", "audio_note"])
    w.writerows(rows)
print("wrote", OUT)
