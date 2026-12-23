# Use case: tell every session something, then close this one

Ana has four Claude Code sessions on one repo and a cloud session working on the docs. She's in
a fifth session and is about to leave for the day.

1. She types `/all "wrap up: commit your work as WIP and write your status line"`.
2. The skill calls `ListAgents` and sends the message word for word to every row in one parallel
   batch: the four local sessions and the cloud session. It skips its own row, and doesn't wait
   for replies, since the cloud session can't reply.
3. It prints `Sent to 5: ...`, listing any send that failed and why.
4. It runs `scripts/quit.mjs`. The script walks up from its own process to the first ancestor
   that is Claude Code. That is this session's `claude` process, never another session's. A
   detached helper ends it 3 seconds later, after the turn's last line, `Closing this session.`
5. Ana's terminal is back at her shell prompt. The other sessions carry on with the message.

It works the same whether the skill was copied in or linked with `install.mjs --link`.

If she types `/all` with no message, she gets the usage line and the session stays open. If no
message reached anyone, the session also stays open. If the script can't find this session's
process, it closes nothing and tells her to type `/exit`.

## At a set time

Ana's usage limit resets at 5:30 in the morning. She wants every session to pick up again then,
without her there.

1. At 11pm she types `/all --at 5:30 continue`.
2. The skill runs `scripts/at.mjs 5:30`. 5:30 has already passed today, so the script picks
   tomorrow and prints `cron: 30 5 10 11 *` and `when: Tue, Nov 10, 5:30 AM EST`. It reads `5:30`,
   `17:30`, `5:30am` and `7 pm`. A time like `25:00` or `soon` gets an error line, and nothing is
   scheduled.
3. It schedules a one-time job in this session with that expression. A scheduled prompt can't
   start `/all` itself, so the job's prompt says the owner scheduled it, points at the skill's
   send, report and close steps, and carries her message word for word.
4. It replies with the run time and the job ID. It sends nothing yet and leaves the session open.
5. At 5:30 the job fires once and is deleted. The session sends `continue` to every running
   agent, reports, and closes, the same as a direct `/all continue`.

The job lives only in this session, so closing the session before 5:30 cancels it. With no
message after the time, she gets the usage line and nothing is scheduled.

## Whatever else is running

On Windows the skill finds its session in the list of running processes. Another program there may
have an arrow, a bullet or an accented letter in its command line. The list is still read, and her
session still closes.
