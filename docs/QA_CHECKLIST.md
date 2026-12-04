# FARTU MASTI — QA checklist (50 scenarios)

Status values: NOT RUN / PASS / FAIL / BLOCKED. Do not mark a scenario PASS without observing its result.

## Voice chat — 20 scenarios

1. NOT RUN — Enable the microphone in Telegram iOS after granting permission.
2. NOT RUN — Deny microphone permission and verify a clear, non-crashing error.
3. NOT RUN — Re-enable microphone after permission has been granted in iOS Settings.
4. NOT RUN — Verify the local microphone track is live after activation.
5. NOT RUN — Verify the microphone track stops after deactivation.
6. NOT RUN — Verify remote audio is heard by a second player at the same table.
7. NOT RUN — Verify both players can hear each other simultaneously.
8. NOT RUN — Verify a third player joining an active voice room receives a connection.
9. NOT RUN — Verify joining a table after voice has already been enabled creates the required peer connection.
10. NOT RUN — Verify leaving the table closes peer connections and stops local tracks.
11. NOT RUN — Verify a temporarily disconnected player can reconnect without restarting the app.
12. NOT RUN — Verify delayed ICE candidates are applied after remote description is set.
13. NOT RUN — Verify ICE candidates from an old session are not applied to a new session.
14. NOT RUN — Verify duplicate/overlapping signal polls do not process the same batch concurrently.
15. NOT RUN — Verify stale signals are skipped and the polling cursor continues advancing.
16. NOT RUN — Verify signaling requests return visible diagnostic errors on HTTP failure.
17. NOT RUN — Verify remote audio playback is resumed after a user gesture when iOS blocks autoplay.
18. NOT RUN — Verify voice works with screen locked/unlocked where Telegram iOS permits it.
19. NOT RUN — Verify voice works on Wi-Fi and mobile data, including restrictive NAT networks.
20. NOT RUN — Verify voice works in a full 6-player table and remains stable for 10 minutes.

## Game and account regression — 30 scenarios

21. NOT RUN — Telegram WebApp authentication loads the correct Telegram account.
22. NOT RUN — Refresh/reopen preserves the same player identity and nickname.
23. NOT RUN — Existing balance remains unchanged after reload.
24. NOT RUN — Existing inventory remains unchanged after reload.
25. NOT RUN — Create a public table with the minimum 50 ₽ virtual stake.
26. NOT RUN — Reject a table stake below the configured minimum.
27. NOT RUN — Reject a stake above the player's available virtual balance.
28. NOT RUN — Create a private table and generate a four-digit access code.
29. NOT RUN — Join a private table with the correct code.
30. NOT RUN — Reject an incorrect private-table code without corrupting the lobby.
31. NOT RUN — Join a public table from a second Telegram account.
32. NOT RUN — Verify 2-player table setup and initial deal.
33. NOT RUN — Verify 3–6 player seating and that a seventh player cannot join.
34. NOT RUN — Verify 24-card deck setup.
35. NOT RUN — Verify 36-card deck setup.
36. NOT RUN — Verify 52-card deck setup.
37. NOT RUN — Verify initial deal gives six cards to each player.
38. NOT RUN — Verify attacker and defender roles are assigned consistently.
39. NOT RUN — Verify a legal attack card is accepted and synchronized to all players.
40. NOT RUN — Verify an illegal attack card is rejected.
41. NOT RUN — Verify legal cover of an attacking card.
42. NOT RUN — Verify an illegal cover is rejected.
43. NOT RUN — Verify throw-in cards are accepted only when their rank is present on the table.
44. NOT RUN — Verify defender can take the cards and receives all cards from the attack.
45. NOT RUN — Verify a successful beat clears the table and advances the turn correctly.
46. NOT RUN — Verify draw order and hand replenishment while the stock remains.
47. NOT RUN — Verify the final stock card and trump suit are handled correctly.
48. NOT RUN — Verify turn timeout warning and timeout resolution.
49. NOT RUN — Verify surrender confirmation and correct virtual result without changing account balance.
50. NOT RUN — Verify game completion, win/loss result, statistics and match history agree for all players.

## Execution notes

- The source-code review and automated build are separate from live device testing.
- Voice scenarios require at least two real Telegram accounts/devices; some require three or six.
- Network/NAT, iOS microphone permission, and audio playback cannot be certified by a source-code inspection alone.
- Keep production `main` unchanged until the preview build and all required live tests have been reviewed.
