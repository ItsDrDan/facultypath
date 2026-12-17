# Hired! The Community College Faculty Path

A practice game for people applying to full-time, tenure-track faculty jobs at California community colleges, with a chemistry focus. Made by Dr. Dan (ItsDrDan).

**Modes:** 🗺️ The Path (8 stops from the posting to tenure) · 📝 Packet Clinic · 🎤 Interview Room (🎯 pick the best or ✍️ answer it yourself; a 🔥 Chemistry expertise round where every question gets a committee follow-up; 🎬 scenarios; 🏛️ final interview round) · 🎯 readiness panel with streak and interview countdown · 🖨️ printable prep sheet · 🎓 MQ checker in 📋 Check before you apply · 🧪 Demo Planner (24 topics: real interview demos, more chemistry, biology) · 🏁 Full Hiring Cycle · ⏱️ Mock Interview (🗂️ prep room, then six questions with one surprise).

Deep links: `?mode=path|packet|interview|demo|cycle|mock`.

This is general practice, not legal or HR advice. Rules differ by district and change over time: check the current Minimum Qualifications handbook, the district's equivalency process, the posting and the district's faculty contract. Every sample paragraph and answer was written for this game.

**Not a study game:** `meta.json` has `"display": false`, so it stays off the Study Hub list and the FCC-Chem/tools catalog.

## Checks

```
~/.local/node/bin/node tools/check.js
```

Checks every Path card and quick check, every Packet pair and its mistake card, that every interview question has one strong, one okay and one weak answer on the rubric, the Demo Planner rules on good and bad plans, the story endings, and some accuracy guards (key facts still stated, no real college names).

Reuses the Real Life 101 (collegeplaybook) story engine and step bar, and the Salt Mine layout (CORE block, rounds with stars, misses come back).
