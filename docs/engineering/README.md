# How Commonstreet works

[Final street acceptance checklist](street-acceptance.md) · [Project map](../README.md) · [System owners](../architecture.md#system-ownership) · [Run the checks](../development.md#verify-the-change)

A shop can have a story, a power connection, a door that swings into the street and a resident who needs room to work. Those pieces have different owners. These guides follow the points where they have to agree.

| Start with a question | Follow it through the implementation | Run from the repository root |
| --- | --- | --- |
| [Can I interrupt Ida while she works?](residents.md) | Input, animation, contact and dialogue at the Wash House | `node commonstreet/tests/resident-test.js` |
| [Which stair is under my feet?](lighthouse.md) | A Blender export, four overlapping turns and a physical landing test | `node commonstreet/tests/lighthouse-test.js` |
| [Does a roof change the stopping distance?](driving.md) | Weather, shader inputs, wheel contact and traffic paths | `node commonstreet/tests/physics-test.js` |
| [How do I walk the coastal city?](coastal-city.md) | Travel between 30 connected blocks, the pier and the harbor | `python3 commonstreet/tools/compact_city.py` |
| [How do I inspect the Verve test street?](verve-review.md) | Ground, drainage, Workshop controls and repeatable High runs | `python3 commonstreet/tools/verve_preview.py` |
| [What happens after a slow frame?](runtime.md) | Simulation time, resource ownership and graphics quality | `node commonstreet/tests/frame-test.js` |
| [How should a replacement reach the street?](renewal.md) | Site planning, multi-view references, assemblies, independent review and low-memory checks | [Verification matrix](../development.md#focused-game-checks) |

For matching camera angles, published game references and independent review, use [Reading a street reference](realism.md). For local art and physics tests, [open the Workshop](workshop.md). For a new location, follow the [city renewal procedure](renewal.md).

## Trace a change across files

A small place to start is **Tideline Market**. The store has two registers. They share the same artwork, but each sits on a different counter. You can inspect the entire route without rebuilding the city.

1. Open the [model record](../../commonstreet/models/scenery/library/shop-register.json) and the [placement file](../../commonstreet/world/decorations/tideline-market.json). Both entries reference `shop-register`. Each placement has its own ID, position, size and heading.
2. Follow [`loadDecorations`](../../commonstreet/js/scenery/city-decorations.js) from the [site index](../../commonstreet/world/decorations/index.json). A failed site read is logged and contributes an empty list. The [asset check](../../commonstreet/tests/city-asset-test.js) catches invalid references before that fallback can hide a problem.
3. [`requestScenery`](../../commonstreet/js/scenery/scenery-library.js) caches a promise by model ID. Two nearby registers can share a single in-flight load. Each call to `modelInstance` clones the template and sizes it to the placement.
4. [`updateOutdoorModels`](../../commonstreet/js/scenery/scenery.js) checks distance again when the promise resolves. A player who has already left the market should not see a distant model suddenly appear.

```mermaid
flowchart LR
    A["shop-register.json"] --> C["Shared template"]
    B["shop-register.glb"] --> C
    C --> D["Pantry instance"]
    C --> E["Bakery instance"]
    F["Market placements"] --> D
    F --> E
```

**Try it.** Start [the server](../development.md#start-a-local-preview). Open [the model preview](http://127.0.0.1:8765/model-preview.html?model=shop-register) and rotate the register. Then follow the [pantry counter route](../../commonstreet/world/decorations/README.md). In a local experiment, change the bakery placement’s yaw. Only the bakery register should rotate. The counter still supplies physical support, and the shop system still owns transactions. Restore your edit after the experiment.

This boundary was introduced in [the scenery and placement split](https://github.com/HareliField/OpenCity/commit/39239667530a539ec29b5ebcc9deb51a9be67bec). Use it for decoration. A chair the player can sit on needs a physical and interaction model as well.

## Inspect a running session

Use [the agent controller](../../commonstreet/README.md#agent-controller) after starting a local game. In a fresh session on foot, run each row separately. The simulation waits between commands, but a model can finish loading while it waits.

| Command | What to inspect |
| --- | --- |
| `{"op":"help"}` | Available commands and examples for this build. |
| `{"op":"jump","to":"wash-house"}` | The actual landing position and a settled frame inside the shop. |
| `{"op":"world","group":"people","radius":6}` | Find `AH-R0001` and inspect `activity` and `basketHeld`. If the model is still loading, query again after it appears. |
| `{"op":"observe"}` | Check `interaction` and keep the event `cursor`. |
| `{"op":"act","action":"interact"}` | Only run this when the prompt says **TALK TO IDA**. It invokes the active interaction. |
| `{"op":"step","ticks":30}` | Advance one simulated second. If the basket is still coming down, step again. |
| `{"op":"events","after":0}` | Replace zero with the earlier cursor to isolate the action. Look for a dialogue event or an activity transition. |

In a Low graphics session, the first query found Ida 1.90 m from the player, idle and empty-handed. After **Interact**, the event log contained these two entries, shown with only the relevant fields.

```json
[
  { "type": "residentActivity", "personId": "AH-R0001", "activity": "Talk" },
  { "type": "dialogue", "personId": "AH-R0001" }
]
```

The first event records the change to the Talk clip. The second confirms the game selected a line and requested the on-screen message. An action event alone only tells you that the request ran. Use the [resident test](residents.md#try-both-outcomes) to compare staying and leaving mid-carry. Background traffic, character activity and loading time can vary across browser runs.

## Read the evidence

- [Gameplay recordings and visual references](../credits.md#recorded-scenes) show particular scenes. Lighting, traffic and visual detail can vary by session and graphics setting.
- [Runtime tests](../../commonstreet/tests/) execute selected shipped scripts in Node. Each guide calls out important substitutes, such as a simulated clock or untextured materials.
- [The agent controller](../../commonstreet/README.md#agent-controller) exposes a live session’s state and event history. Use it to reproduce a scene in the browser.
- [Product direction](../product.md#what-exists-and-where-to-grow) separates implemented behavior from future work. [Source notes](../credits.md) identify the libraries, tools and artwork used here.
