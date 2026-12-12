# A conversation in the middle of a shift

[Engineering guide](README.md) / Characters and interaction

Ida Mercer is carrying a laundry basket when the player asks to talk. She needs both hands to put it down. By the time she looks up, the customer may have walked away. That short delay is where the story, animation and interaction code meet.

![Ida in her red jacket beside the washers and shelves in the Wash House.](../../Character%20Sources/Residents/AH-R0001/wash-house-portrait.jpg)

*The [portrait and production files](../../Character%20Sources/Residents/AH-R0001/) are included in the full art checkout. The game loads its own export in the [smaller checkout](../development.md#choose-a-checkout).*

[Read The blue suit](../../commonstreet/stories/residents/01/01-the-blue-suit.md#ah-r0001) · [Watch the recorded shift](../../commonstreet/films/ida-at-the-wash-house.mp4) · [Open the character build notes](../../Character%20Sources/Factory.md)

## Try both outcomes

[Start the local server](../development.md#start-a-local-preview), open [the Wash House](http://127.0.0.1:8765/index.html?visit=wash-house) and press **Play**. Give the resident model time to load. Stand beside Ida, clear of her path, and wait for **TALK TO IDA** while she carries the basket.

- Press **C** or **Action** and stay beside her. She sets the basket down before speaking.
- On another pass, ask again and immediately move several metres away. When the set-down finishes she should return to her routine without delivering a line to the empty space.

An idle Ida can answer immediately. The timing of the request matters. For a repeatable check of both paths, run `node commonstreet/tests/resident-test.js` from the repository root.

## Follow the input

The keyboard, touch button and [agent controller](../../commonstreet/js/agent-controller.js) ask [`actionCtx`](../../commonstreet/js/main.js) for the current interaction. The HUD uses the same resolver for the prompt. With the player on foot, the Wash House interaction is checked before nearby service fixtures and doors. The action is resolved again when invoked, so the label from a previous frame cannot force an out-of-range conversation.

```mermaid
sequenceDiagram
    participant P as Player
    participant M as Action resolver
    participant I as Ida
    participant B as Basket
    P->>M: Press C during Carry
    M->>I: Check reach and invoke interaction
    I->>I: Remember request and stop route
    I->>B: Begin SetDown
    I-->>P: Ask for a moment
    I->>B: Finish placement
    I->>I: Check reach again
    alt Customer stayed
        I-->>P: Talk and emit dialogue event
    else Customer left
        I->>I: Clear request and enter Idle
    end
```

All transitions above live in [wash-house.js](../../commonstreet/js/places/wash-house.js). Follow these functions in order.

| Function | Decision |
| --- | --- |
| `inReach` | Require a horizontal distance of at most 2.25 m for conversation, a height difference below 1 m and a clear line between the two people. |
| `interaction` | During `Carry`, set `waitingCustomer`, cancel the current route and start `SetDown`. A request during `PickUp` waits for the lift to finish first. |
| `tick` and `placeBasket` | Finish placement, record the new resting location, clear the pending request and recheck the player’s position. |
| `talk` and `portrait` | Select a line using the current power state, display it and emit a dialogue event. While talking, the camera can frame Ida if the player remains nearby. |

The simulation skips this routine beyond 48 m from Ida’s home station. For the walk-away check, step outside conversational reach but stay in the shop. Leaving the district would test a different condition.

## What keeps the basket in her hands?

The [factory notes](../../Character%20Sources/Factory.md) describe authoring the movement. The browser loads [Ida’s GLB](../../commonstreet/assets/residents/ida-mercer.glb) into a Three.js animation mixer. The three basket clips form a set. A partial set fails installation. The code also supports a simpler laundry routine for exports without that set.

During a carry, `advanceWalk` uses the current clip phase to select a speed along a cubic Bézier path. If the proposed step would bring Ida too close to the player, it pauses the action. After the mixer advances, the runtime plants the feet, fits the basket to the hands and synchronizes the contact shapes. A basket left on the floor still obstructs movement.

The [resident test](../../commonstreet/tests/resident-test.js) uses the shipped geometry, weights, animation data and mixer. It checks the 620 mm handle span and samples deformed finger vertices against the grips. The simulated customer interrupts two carries, walks away on the first and stays on the second. The expected result is exactly one dialogue event for `AH-R0001`, with the basket released at talk time. The harness removes texture references and supplies a clear sight line and working power. It cannot certify appearance, every animation frame or occlusion in a furnished shop.

## One resident and the wider cast

Ida has a dedicated routine. The directory contains 1,500 searchable residents. Only a small group of nearby actors uses detailed fitted models at any given time.

[ResidentCast](../../commonstreet/js/residents/resident-cast.js) distinguishes a person, an actor and an installed appearance. A lease keeps a named person out of the ordinary selection pool while in use. `closeInstance` can remove the fitted appearance without releasing that identity. `unbind` releases both. Ida’s ID is reserved for her dedicated actor.

For a concrete example, [the cast test](../../commonstreet/tests/resident-cast-test.js) binds `AH-R0002`, checks arm motion and recovery on a fitted character, then disposes the template and checks that the shared resource count reaches zero. The test also verifies a directory lookup where a resident ID maps to a distinct department ID. The [frame guide](runtime.md#three-different-lifetimes) explains the resource budget.

[First playable shift](https://github.com/HareliField/OpenCity/commit/783cb59f3a6f4c147e809addb5fad7bc4ea2c491) · [Movement and contact work](https://github.com/HareliField/OpenCity/commit/d4d930de564aa221ec199ef029bf11ecf23a38a0) · [Workwear and standing pose](https://github.com/HareliField/OpenCity/commit/90156818fae8c7a802853d552c62ae168e7d55a1) · [Next guide · Lighthouse Cove](lighthouse.md)
