# Samsung remote compatibility test

This temporary widget checks whether a background service can observe running app contexts through Tizen and whether the foreground or hidden test page receives the red key. It does not claim Home, record arbitrary keys, or run at boot.

Copy this directory into a disposable staging folder alongside the widget icon. Replace BRIDGE_URL in the staged JavaScript with a local test receiver URL. The receiver should accept GET /home-test/<flag> from the test TV and return an empty JSON object. Sign the widget separately as OmHomeTest.Check. On older firmware use a filename without spaces.

Press Red while the test is visible. Press Select (the center square) to request Netflix. If the test stays on screen, use the PC to launch OmarchyTV and select Netflix there. Press Red again, then Home. Leave Smart Hub visible for ten seconds before returning.

The four context bits indicate a matching Smart Hub or launcher ID, store ID, Netflix ID and TV viewer ID, in that order. Matching is heuristic. A running app can be in the background. A launch callback alone does not establish foreground visibility. A missing heartbeat makes a negative result inconclusive. The service stops after 240 timer ticks at 750 ms each. Remove OmHomeTest after testing.
