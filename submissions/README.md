# Submit a source model

A source model is an artist's original. It can be heavier than the version that players eventually download. Approval puts it in [approved/](approved/) with its credit and license. A [game export](../commonstreet/models/scenery/library/README.md) and a [city placement](../commonstreet/world/decorations/README.md) each have their own review.

## For artists

1. Export **one GLB 2.0 file** with a mesh and all textures in the binary buffer. Keep a copy of your original. Strip private notes, paths and identifying information.
2. On the contribution site, drop it on **Or drop a 3D model here for review**, or select **Browse**. Check the model name, provide a public artist credit, identify the source, and state the redistribution terms for the model and textures. Only offer material you may share.
3. Confirm the rights and submit. Keep the **Review receipt** link. It reports pending, approved, or declined. Approval covers the source library. Publication follows repository review.

| File size | Route |
| --- | --- |
| Up to and including 250 MB | Standard review |
| Over 250 MB through 500 MB | Maintainer must explicitly accept the extra storage |
| Over 500 MB | [Discuss an exception](https://github.com/HareliField/OpenCity/issues/new?template=proposal.md&title=Large%20model%20proposal) before sending files. Include the size and a description. |

MB means 1,000,000 bytes. A drop selects a file. Only the submit button sends it. On a **local preview**, the inbox belongs to that computer. To reach the project when public uploads are offline, [open a proposal](https://github.com/HareliField/OpenCity/issues/new?template=proposal.md&title=Source%20model%20proposal) with the model description, rights and size. Keep the original until a maintainer confirms the transfer route.

## For reviewers

From the repository root, run the commands using the same private inbox as the server. The default is `~/.local/share/commonstreet/inbox`. To override it, set `COMMONSTREET_INBOX` to a dedicated directory outside the checkout and web root. Only the operator should have access.

```sh
python3 -m submissions.review list
```

Each pending record includes the receipt, SHA-256, size, review tier, submitted details and private file path. Keep receipts and private paths out of commits. Treat files and descriptions as untrusted. Scan and inspect in isolation with network access disabled. Check the whole model, credit, license, embedded textures, privacy, scale and suitability against the [city rulebook](../docs/collaboration.md#city-rulebook). The [structural checks](glb.py) cover the container, a bounded JSON chunk (16 MiB), embedded resources and mesh positions. They cannot determine authorship, safety, visual quality or complete glTF conformance.

Choose **one** action. Substitute the actual receipt and a unique lowercase model ID. Approval requires a checkout with Git LFS installed and configured.

```sh
python3 -m submissions.review approve RECEIPT harbor-bench
python3 -m submissions.review approve RECEIPT harbor-bench --allow-large
python3 -m submissions.review reject RECEIPT
```

Approval rechecks the hash and file structure, copies the original to `submissions/approved/<id>/model.glb`, writes `source.json`, and stages those two files. Verify the pointer and the staged record before proceeding through [repository review](../docs/collaboration.md#how-contributions-work).

```sh
git diff --cached -- submissions/approved/harbor-bench
git lfs status
python3 commonstreet/tools/check_repo.py
```

Both decisions remove the private copy and clear the submitted details from the queue. A rejected model can be submitted again. Approval does not push, merge, create a runtime asset or change the map. To undo a published addition, revert the specific addition through normal review, checking for dependent exports first.

If Git staging fails, the receipt remains pending. Inspect the destination and index before retrying. Preserve any independent changes. Move the failed pair aside and unstage only those two paths if necessary. Correct Git LFS configuration before approving again.

## Running the inbox

[Start the local server](../docs/development.md#start-a-local-preview) for a loopback-only demonstration. A static host can display the site and prompt but cannot receive submissions. The form reports this before sending a model.

For a public installation, a maintainer must first settle [public terms and release ownership](../docs/decisions.md#open-decisions). Then serve the site over HTTPS and route the exact same-origin path `/city/api/models` to the WSGI callable `submissions.api:application` with the full path intact. Use the following application settings.

- `COMMONSTREET_ORIGIN` set to the exact HTTPS site origin without a trailing slash.
- `COMMONSTREET_INBOX` on persistent local storage, writable only by the service and authorized reviewers. Use a private directory with mode 0700. Reviewers can mount it separately. The upload service needs no Git credentials or write access to a checkout.
- Gateway access controls, request rate limits, timeouts, a 500,000,000-byte body limit, and the original content length. Preserve the Origin, Content-Type, X-Model-Info and X-Receipt headers. Exclude personal details, bodies and receipt tokens from logs. Origin checks alone do not authenticate a client.

GET returns the size policy, or status only with an X-Receipt header. POST accepts a raw GLB and URL-encoded JSON metadata in X-Model-Info. A successful write returns HTTP 202 with a receipt. The [queue](inbox.py) reserves space for up to two simultaneous transfers, 100 open entries and 2 GB total, keeping 512 MB free. Use one shared local SQLite database and filesystem. After a process crash, stop writers and reconcile incomplete receiving rows and partial files before reopening. Back up pending work privately. Pause the upload route to roll back the website without exposing or discarding submissions.

## Verification

Run `python3 -m unittest -v submissions.test_inbox` from the repository root. The tests use temporary storage and a disposable Git index. The staging test needs Git LFS. For the browser path, use the [local drop check](http://127.0.0.1:8765/tests/model-drop.html) with a disposable inbox. Try the valid brick, invalid file, keyboard dismissal and both widths. Confirm a receipt after submission, then reject the test fixture and reload its receipt.
