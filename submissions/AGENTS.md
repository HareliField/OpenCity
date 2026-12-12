# Source model review

Read [the submission guide](README.md) before changing the inbox, reviewer commands or accepted records.

- Keep raw uploads and receipt data outside the web root and repository. The web process may receive and report status. Only an authorized reviewer can accept or reject.
- Keep approved originals under `approved/<id>/`. Run `python3 commonstreet/tools/check_repo.py` to verify the staged LFS pointer and record agree. Keep the full source out of the runtime.
- Change the [website](../commonstreet/city/AGENTS.md), server and size tests together. Use a temporary inbox and a disposable Git repository for review tests. Never use real pending work as a fixture.
