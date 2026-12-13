/* Design records only. Never register an actor, book a shift or change a resident's stored home here.
 * For a roster lead, identity, home wording and episode come from cast.json. Each source points to the full portrait.
 * Every exact door, head count, object, scene and timetable below is a proposal. A spare bed
 * is not a second resident. Proposed people have no runtime IDs or actor reservations.
 * Clocks are city time. Overnight returns fall on the following morning.
 */
globalThis.VerveHouseholds = (() => {
  // All other occupants are casting ideas. Even when a relative appears in a
  // portrait, a name here is a suggestion and cannot be used as a roster key.
  function member(name, age, occupation, detail) {
    return {name, age, occupation, detail, personId: null, status: 'proposed'};
  }
  const others = {
    '101-1A': [
      member('Pablo Moret', 39, 'Morning bread packer', 'A floury blue sleeve gives away the last loaf. Back by 14:00 to collect Pia and mend her dress-up box.'),
      member('Pia Moret', 7, 'Pupil', 'Wears one plait longer than the other. After school rehearses an entrance in the hallway until someone claps.')
    ],
    '101-3A': [
      member('Nico Vela', 32, 'Evening proofreader', 'A green visor from the old print works hangs by the cot. Reads to Paz in the morning and checks copy after 18:00.'),
      member('Paz Vela', 1, 'Infant', 'In soft striped socks, points to the paper bus at breakfast and tries the two notes again before a nap.')
    ],
    '102-1A': [
      member('Denis Petrovic', 43, 'Clock repairer', 'A magnifier rides above one eyebrow. Opens the bench after school drop-off and brings the twins home at 15:30.'),
      member('Lio Petrovic', 9, 'Pupil', 'Red laces, always one coming loose. Counts the dinner guests on the walk home and sets an extra place.'),
      member('Sol Petrovic', 9, 'Pupil', 'Short dark fringe, rolled cuffs. Keeps a little book of Sunday recipes and draws all the mistakes.')
    ],
    '105-1A': [
      member('Remy Mack', 8, 'Pupil', 'A yellow pencil lives behind one ear. Brings his school drawing home and checks the uniform against every driver who passes.')
    ],
    '105-2A': [
      member('Yara Carver', 12, 'Pupil', 'A blue headband keeps long hair out of the dough. Labels every drawer on Saturday morning, in case of another move.'),
      member('Bo Carver', 9, 'Pupil', 'Freckles and a corduroy cap. Makes paper furniture after school and insists every bed needs a lamp.'),
      member('Kit Carver', 6, 'Pupil', 'A missing front tooth shows when Kit laughs. Tucks a toy rabbit in first to test each new arrangement.')
    ],
    '106-1B': [
      member('Eda Nouri', 36, 'Evening hotel receptionist', 'A violet scarf stays on the chair until the 15:00 shift. Handles school mornings and judges Sunday’s quiet contest.'),
      member('Sami Nouri', 8, 'Pupil', 'Round glasses and a pocket stopwatch. Makes the week’s new scorecard after school and marks down spills.')
    ],
    '106-2B': [
      member('Marin Tam', 49, 'Orchestra librarian', 'Silver spectacles and graphite cuffs. Sorts parts at the hall most afternoons and plays the second line on Saturdays.')
    ],
    '106-3B': [
      member('Dion Pryce', 34, 'Afternoon parcel sorter', 'A red knit cap doubles as a starting flag. Takes Etta to school, then leaves for the depot after 15:30.'),
      member('Etta Pryce', 6, 'Pupil', 'Wears a blue swim cap for living-room lessons after school. Gives the smallest toy first turn on Mondays.')
    ],
    '106-5B': [
      member('Joel Adeyemi', 23, 'Illustration apprentice', 'Ink on one thumb, a chipped red frame on his glasses. Spends Sunday mornings turning Vera’s cloud notes into railway posters.')
    ],
    '107-2A': [
      member('Nessa Lloyd', 11, 'Pupil', 'Auburn curls and a pencil tucked into a shoe box. Measures both feet after school and traces the larger one.'),
      member('Otis Lloyd', 8, 'Pupil', 'An oversized green jumper hides his fingers. Keeps bus money in a marble tin and counts it before the school run.')
    ],
    '107-3A': [
      member('Finn Levin', 9, 'Pupil', 'A broad grin and a blue cardigan. Tries out a new knock after homework and waits to hear it repeated below.')
    ]
  };
  const houses = [];
  function flat(id, resident, occupants, tenancy, title, story, appearance, clothing,
                objects, interior, day, motion, reaction, situation) {
    const [personId, name, age, occupation, home, episode, source] = resident;
    houses.push({
      id, personId, name, age, occupation, home, episode, source, occupants, tenancy,
      title, story, appearance, clothing, objects, interior, day, motion, reaction, situation,
      status: 'proposed', companions: others[id] || [], origin: personId ? 'roster' : 'original'
    });
  }

  // 101 · Verve Nail Studio

  flat("101-1A", [null,"Leda Moret",38,"Stage dresser",null,null,null],
    3, "Leda, partner Pablo Moret and daughter Pia Moret.",
    "A very loud yellow",
    "Leda once sent a whole chorus onstage in the wrong gloves. Pia now sorts the leftovers into pairs by feel and wears the odd ones to breakfast.",
    "Silver streak, soft square jaw.",
    "Ochre work smock with a velvet cuff.",
    ["Seven stage gloves","Brass laundry numbers","Pia’s handprint"],
    "Set a low costume drawer under the family bench. Hang a child-height mirror beside the coat rail.",
    "Tue–Sat 14:30 hand over to Pablo, 15:15–22:00 theatre calls, 22:45 home. Sun 09:00 family dress-up.",
    "Tests each seam between finger and thumb.",
    "When Pia loses a glove, puts on the other one for company.",
    "Pia asks whether Suki can paint through a glove.");

  flat("101-2A", [null,"Arlo Cissé",52,"Sail cover maker",null,null,null],
    1, "Arlo uses the cutting table for scale models.",
    "The smallest stretch of sea",
    "A storm took the first cover Arlo ever made. Each new design now spends an evening fitted to a wooden boat in a mixing bowl.",
    "Bald crown, thin moustache.",
    "Indigo shop coat and red deck shoes.",
    ["Model cutter","Blue mixing bowl","Triangles of waxed cloth"],
    "A scaled grid fills the folding cutting table. Low drawers hold hulls by length.",
    "Mon–Fri 06:45 out to the harbour, 07:45–15:30 sail loft, 16:30 home. Sat 10:00 bowl trials.",
    "Pulls the cloth taut with both little fingers.",
    "When water seeps through, draws around the damp patch before it dries.",
    "The model has outgrown the largest bowl.");

  flat("101-3A", [null,"Inez Kito",30,"Transport museum guide",null,null,null],
    3, "Inez, partner Nico Vela and baby Paz Vela.",
    "Fare paid in full",
    "Inez’s father kept his final bus ticket inside a timetable. His grandchild settles to the same two-note bell Inez demonstrates on school tours.",
    "Dark bob and round wire glasses.",
    "Blue guide blazer, cream trainers.",
    ["Final paper ticket","Brass bell","Cotton bus mobile"],
    "A nursery in faded ticket pink adjoins the main bedroom. Mount the bell in the hall, away from the cot.",
    "Wed–Sun 08:10 leave after Nico takes over, 09:00–16:00 museum tours, 17:00 home. Mon morning walk together.",
    "Rocks heel to toe in a slow conductor’s rhythm.",
    "If the bell wakes Paz, hums the notes quietly instead.",
    "A school group has sent a paper bus long enough to span the nursery.");

  flat("101-4A", [null,"Soren Bhatt",65,"Retired sign painter",null,null,null],
    1, "Soren keeps the reading alcove for visitors who bring letters.",
    "Reverse reading",
    "Soren spent forty years lettering glass from inside shops. A new pair of reading glasses made the lettering across Verve clear again. Now one reversed R is keeping Soren awake.",
    "White brows and a close grey beard.",
    "Soft coral jumper with paint at the elbows.",
    ["Mirror alphabet","Old lettering brush","First pair of bifocals"],
    "A high-backed chair faces the street behind a pivoting reading stand. Keep the brushes in a glazed jar.",
    "Mon–Thu 08:00–10:00 papers at home, noon walk to Juniper, home 13:00. Fri 09:00 sketch signs on Studio.",
    "Traces capitals backwards on the armrest.",
    "When glare hides a word, shifts the stand until the window reflects it.",
    "The R turns out to be a child’s sticker inside the glass.");

  // 103 · Paper & Pine Books

  flat("103-1A", [null,"Tessa Ruan",34,"Library van driver",null,null,null],
    1, "Tessa keeps the desk free for route planning.",
    "The return stop",
    "Tessa once cancelled a library stop because nobody borrowed a book. Six readers wrote to explain that they met there to swap their own. The van now stays for twenty minutes.",
    "Cropped curls and a broad smile.",
    "Bottle-green vest with a reflective seam.",
    ["Six postcards","Egg timer","Miniature bus stop"],
    "A shallow desk faces the passage. Clip postcards along a brass rail above a tidy return bin.",
    "Mon–Fri 07:20 walk to depot, 08:00–16:00 mobile library, home 16:45. Sat 11:00 browse downstairs.",
    "Checks the clock only after opening the van doors.",
    "On a rainy round moves the exchange inside and dries the postcards at home.",
    "Two regulars have swapped the same cookbook for a year.");

  flat("103-2A", [null,"Nico Belmonte",71,"Retired projectionist",null,null,null],
    1, "Nico hosts a reading pair once a week.",
    "The subtitles",
    "Nico used to read out subtitles to a friend who couldn’t follow them fast enough. Now their Friday novel takes a month because both insist on doing the voices.",
    "Stooped shoulders and a white quiff.",
    "Soft charcoal waistcoat, purple socks.",
    ["Empty film reel","Marked paperback","Pair of clip lamps"],
    "Two reading chairs share a little table made from a reel case. A heavy plum curtain absorbs the street sound.",
    "Mon–Thu 09:00 park walk, 10:30 home to read. Fri 16:00 collect a friend downstairs, 16:15–18:00 read together.",
    "Opens both palms to mark a change of speaker.",
    "When the friend loses the place, repeats the line in the wrong voice for a laugh.",
    "The next chapter has six speaking parts.");

  flat("103-3A", [null,"Amina Fenwick",46,"Survey technician",null,null,null],
    1, "Amina shares the map table with visiting neighbours.",
    "The missing turn",
    "Amina followed an old plan straight into a brick wall on the first surveying job. A sheet of tracing paper over the contemporary map now records every shortcut a neighbour remembers.",
    "Heavy fringe, narrow chin.",
    "Rust jacket with a white pencil in the breast pocket.",
    ["Vellum overlays","Pocket scale","Green map weights"],
    "An oak map table has a lit central pane and wide flat drawers. Hang a walking coat beside a boot tray.",
    "Mon–Fri 07:10 leave for surveys, 08:00–15:30 fieldwork, 16:30 home. Sun 10:00 walk the passage and compare notes.",
    "Holds one sheet still with the forearm and lifts a corner.",
    "When two accounts differ, draws both paths on separate sheets.",
    "Mavis has a pencilled street that disappears into a book spine.");

  flat("103-4A", [null,"Ruth Farrow",59,"Radio obituary writer",null,null,null],
    1, "Ruth works at home before the radio shift.",
    "How to say a name",
    "Ruth once heard a whole family inhale at the wrong pronunciation. Every name now gets a rehearsal in the top room, with a hand cupped behind one ear.",
    "Long silver plait and high cheeks.",
    "Ink-blue dress with a linen scarf.",
    ["Pronunciation cards","Small recorder","Felt desk mat"],
    "Cork panels flank a writing desk beneath a warm task light. Put the recorder on felt to quiet the floorboards.",
    "Tue–Sat 08:00–11:00 write at home, 11:30 leave for radio, 12:15–17:00 edit, 18:00 home. Sun phones off.",
    "Mouths each syllable before pressing record.",
    "When relatives disagree, asks how the person introduced themselves.",
    "The family sends a birthday recording with everyone singing over the name.");

  // 105 · Night Shift Donuts

  flat("105-1A", ["AH-R1091","Charles Mack",22,"Young street dealer","the brick passage","The boy on the corner","stories/residents/08/05-the-boy-on-the-corner.md#ah-r1091"],
    2, "Charles and younger brother, two separate sleeping places beside the passage.",
    "The badge in the drawing",
    "Charles told his brother he worked in deliveries. The boy drew him a uniform and left a bright white circle for the badge. Since the babysitter took another job, a new pickup list has crept over the drawing.",
    "Hair in a high puff tied with plain cord, full cheeks.",
    "Rust canvas coat with a train token on the zip.",
    ["Unfinished uniform drawing","School pickup list","Bent yellow crayon"],
    "Give each bedroom its own reading light and a low bookcase. Run a child-height picture rail from the homework table to the hooks for two different sizes of coat.",
    "Mon–Fri 07:40 school walk, 08:35 back through the passage, 09:00–14:15 around the corner, 14:30 pickup, home by 15:30. Sat morning work on the drawing together.",
    "Draws little circles in the tabletop dust while checking who can collect his brother.",
    "When cover falls through, leaves early and waits at the school gate himself.",
    "His brother has asked him to wear the uniform to school.");

  flat("105-2A", ["AH-R0752","Aubrey Carver",41,"Recently separated baker","the shop row near the Wash House","The upstairs lease","stories/residents/06/01-the-upstairs-lease.md#ah-r0752"],
    4, "Aubrey and children. Allow three child beds without assuming a final custody or lease arrangement.",
    "The sofa test",
    "During moving week Aubrey tried sleeping in a child’s bunk. When a relative offered the sofa, the first question was where its usual occupant would go. A scale plan on the fridge gives even the smallest bed room to open a drawer.",
    "Thick tight coils and a notch in the left eyebrow.",
    "Short bottle-green coat with a faded initial.",
    ["Magnetic paper beds","Flour-dusted alarm clock","Two-handled mixing bowl"],
    "Fit a bunk pair and a third single with individual reading lights, plus an adult bed. Shallow drawers pull towards a clear central aisle.",
    "Mon–Fri 07:35 school run, 08:30–14:00 bakery shift with lunch at noon, 14:45 pickup, home by 15:30. Thu pause at the doughnut window. Sun bake together.",
    "Steadies a cup in both hands while a child moves a paper bed.",
    "If the proposed share relies on the sofa again, measures the whole room with the host.",
    "A paper bed has migrated into the kitchen to be nearer the morning rolls.");


  flat("105-3A", ["AH-R0303","Thomas Silva",34,"Bakery night worker","the neighborhood around Market Flats","Spin cycle choir","stories/residents/03/01-spin-cycle-choir.md#ah-r0303"],
    1, "Thomas sleeps through the day above the bakery.",
    "The quiet morning",
    "The Wash House dryers carry through Thomas’s pillow. When the morning customers started singing over them, the night baker found a use for an old kitchen timer.",
    "Pinned brown hair and full cheeks.",
    "Red windbreaker with an almost invisible patch.",
    ["Kitchen timer","Folded rehearsal times","Soft pillow roll"],
    "Blackout curtains cover the street windows. Seat two at a cork-topped breakfast table away from the bedroom wall.",
    "Sun–Thu 20:40 leave for bakery, 21:00–05:30 ovens, 06:00 home, sleep 07:00–14:00. Wed 16:00 fountain walk.",
    "Rests a knuckle on the chin and listens for the dryer rhythm.",
    "If singing starts early, asks Franklin to reserve one silent morning.",
    "Thomas can name the machine that sings flat.");

  // 107 · Wash House

  flat("107-1A", ["AH-R0907","Neal Day",37,"Restaurant cleaner","the flat above the Wash House","The uniform money","stories/residents/07/01-the-uniform-money.md#ah-r0907"],
    1, "Neal lives above the Wash House. The precise floor is proposed.",
    "The first shirt through the gate",
    "Neal arrived at school in a football shirt once. After water spoiled the uniforms upstairs, the spare football shirt came out of retirement. Anyone waiting on a blazer can take it.",
    "Round face, strong chin and close brown curls.",
    "Navy raincoat with a nearly invisible patch.",
    ["Clean football shirt","Unmarked garment bag","Scuffed school shoes"],
    "Keep the wardrobe wall in two colours. The pale end holds a private loan rail and an empty hook for returns.",
    "Tue–Sat 07:30 check the rail, 15:20 leave for the restaurant, 16:00–23:00 cleaning, home 23:40. Mon 10:00 walk to Harbor Viaduct.",
    "Draws a circle on the table while waiting for a size.",
    "When a pupil hesitates, hands over a plain bag and offers to walk to the gate.",
    "Taylor wants to donate a second shirt without leaving a name.");

  flat("107-2A", ["AH-R0751","Dale Lloyd",38,"Hotel cleaner","the shop row","The upstairs lease","stories/residents/06/01-the-upstairs-lease.md#ah-r0751"],
    3, "Dale and two children. Their lease is still open.",
    "A room in laundry ink",
    "After the divorce Dale took the larger room. Now the price of keeping the small one for the children exceeds an old house payment. The first receipt, written in hotel laundry ink, has survived several washes.",
    "Freckles across the nose, closely cropped hair.",
    "Mustard overshirt with a clipped shopping list.",
    ["Washed rent receipt","Two shoe outlines","Budget notebook"],
    "Twin beds sit under separate corkboards. A removable drawer beneath each bed keeps school shoes apart from the hotel linen.",
    "Tue–Sat 06:45 leave after care handover, 07:30–15:00 hotel cleaning, 15:45 home for school tea. Mon visit Coastal Barber’s noticeboard.",
    "Counts costs down the side of one finger.",
    "If rent and shoe money come due together, checks both dates with Amelia before promising either.",
    "A child has drawn round a foot again. This outline is longer.");

  flat("107-3A", ["AH-R0758","Annette Levin",39,"Support worker","the shop row","The upstairs lease","stories/residents/06/01-the-upstairs-lease.md#ah-r0758"],
    2, "Annette and son with separate bedrooms.",
    "Three taps",
    "A neighbour once heard the boy’s cough through the ceiling before Annette did. When the lease came up she started listing what would have to move with them. She couldn’t find a way to pack the neighbours.",
    "Short copper curls and high cheekbones.",
    "Bottle-green coat and a fast brass watch.",
    ["Knock-code card","Homework folder","Tiny kitchen radio"],
    "Place a cork homework nook between the two rooms with a lamp low enough for a child to adjust. Keep the kitchen radio off the shared wall.",
    "Mon–Fri 07:40 school walk, 08:30–14:00 support visits, 14:45 pickup, home 15:30. Tue stop together at the downtown fountain.",
    "Holds eye contact until the other person finishes speaking.",
    "When the usual knocks go unanswered, walks down to check before raising her voice.",
    "Her son wants three taps to mean the homework is finally done.");

  // 102 · Ferris Market

  flat("102-1A", [null,"Mara Petrovic",42,"School meal coordinator",null,null,null],
    4, "Mara, partner Denis Petrovic and twins Lio and Sol Petrovic.",
    "Dinner for four",
    "Mara spent a term feeding four hundred pupils. The first Sunday back she cooked enough rice for forty. Each twin now measures a cup at the corner table.",
    "Dark blunt fringe and a square chin.",
    "White drill jacket over a checked skirt.",
    ["Two enamel cups","School ladle","Handwritten portions chart"],
    "A scrubbed corner table sits on red and cream tiles. Give each twin a shelf at the foot of a separate bed.",
    "Mon–Fri 06:00 leave while Denis handles breakfast, 06:40–14:00 school kitchen, home 14:45. Sun 11:00 measure lunch together.",
    "Levels each cup with the back of a finger.",
    "If a neighbour drops in, reaches happily for a larger pot.",
    "A twin has invited the entire landing for rice.");

  flat("102-2A", ["AH-R0244","Jules Drake",27,"Weekend cashier","the neighborhood around Market Flats","The bitter orange","stories/residents/02/10-the-bitter-orange.md#ah-r0244"],
    1, "Jules uses the spare room for paper crafts.",
    "Exactly one sandwich",
    "Jules once kept change in a coat hem for a first weekend job. A regular’s last loose coins now fill a little jar. At the old price they still buy the regular order.",
    "Side part with one stray curl, narrow face.",
    "Plum cardigan and a key ring tied with sail thread.",
    ["Change jar","Practice wrappers","Old price card"],
    "Give the workroom a washable folding surface and a high shelf for the glass jar. Leave a single guest bed clear.",
    "Sat–Sun 07:45 downstairs, 08:00–15:00 Ferris till, home 15:15. Mon 10:00 Ferry Street Rooms courtyard, afternoon folding paper.",
    "Raises a hand halfway and waits to be asked.",
    "When the price changes, checks the old card before covering the difference.",
    "Fiona wants to try the wrapper on a sandwich cut diagonally.");

  flat("102-3A", ["AH-R1149","Erin Roche",39,"Deli cashier","the neighborhood around Market Flats","The first delivery fee","stories/residents/08/10-the-first-delivery-fee.md#ah-r1149"],
    1, "Erin hosts the staff’s monthly supper at the family table.",
    "Who carried it",
    "Erin used to divide the tips among the kitchen crew. The first paid rider wanted a share. Four saucers at home have become a way of trying out the arithmetic before the next shift.",
    "Straight chestnut hair with a centre part and prominent ears.",
    "Olive jacket with a carefully matched patch.",
    ["Four saucers","Wooden counters","Delivery docket"],
    "A round family table faces a shared study ledge. Use pale wood and green stoneware, with folding chairs for visiting cooks.",
    "Mon–Fri 09:40 leave for Ferris, 10:00–18:00 counter with lunch at 14:00, home 18:20. Sat 08:00 walk near the port.",
    "Slides a saucer towards the last person to speak.",
    "When a rider arrives late, leaves the counters untouched until everyone is seated.",
    "Tom asks who should get the tip for a walk in the rain.");

  flat("102-4A", ["AH-R0249","Fiona Mann",40,"Event planner","the neighborhood around Market Flats","The bitter orange","stories/residents/02/10-the-bitter-orange.md#ah-r0249"],
    1, "Fiona draws and tests event packaging at home.",
    "The end slice",
    "Fiona paid for a kitchen course making favours for weddings that went on without her. She cannot eat the memorial sandwich at Ferris, but she can make sure the wrapper holds.",
    "Close crop, straight nose and deep-set eyes.",
    "Tan jacket, cracked leather watch strap.",
    ["Waxed paper samples","Grease pencil","Wedding favour punch"],
    "A tilted drawing board faces Studio Boulevard. Keep a tray of sample folds beside a small tiled testing slab.",
    "Tue–Sat 08:30–11:30 sketch at home, noon leave for venues, 13:00–17:00 setup, home 18:00. Wed collect an end slice at Ferris.",
    "Counts each fold against a finger.",
    "If grease reaches the outer paper, redraws the corner with a longer overlap.",
    "Jules has saved just enough change for the final test.");

  // 104 · Juniper Tailor

  flat("104-1A", ["AH-R0554","Ashley Byrd",47,"Garment fitter","the neighborhood around Market Flats","The fitting mirror","stories/residents/04/11-the-fitting-mirror.md#ah-r0554"],
    1, "Ashley tests patterns between fittings.",
    "A seated hem",
    "Ashley pinned a skirt at Verve while the client sat down. The fitting took half the time. Back upstairs the old standing pattern has a curious new bend in it.",
    "Short uneven waves, notch in the left brow.",
    "Grey fisher’s sweater with a neat patch.",
    ["Curved paper pattern","Low measuring stick","Chalk in a tin"],
    "Leave one side of the cutting table open for a seated fitting. Put a mirror at seated eye height.",
    "Tue–Sat 08:40 downstairs, 09:00–16:00 Juniper fittings, home 16:20. Fri 17:00 visit the fountain musicians.",
    "Crouches to compare the hem with the chair edge.",
    "If a client tires, moves the mirror before asking them to turn.",
    "Nadia is bringing a stool of a different height.");

  flat("104-2A", ["AH-R0157","Jody Baker",49,"Women's refuge volunteer","the neighborhood around Market Flats","Hem by hem","stories/residents/02/01-hem-by-hem.md#ah-r0157"],
    1, "Jody has a spare room for a guest.",
    "The little pocket",
    "In a wedding dress Jody found enough bus fare to leave the ceremony. Every sewing kit assembled upstairs now has room for a small envelope.",
    "Close dark curls and a deep smile crease.",
    "Sand linen shirt and a clipped shopping list.",
    ["Fabric envelopes","Bus tickets","Wedding cloth remnants"],
    "A narrow sewing nook sits behind a linen curtain. Put a single guest bed opposite a shelf of clean cotton.",
    "Tue–Fri 08:15 leave for the refuge, 09:00–14:00 volunteer work, home 15:00. Mon 11:00 collect an end slice from Ferris.",
    "Folds a napkin twice before tracing the pocket.",
    "If the wearer asks to keep it secret, offers the finished dress in private.",
    "Marco has brought just enough cloth for a matching tie.");

  flat("104-3A", ["AH-R0552","Merritt Levi",48,"Shop fitter","the neighborhood around Market Flats","The fitting mirror","stories/residents/04/11-the-fitting-mirror.md#ah-r0552"],
    1, "Merritt borrows the worktable to repair shop fittings.",
    "Paid in full",
    "The standing mirror took months to pay off. Merritt keeps the last receipt in a torn pink envelope beside the bearing that lets it roll between Juniper and Verve.",
    "Long plait, broad nose and one cheek dimple.",
    "Mustard overshirt with a darker replacement button.",
    ["Pink receipt envelope","Spare bearing","Felt runner"],
    "Lay a removable felt runner over the dressmaker’s table. Shallow numbered drawers keep small parts out of the bedding.",
    "Mon–Fri 07:30 leave for shop installations, 08:00–16:00 site work, home 16:40. Wed 07:00 doughnut window.",
    "Looks at a visitor’s grip before taking the weight.",
    "When a wheel sticks, asks the fitter to stop moving the mirror.",
    "Daryl has found a second receipt in the parts box.");

  flat("104-4A", ["AH-R1458","Kai Berry",44,"Shop cleaner","the neighborhood around Market Flats","An ordinary mirror","stories/residents/10/11-an-ordinary-mirror.md#ah-r1458"],
    1, "Kai keeps an extra bedroom ready for family visits.",
    "Before the first fitting",
    "A widow wanted another look in Juniper’s old mirror. Kai offered the hour before the customers came. A small grey patch survives every cleaning and is now marked on tracing paper.",
    "Chestnut hair parted centrally, heavy brows.",
    "Blue checked shirt with one cuff folded back twice.",
    ["Tracing of a silvered patch","Folded cloths","Early alarm"],
    "A long window seat holds a stack of clean cloths under a lift-up lid. A thin linen blind softens dawn glare.",
    "Tue–Sat 06:20 leave for Juniper, 06:40–09:00 mirrors, 09:30–13:00 other shops, home 13:30. Sun visit the Coastal Barber board.",
    "Nods before asking a visitor whether to lift the cloth.",
    "If the widow needs privacy, takes the cleaning basket outside.",
    "Layla wants to see the patch in first light.");

  // 106 · Maré Coffee Co. North A and south B share each landing.

  flat("106-1A", ["AH-R0129","Elin Watts",43,"School counselor","the neighborhood around Market Flats","The borrowed bass","stories/residents/01/13-the-borrowed-bass.md#ah-r0129"],
    1, "Elin breakfasts at the short counter.",
    "The last slice",
    "Elin used to give away the last slice of cake to prove she could. When a pupil offered to miss an audition to make things right, she recognised the bargain.",
    "Short swept-back black hair and sharp cheekbones.",
    "Moss cardigan with reading glasses in a cloth sleeve.",
    ["Music programme","Cake tin","Card with a rehearsal time"],
    "A maple breakfast counter has one stool. Keep a hook beneath it for the school satchel and a ledge for sheet music.",
    "Mon–Fri 07:10 walk to school, 08:00–15:30 counselling, home 16:15. Thu 16:00 stop at Maré. Sun bake.",
    "Gathers both sleeves before settling to listen.",
    "If a pupil gives up a place, asks what else might put things right.",
    "There is a seat left at the audition and a piece of cake in the tin.");

  flat("106-1B", [null,"Faris Nouri",35,"Coffee roaster",null,null,null],
    3, "Faris, partner Eda Nouri and son Sami Nouri.",
    "The quiet grinder",
    "Faris brought a hand grinder home from a closing hotel. Sami timed it against the café downstairs. The hand grinder lost every race until Eda gave points for quiet.",
    "Narrow beard, deep laugh lines.",
    "Teal apron with a flax loop.",
    ["Hand grinder","Child’s scorecard","Brass hotel spoon"],
    "A tiled breakfast ledge faces Foundry. Cork pads under the grinder protect the shared wall and the child’s room.",
    "Tue–Sat 05:50 leave while Eda covers breakfast, 06:10–13:30 roast and supply Maré, home 14:00. Sun family tasting.",
    "Turns the handle to the beat of a foot tap.",
    "When a neighbour is sleeping, takes the grinder to the far counter.",
    "Sami has introduced a penalty for spilling beans.");

  flat("106-2A", ["AH-R0343","Graham Jackson",69,"Widowed delivery driver","the neighborhood around Market Flats","Rent in a biscuit tin","stories/residents/03/05-rent-in-a-biscuit-tin.md#ah-r0343"],
    1, "Graham sorts old correspondence alone.",
    "Please return the envelope",
    "The rent money inside the biscuit tin mattered less to Graham than the handwriting outside. His late wife had ordered that stationery specially. A clear sleeve now waits on the desk.",
    "Long silver braid and an uneven smile.",
    "Navy raincoat and a fast brass watch.",
    ["Biscuit tin","Clear letter sleeve","Unused rent stationery"],
    "Place a narrow walnut desk beside the window with a shallow drawer beneath its leather top.",
    "Mon–Thu 07:00 depart for deliveries, 08:00–14:00 route, home 15:00. Wed 16:00 watch the boats at Breakwater Way.",
    "Looks down before asking for the paper back.",
    "If someone unfolds the fragile flap, offers the sleeve to hold it flat.",
    "Ramona can date the tin from a mark underneath.");

  flat("106-2B", [null,"Cora Tam",47,"Cello repairer",null,null,null],
    2, "Cora and partner Marin Tam use the music room together.",
    "The wolf note",
    "Cora spent a week chasing a buzz in a customer’s cello. Marin found the culprit in the flat. A loose brass latch sang along with the low notes.",
    "Silver bob, strong eyebrows.",
    "Soft black apron over a plum shirt.",
    ["Old brass latch","Cello cradle","Tuning fork"],
    "A woven rug anchors the music room. Pad the cabinet catches and leave bow space on both sides of a low chair.",
    "Mon–Fri 08:15 walk to the workshop, 09:00–16:30 repairs, home 17:10. Sat 11:00 duet practice.",
    "Tilts one ear towards the cabinet as a note fades.",
    "At the first knock from next door, switches to silent bridge work.",
    "Marin thinks the new latch is in a different key.");

  flat("106-3A", ["AH-R1005","Leah Smith",42,"Regular client and hospital cook","the neighborhood around Market Flats","The salon on strike","stories/residents/07/11-the-salon-on-strike.md#ah-r1005"],
    1, "Leah keeps a small reading table.",
    "The cost of an evening",
    "Leah thought a free manicure settled the matter of a late promotional shift. Then a technician asked who would mind the children. The calculation beside the reading lamp runs past midnight.",
    "Short dark curls and freckles.",
    "Grey sweater with a repaired copper clasp.",
    ["Babysitting estimate","Salon leaflet","Kitchen shift card"],
    "A task lamp pools light on a round reading table. A copper clip holds the current week’s rota.",
    "Sun–Thu 05:30 leave for hospital kitchen, 06:15–14:00 cook, home 15:00. Fri 11:00 visit Ferry Street Rooms.",
    "Takes a breath before offering an opinion.",
    "If the technician declines the evening, crosses out the offer without asking twice.",
    "Sadie has brought a sitter’s rate for the last bus home.");

  flat("106-3B", [null,"Joelle Pryce",33,"Pool attendant",null,null,null],
    3, "Joelle, partner Dion Pryce and daughter Etta Pryce.",
    "The dry swimming lesson",
    "Joelle missed Etta’s first swim while covering a shift. Etta recreated the whole length of the pool between the sofa and the bookcase with two lengths of ribbon.",
    "Sun-lightened curls and a broad nose.",
    "Red pool jacket over a white polo.",
    ["Two blue ribbons","Foam kickboard","First lesson certificate"],
    "A washable mat marks the play corner. Store ribbons in a low basket and leave the path to both bedrooms open.",
    "Wed–Sun 06:30 leave after handover to Dion, 07:15–14:30 pool shift, home 15:10. Mon 10:00 family swim.",
    "Counts strokes silently with a raised thumb.",
    "When Etta tires, rolls the ribbon back to shorten the pool.",
    "The toy bear has requested a turn in the shallow end.");

  flat("106-4A", [null,"Quin Raval",26,"Crossword setter",null,null,null],
    1, "Quin writes alone and trials clues downstairs.",
    "Six letters across",
    "Quin’s first printed crossword had two possible answers. The angry letters were more entertaining than the puzzle. A shoebox now holds every good alternative.",
    "Short auburn coils and one raised eyebrow.",
    "Thick cream knit and rolled chinos.",
    ["Shoebox of letters","Grid pad","Green pencil stubs"],
    "A slim red writing desk sits beyond the galley splashback. Mount the current grid low enough to annotate from a stool.",
    "Mon–Thu 08:00–12:00 write, 12:15 Maré lunch, 13:00–16:00 revisions at home. Sat 10:00 try clues downstairs.",
    "Taps a pencil once per letter.",
    "When two answers fit, changes a crossing clue and tests both again.",
    "A regular has filled the whole grid in shop names.");

  flat("106-4B", ["AH-R0054","Gita Moss",57,"Flower seller","the neighborhood around Market Flats","Window seven","stories/residents/01/06-window-seven.md#ah-r0054"],
    1, "Gita sets out tomorrow’s flowers in the lounge.",
    "A clear view",
    "Gita delivered yellow roses to the wrong hospital bed once. The woman asked to keep them. Now every arrangement gets a trial beside a chair to see what a person lying down can still see.",
    "Blunt hair below the ears, deep cheek dimple.",
    "Blue checked shirt with a repair in little blue crosses.",
    ["Low yellow vase","Rose paper","Handwritten bed cards"],
    "Keep the corner lounge open and bright with a waterproof flower bench beside the window and a reclining chair opposite.",
    "Mon–Fri 05:20 leave for flower market, 06:00–13:00 sales and deliveries, home 14:00. Thu stop at Ferris. Sat trim stems at home.",
    "Squares the wrapping paper and waits for eye contact at the door.",
    "If the flowers obscure a view, divides them between two short jars.",
    "Anwar is arriving with toast and needs half the bedside table.");

  flat("106-5A", ["AH-R0357","Charlotte Hsu",32,"Shop window artist","the neighborhood around Market Flats","The hospital radio","stories/residents/03/06-the-hospital-radio.md#ah-r0357"],
    1, "Charlotte paints window studies from the top floor.",
    "The pink tuning mark",
    "As a child Charlotte painted a dot on a hospital radio so Mum could find the station. Today a shop window needs the same pink, and the surviving photographs disagree.",
    "Short sandy hair and a widow’s peak.",
    "Red windbreaker mended in blue crosses.",
    ["Radio photograph","Pink paint chips","Small easel"],
    "Angle the easel across the window to avoid reflections. Use a white sample shelf and a washable drop cloth.",
    "Mon–Fri 08:00–10:00 draw at home, 10:30–17:00 shop displays, home 17:45. Fri 17:30 Maré stop. Sun colour trials.",
    "Holds a paint chip at arm’s length before speaking.",
    "When the light turns amber, waits for morning to choose.",
    "Mum recognises the radio from the smudge alone.");

  flat("106-5B", [null,"Vera Adeyemi",54,"Weather observer",null,null,null],
    2, "Vera and adult son Joel Adeyemi keep separate rooms.",
    "A cloud with two names",
    "Vera’s first weather report came from a window with a view of one chimney. Years later Joel drew the same plume as a departing train. Both sketches now hang above the highest sill on Foundry.",
    "Grey twists and a deep brow crease.",
    "Ochre shell jacket and blue wool socks.",
    ["Cloud diary","Train sketch","Pocket anemometer"],
    "Frame the roofline with a low observation bench. Keep two pencil drawers below the sill and separate desks in the bedrooms.",
    "Tue–Sat 05:45 leave for the coastal station, 06:30–14:00 observations, home 15:00. Sun 08:00 compare sketches with Joel.",
    "Checks the roofline through a frame made of two hands.",
    "When fog hides every chimney, writes down the first sound instead.",
    "Joel has drawn the café steam as the start of a storm.");

  const occupants = houses.reduce((sum, house) => sum + house.occupants, 0);
  const rosterCount = houses.filter(h => h.personId).length;
  return {
    title: 'Upstairs on Verve Street',
    scope: 'Proposed homes, objects and routines. Existing portraits retain their recorded homes. No actors or models are created.',
    houses, byId: Object.fromEntries(houses.map(h => [h.id, h])),
    occupants, rosterCount, proposedCount: occupants - rosterCount, modelsCreated: 0
  };
})();
