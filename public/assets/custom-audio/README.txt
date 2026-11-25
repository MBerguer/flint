CUSTOM AUDIO PACK — FLINT RACER
================================
Drop your own local .mp3, .ogg, .wav, or .m4a files into:

  1) public/assets/custom-audio/music/
     - menu.mp3       (Title / Hub / Shop / Dealer music)
     - track-1.mp3    (Race Song 1 — e.g. Chem VI)
     - track-2.mp3    (Race Song 2 — e.g. Drakonis)
     - track-3.mp3    (Race Song 3 — e.g. Bogmire)
     - track-4.mp3    (Race Song 4 — e.g. New Mojave)
     - track-5.mp3    (Race Song 5 — e.g. N.H.O. / Inferno)

  2) public/assets/custom-audio/voice/
     - race_start.wav       ("The stage is set, the green flag drops!" / "Let the carnage begin!")
     - last_lap.wav         ("Last lap!")
     - finished.wav         ("Scores a first place knock-out!")
     - player_destroyed.wav ("Gets hammered!" / "Wiped out!")
     - rival_destroyed.wav  ("Lights him up!")
     - about_to_blow.wav    ("Is about to blow!")
     - wrong_way.wav        ("Is headed the wrong way!")
     - lap_lead.wav         ("Jams into first!")
     - spin_out.wav         ("Spin out!")
     - jump.wav             ("Launches himself!")
     - nitro_boost.wav      ("Hits the warp!")

Then run once from the repo root:
  node scripts/index-custom-audio.mjs

Reload the browser and Flint Racer will play your custom audio automatically
(falling back to the built-in synth for any missing slot).
