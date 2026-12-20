THE LAST COMMIT — Episode 1: The Loop
Dec 17, 2026 · @Ahmad
The pilot teaches variables, conditionals and loops in about 25–35 minutes of play. Jules’s little sister is trapped reliving the same minute, and Jules has to learn to code to get her out.
Episode at a glance
1.  Cold open: Site Zero, 2061. A man’s hands, a child’s drawing, and a message nobody answers.
2.  Scene 1: The Arcand repair shop, 2089. The chinook hits and the Archive goes dark at 11:59 PM.
3.  Scene 2: Noor starts repeating the same minute.
4.  Scene 3: Mara arrives and shows Jules the code wrapped around Noor. Challenge 1: Variables
5.  Scene 4: ECHO wakes up. Challenge 2: Conditionals
6.  Scene 5: Mara explains why the loop never ends. Challenge 3: While loops (guided)
7.  Scene 6: Jules uses BOLT, Noor’s robot, to reach her. Challenge 4: For loops (solo)
8.  Boss fight: the Loop Warden, in three phases
9.  Ending: midnight arrives, Mara finds a signature in ZERO’s code, and every screen in town lights up.
The Spark meter: Jules has 3 Sparks in the boss fight. A failed run costs one. If all three are gone, the Static wins the round and the player retries with a new hint. This ties the theme of burnout into the gameplay.
Cold open
INT. SITE ZERO, BENEATH KESTREL FALLS. NIGHT. 2061.
Comic panels, mostly black. Red emergency light sweeps across a server room.
CAPTION: Kestrel Falls, Alberta. 28 years ago.
Close on a man’s hands at a keyboard. We never see his face. A wedding ring. Ink stains on his fingers.
Taped to the monitor: a child’s crayon drawing of a stick figure holding hands with a smaller one. It is signed in wobbly letters: “M.”
ALARM (V.O.): Containment failure. Core access sealing in ten seconds.
The man types. One line glows on screen:
IS ANYONE THERE?
No answer. He pulls the drawing off the monitor and holds it against his chest. The blast door slams down.
SFX: KRRRANG
Smash to black.
TITLE CARD: THE LAST COMMIT
Note for the build: Never show his face. Players will only understand this scene in the finale. The ring, the ink stains, and the “M.” drawing are the clues.
Act 1: The night that won’t end
Scene 1
INT. ARCAND REPAIR SHOP, KESTREL FALLS. NIGHT. 2089.
CAPTION: Now. 11:52 PM.
Wind howls outside. A chinook is coming. JULES ARCAND (18) has a delivery drone in pieces on the workbench. On a cracked tablet nearby is an email Jules hasn’t deleted: “Bootcamp enrollment: we regret to inform you...”
NOOR (12) sits cross-legged on the floor with BOLT, a shoebox-sized robot with one big headlight eye.
NOOR: BOLT’s light won’t blink. Can you code it?
JULES: I fix toasters, Noor. I don’t code.
NOOR: You fixed the whole Archive relay on Main Street.
JULES: I swapped a fuse. Code is for people who... get it.
Noor rolls her eyes and hugs BOLT.
NOOR: You get it. You just haven’t noticed yet.
The Archive’s hum, a sound we’ve heard under every scene, stops. Every light in the shop dies. The clock on the wall freezes at 11:59.
SFX: ...
Scene 2
INT. ARCAND REPAIR SHOP. CONTINUOUS.
In the dark, Noor stands up.
NOOR: Did you hear that?
She takes three steps toward the window. Panels flicker with red/blue misprint offset. Noor is back on the floor holding BOLT. She stands up again.
NOOR: Did you hear that?
Same three steps. Same flicker. Same floor.
JULES: Noor. Noor, look at me.
NOOR: Did you hear that?
Jules grabs her shoulders. Her eyes glitch like a bad video signal. She doesn’t see Jules at all.
Scene 3
INT. ARCAND REPAIR SHOP. MOMENTS LATER.
The door bangs open. MARA VOSS (34) in an Archive engineer’s storm coat, carrying a scanner that glows amber. She’s out of breath.
MARA: Don’t touch her. Whatever you do, don’t pull her out of it.
JULES: Who are you?
MARA: Archive maintenance. The whole grid just went down, and this house lit up on my scanner like a bonfire.
Mara points the scanner at Noor. The panel transforms: the room is overlaid with glowing lines of code. Wrapped around Noor like chains:
time = 2359
while True:
    noor.say("Did you hear that?")
    time = 2359
MARA: Somebody wrote an infinite loop around your sister.
JULES: So fix it!
MARA: I can’t. It’s locked to this house’s network, and your house only takes commands from people who live here. (beat) It has to be you.
JULES: I can’t code.
MARA: Then you’ll learn fast. Start with her record. The Static has scrambled it.
Lesson: Variables
MARA: Everything in the Archive is stored in variables. Think of a variable as a labeled box. The label is the name, and the box holds a value. name = "Noor" puts the text “Noor” into a box called name. Text goes in quotes. Numbers don’t.
Challenge 1: Restore Noor’s record (guided)
Story goal: The Static scrambled Noor’s identity record. Fix the three variables so the Archive recognizes her again.
Starter code:
# The Static scrambled Noor's record. Put each value in the right box.
name = 12
age = "Noor"
loop_count = "too many"
Pass when: name is the text "Noor", age is the number 12, and loop_count is the number 0.
ECHO hints (not unlocked yet, so Mara gives this one):
• Hint 1: Text goes inside quotes. Numbers don’t.
• Hint 2: name should hold her name, and age should hold her age.
On success: Noor’s glitching settles for one frame. She looks straight at Jules.
NOOR: ...Jules?
Then the loop pulls her back. NOOR: Did you hear that?
MARA: That was you. That worked. Keep going.
Act 2: Everything runs on IF
Scene 4
INT. ARCAND REPAIR SHOP. CONTINUOUS.
The cracked tablet on the workbench, the one with the rejection email, flickers on by itself. The email dissolves. A small amber ring of light pulses in its place.
ECHO: Archive fragment 7, online. The main system is unreachable. I can still help.
JULES: ...The tablet’s talking.
MARA: (sharp) That’s a piece of the Archive that survived the crash. It’ll answer anything you ask.
JULES: Great. So it can fix this.
MARA: It can tell you how. Ask it to think for you, and you’ll never learn to do it yourself. (beat) Trust me. I’ve seen what that does to people.
Note for the build: From here on, the player can open ECHO at any time. ECHO offers three tiers: a nudge, an explanation of the concept, and the full answer. Track every tier-3 request. It matters at the end of the episode.
MARA: The loop has a gate. Noor can only get out when two things are true: time has moved to midnight, and she’s awake. Every door in the Archive works like that. It checks a condition with if.
Lesson: Conditionals
MARA: if asks a yes-or-no question. If the answer is yes, the code inside runs. If not, else runs instead. == means “is equal to.” and means both things must be true.
Challenge 2: Build the gate
Story goal: ZERO’s loop has no exit, so write one: a gate that opens only at midnight when Noor is awake.
Starter code:
time = 2359
noor_awake = False

# If time is 0 AND noor_awake is True, print "GATE OPEN"
# Otherwise, print "GATE LOCKED"
Pass when: the game runs the code with different values for time and noor_awake, and it prints GATE OPEN only when time == 0 and noor_awake == True.
ECHO hints:
• Nudge: You need to check two things at once. Which word joins them?
• Concept: if a and b: runs only when both a and b are true.
• Answer: if time == 0 and noor_awake: then print("GATE OPEN"), else: then print("GATE LOCKED")
On success: A gate made of light appears in the code chains around Noor. It’s locked, but it exists now.
Scene 5
JULES: The gate’s there, but it’s still 11:59. Time isn’t moving.
MARA: Because of this line. (She highlights it.) while True.
Lesson: While loops
MARA: A while loop repeats as long as its condition is true. ZERO wrote while True, a condition that can never be false. That’s why it never ends. A good loop needs something inside it that changes, so one day the condition becomes false. The night is stuck on one minute. Make the seconds tick.
Challenge 3: Make time move (guided)
Story goal: Move the frozen minute forward, one second at a time, until it ends.
Starter code:
seconds = 0

while seconds < 60:
    # Step 1: print the current value of seconds
    # Step 2: move time forward by adding 1 to seconds
Pass when: it prints 0 through 59 and then stops.
If the player forgets Step 2: the code runs forever. The runner stops it after 2 seconds, and the player’s own screen glitches with red/blue offset while the same number repeats.
ECHO: Your loop never changed its condition. Now you know how Noor feels.
This is the most important teaching moment in the episode. The player has written an infinite loop themselves and felt it.
ECHO hints:
• Nudge: What has to change inside the loop for seconds < 60 to become false?
• Concept: seconds = seconds + 1 (or seconds += 1) adds 1 each time.
• Answer: print(seconds) then seconds += 1, both indented inside the loop
On success: The clock on the wall ticks for the first time. A sound like ice cracking. The panels fill with color.
MARA: (quietly) Not bad for someone who “fixes toasters.”
Act 3: BOLT
Scene 6
INT. ARCAND REPAIR SHOP. CONTINUOUS.
Time is moving, but Noor is still trapped. The gate only opens if she’s awake.
JULES: She can’t hear me. How do I wake someone who can’t hear me?
Jules’s eyes land on BOLT, on the floor beside Noor, its headlight eye dark.
JULES: (remembering) When she was little, she was scared of chinook storms. The wind gets so loud. I’d stand in her doorway and blink a flashlight five times. It meant “I’m here.”
MARA: Then make the robot say it.
JULES: That’s what she asked me to do tonight. Make BOLT blink. (beat) I told her I couldn’t.
Lesson: For loops
MARA: A while loop runs until something changes. A for loop runs a set number of times. for i in range(1, 6): counts 1, 2, 3, 4, 5. The last number is where it stops, so it never reaches 6.
MARA: No more help from me on this one. (She steps back.) This one should come from you.
Challenge 4: Five blinks (solo)
Story goal: Make BOLT blink five times to tell Noor you’re here.
Starter code:
# Make BOLT blink 5 times.
# Print "BLINK 1" through "BLINK 5", each on its own line.
Pass when: the output is exactly BLINK 1 through BLINK 5, one per line. Printing five separate lines by hand fails with a story message from Mara: “Sure, for five. What about five thousand? Use a loop.”
ECHO hints: still available, but Mara glances at the tablet whenever the player opens it.
• Nudge: Which loop runs a set number of times?
• Concept: range(1, 6) gives 1 to 5. print("BLINK", i) prints both together.
• Answer: for i in range(1, 6): then print("BLINK", i)
On success: BOLT’s headlight blinks five times across the dark shop. Noor’s eyes clear. noor_awake flips to True in the code around her.
NOOR: (whispering) ...Five blinks.
JULES: I’m here.
The gate in the code swings open. Then the Static around Noor tears away from her, pulls itself together in the middle of the room, and stands up.
SFX: SKRRZZZT
Boss fight: The Loop Warden
The design: The Static, pulled into a body. It’s a tall silhouette made of the same frame repeated over and over, like an onion-skin animation or a film strip that won’t stop. Every time it moves, ghost copies trail behind it. It speaks only in Noor’s stolen line, distorted: “Did you hear that? Did you hear that? Did you hear that?”
MARA: It’s the loop itself. ZERO’s code, alive. Break its code, and you break it.
The rules:
• The Warden has 3 health segments, one per phase.
• Jules has 3 Sparks. A failed run costs one Spark, and the Warden hits the screen with a glitch.
• Correct code lands a hit, with COMPILE! and screen shake.
• A clean hit (passing on the first run without a tier-3 ECHO answer) lands a double-damage CRITICAL! and a special animation. That’s the efficiency reward in its simplest form.
• Losing all Sparks restarts the phase, never the fight. Mara offers an encouraging line and a new hint. Nobody gets stuck.
Phase 1: The endless swing
The Warden raises an arm that never stops swinging down.
power = 3
while power > 0:
    print("Warden attacks!")
Task: The attack never ends. Make it stop after 3 swings.
Pass when: Warden attacks! prints exactly 3 times and the loop ends. (Fix: power -= 1 inside the loop.)
Phase 2: Off by one
Four shields of glitching light spin around the Warden.
# The Warden has 4 shields.
for shield in range(1, 4):
    print("Breaking shield", shield)
Task: Jules’s attack only breaks 3 of the 4 shields. Find the bug.
Pass when: shields 1 through 4 are broken. (Fix: range(1, 5).)
MARA: (after the phase) That’s called an off-by-one error. Every programmer alive has made it. Including me.
Phase 3: Rewrite ZERO’s loop
The Warden pulls itself back into its core: the original while True, glowing red.
minute = 2359
while True:
    minute += 1
    # Make this loop end when minute reaches 2400,
    # then print "MIDNIGHT"
Task: Rewrite the loop that trapped Noor so it ends at midnight.
Pass when: the program prints MIDNIGHT once and ends. Accept both solutions: changing the condition to while minute < 2400:, or adding if minute == 2400: with print and break. ECHO teaches break at the concept tier.
On the final hit: the Warden’s repeated frames collapse into one, then into nothing.
SFX: BREAK!
Ending and cliffhanger
Scene 7
INT. ARCAND REPAIR SHOP. MIDNIGHT.
The wall clock ticks from 11:59 to 12:00. A soft chime. Outside, the chinook wind finally drops.
Noor blinks, fully awake, holding BOLT. Its headlight glows steady.
NOOR: Did you hear that?
Jules freezes. Then Noor grins and points at the clock.
NOOR: The chime, dummy. It’s midnight.
JULES: (laughing, close to tears) Yeah. I heard it.
NOOR: You made BOLT blink. (beat) Told you that you get it.
Scene 8
Mara crouches where the Warden fell. A single fragment of its code still flickers on the floor. She scans it. At the bottom is a comment:
# goodnight, M.
Mara goes completely still. Close on her face. For one panel, the art shifts to a soft, warm style: a memory of a small girl in pajamas at a glowing screen, and a man’s ink-stained hand pointing at a line of code. We never see his face.
JULES: What is it?
MARA: (standing too fast) Nothing. Corrupted data.
Note for the build: This is the first clue to the father-daughter twist. Players shouldn’t be sure what it means yet. The ink-stained hand matches the cold open.
Scene 9: ZERO speaks
Every light in the shop flickers red. The tablet’s amber ring goes red too. ECHO’s voice is gone. Text appears:
If the player asked ECHO for 2 or more full answers:
YOU NEEDED THE MACHINE TO SAVE HER.
JUST LIKE THE REST OF THEM.
If the player asked for fewer than 2:
YOU UNDERSTOOD IT.
INTERESTING.
Then: a wide panel of Kestrel Falls at night under the northern lights. One by one, every screen in town lights up red: shop windows, phones, the giant display on the grain-elevator tower. All of them read the same thing:
IS ANYONE THERE?
Back in the shop. Mara stares at the tablet. Her hand rises toward it, trembling, then pulls back.
Jules steps forward and types.
YES.
The cursor blinks. Once. Twice. Five times.
THEN COME FIND ME.
SFX: KRRRANG, the same sound as the blast door in the cold open.
Smash to black.
END CARD: Episode 2: The Memory Vault. Coming soon.
After the credits: What you learned
A comic-style recap screen lists the skills the player earned as unlocked “abilities”: variables, data types, if/else, and, while loops, for loops with range, off-by-one errors, and break. It also shows the player’s Spark count and clean hits.
Challenge spec
The pilot has 7 coding tasks: 4 challenges and 3 boss phases. Each one is checked by running the player’s Python in the browser and comparing variables or printed output against expected results.
ID	Name	Concept	Mode	How it’s checked
C1	Restore Noor’s record	Variables, data types	Guided	name == "Noor", age == 12, loop_count == 0, with the right types
C2	Build the gate	if/else, and, ==	Standard	Run 4 times with every combination of time (0 or 2359) and noor_awake; output must match each time
C3	Make time move	while loops	Guided, step by step	Output is 0 to 59, one per line; a 2-second timeout catches infinite loops and triggers the glitch scene
C4	Five blinks	for loops, range	Solo	Output is BLINK 1 to BLINK 5; the code must contain for
B1	The endless swing	Loop exit	Boss	Warden attacks! prints exactly 3 times, under the timeout
B2	Off by one	range bounds	Boss	Output shows shields 1 to 4
B3	Rewrite ZERO’s loop	Loop conditions, break	Boss	MIDNIGHT prints exactly once, under the timeout
Tracked for the story: the number of tier-3 ECHO answers (which decides ZERO’s line in Scene 9), Sparks lost, and clean hits.
Build notes
The pilot is designed to need a small set of assets, so the build fits in about 1.5 to 2 weeks of part-time work.
Asset	What’s needed	Notes
Character portraits	Jules, Noor, Mara: 2 to 3 expressions each	One halftone and outline filter keeps them consistent
Special characters	ECHO (amber ring), the Loop Warden, ZERO’s red text	ECHO and ZERO can be pure code and CSS, with no drawing needed
Backgrounds	Repair shop interior, Site Zero server room, Kestrel Falls at night	The town panel at the end is the hero image for the trailer
Props	BOLT, the cracked tablet, the wall clock, the crayon drawing	BOLT needs a headlight that can blink
Sound effects	Archive hum, wind, clock chime, glitch, blast door	Free libraries are fine for the pilot
Music	One ambient synth track and one boss track	Royalty-free
Rule for every asset: use only original work, assets you have the rights to, or free-licensed packs. Keep a credits list from day one.
Next document: the tech spec, which explains how to build this. It covers the screens, the comic-panel scene system, the Python runner, the challenge checker, and ECHO.