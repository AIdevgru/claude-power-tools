// Use case: tests/use-cases/disk-hygiene.md
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { applyInstructionBlock, install, INSTRUCTION_BLOCKS, parseArgs as parse } from "../../scripts/install.mjs";
import { REPO } from "../../scripts/layout.mjs";

const BLOCK = INSTRUCTION_BLOCKS.find((b) => b.id === "disk-hygiene");
const BODY = readFileSync(path.join(REPO, BLOCK.file), "utf8");
const START = "<!-- claude-power-tools:disk-hygiene:start -->";
const END = "<!-- claude-power-tools:disk-hygiene:end -->";
const OFF = "<!-- claude-power-tools:disk-hygiene:off";

const parseArgs = (argv) => ({ ...parse(argv), graphifyVersion: () => "99.0.0" });
const tmp = (name) => mkdtempSync(path.join(tmpdir(), `disk-hygiene-${name}-`));
const read = (...p) => readFileSync(path.join(...p), "utf8");
const quiet = () => {};
// The text between the markers, markers included.
const blockOf = (text) => text.slice(text.indexOf(START), text.indexOf(END) + END.length);

test("an install adds the disk hygiene rules to CLAUDE.md and says how to take them out", () => {
  const dir = tmp("claude");
  const lines = [];
  const r = install(parseArgs(["--target", dir]), (l) => lines.push(l));
  const text = read(dir, "CLAUDE.md");
  assert.ok(text.startsWith(START) && text.trimEnd().endsWith(END), "a new file holds only the block");
  assert.ok(text.includes("## Disk hygiene"));
  for (const rule of ["Check free space before anything large", "scratch or temp folder", "Keep one copy of heavy things", "Remove what you made once the work is finished", "Stop what you started", "Delete only what this session or its subagents created", "Never delete through a link", "Before you end a session"]) {
    assert.ok(text.includes(rule), `the rules include "${rule}"`);
  }
  assert.deepEqual(r.instructions.map((i) => [i.id, i.change, i.backup]), [["disk-hygiene", "added", null]]);
  assert.ok(lines.some((l) => l.includes("add the disk-hygiene block") && l.includes("CLAUDE.md") && l.includes("--no-disk-hygiene")), lines.join("\n"));
});

test("the owner's own rules stay byte for byte, and the old file is backed up first", () => {
  const dir = tmp("mine");
  const mine = "# My rules\n\nAlways run the linter.\n";
  writeFileSync(path.join(dir, "CLAUDE.md"), mine);
  const r = install(parseArgs(["--target", dir]), quiet);
  const text = read(dir, "CLAUDE.md");
  assert.ok(text.startsWith(`${mine}\n${START}`), "the block comes after the owner's text, one blank line between");
  const [{ backup }] = r.instructions;
  assert.ok(backup.includes("/backups/claude-power-tools/") && backup.endsWith("/instructions/CLAUDE.md"), backup);
  assert.equal(readFileSync(backup, "utf8"), mine);
});

test("Codex's AGENTS.md gets the same block when Codex is installed, and nothing is created when it isn't", () => {
  const dir = tmp("with-codex");
  const codex = tmp("codex");
  writeFileSync(path.join(codex, "AGENTS.md"), "# Codex rules\n");
  const r = install(parseArgs(["--target", dir, "--codex-home", codex]), quiet);
  assert.deepEqual(r.instructions.map((i) => path.basename(i.file)), ["CLAUDE.md", "AGENTS.md"]);
  assert.equal(blockOf(read(codex, "AGENTS.md")), blockOf(read(dir, "CLAUDE.md")));
  assert.ok(read(codex, "AGENTS.md").startsWith("# Codex rules\n"));

  const none = path.join(tmp("no-codex"), "missing");
  const r2 = install(parseArgs(["--target", tmp("claude-only"), "--codex-home", none]), quiet);
  assert.deepEqual(r2.instructions.map((i) => path.basename(i.file)), ["CLAUDE.md"]);
  assert.ok(!existsSync(none), "no Codex folder is created");
});

test("Codex is found by itself only next to the default ~/.claude", () => {
  assert.equal(parse(["--target", tmp("elsewhere")]).codexHome, null, "another target never reaches into the real ~/.codex");
  const usual = parse(["--target", path.join(homedir(), ".claude")]).codexHome;
  assert.equal(usual, process.env.CODEX_HOME || path.join(homedir(), ".codex"));
  assert.throws(() => parse(["--codex-home"]), /--codex-home needs a directory/);
});

test("a second run changes nothing and backs nothing up", () => {
  const dir = tmp("twice");
  const codex = tmp("twice-codex");
  writeFileSync(path.join(dir, "CLAUDE.md"), "# Mine\n");
  install(parseArgs(["--target", dir, "--codex-home", codex]), quiet);
  const before = [read(dir, "CLAUDE.md"), read(codex, "AGENTS.md")];
  const backups = readdirSync(path.join(dir, "backups", "claude-power-tools"));
  const again = install(parseArgs(["--target", dir, "--codex-home", codex]), quiet);
  assert.deepEqual(again.instructions, []);
  assert.deepEqual([read(dir, "CLAUDE.md"), read(codex, "AGENTS.md")], before);
  assert.deepEqual(readdirSync(path.join(dir, "backups", "claude-power-tools")), backups);
});

test("reworded rules replace only what is between the markers", () => {
  const dir = tmp("reword");
  install(parseArgs(["--target", dir]), quiet);
  const file = path.join(dir, "CLAUDE.md");
  const stale = read(dir, "CLAUDE.md").replace("## Disk hygiene", "## Disk hygiene (old wording)");
  writeFileSync(file, `# Above\n\n${stale}\n# Below\n`);
  const r = install(parseArgs(["--target", dir]), quiet);
  const text = read(dir, "CLAUDE.md");
  assert.deepEqual(r.instructions.map((i) => i.change), ["updated"]);
  assert.ok(text.startsWith("# Above\n\n") && text.endsWith("\n# Below\n"), "the owner's notes on both sides stay");
  assert.ok(!text.includes("old wording") && text.includes("## Disk hygiene"));
  assert.ok(blockOf(text).includes("rewrites this block"), "the block says the installer rewrites it");
  assert.equal(text.split(START).length, 2, "one block, not two");
});

test("a file with Windows line endings gets a block with the same line endings", () => {
  const dir = tmp("crlf");
  writeFileSync(path.join(dir, "CLAUDE.md"), "# Mine\r\n\r\nA rule.\r\n");
  install(parseArgs(["--target", dir]), quiet);
  const text = read(dir, "CLAUDE.md");
  assert.ok(text.includes(START));
  assert.ok(!/(?<!\r)\n/.test(text), "no bare line feed is left in the file");
});

test("--no-disk-hygiene takes the block out, later runs keep it out, and deleting the marker brings it back", () => {
  const dir = tmp("off");
  const codex = tmp("off-codex");
  const args = ["--target", dir, "--codex-home", codex];
  writeFileSync(path.join(dir, "CLAUDE.md"), "# Mine\n");
  install(parseArgs(args), quiet);
  const lines = [];
  const r = install(parseArgs([...args, "--no-disk-hygiene"]), (l) => lines.push(l));
  assert.deepEqual(r.instructions.map((i) => i.change), ["removed", "removed"]);
  for (const text of [read(dir, "CLAUDE.md"), read(codex, "AGENTS.md")]) {
    assert.ok(!text.includes(START) && !text.includes("## Disk hygiene") && text.includes(OFF), text);
  }
  assert.ok(read(dir, "CLAUDE.md").startsWith("# Mine\n"));
  assert.ok(lines.some((l) => l.includes("take the disk-hygiene block out")), lines.join("\n"));

  const kept = install(parseArgs(args), quiet);
  assert.deepEqual(kept.instructions, [], "a later install leaves the rules out");
  assert.ok(!read(dir, "CLAUDE.md").includes(START));

  const file = path.join(dir, "CLAUDE.md");
  writeFileSync(file, read(dir, "CLAUDE.md").split("\n").filter((l) => !l.startsWith(OFF)).join("\n"));
  const back = install(parseArgs(args), quiet);
  assert.deepEqual(back.instructions.map((i) => [path.basename(i.file), i.change]), [["CLAUDE.md", "added"]]);
  assert.ok(read(dir, "CLAUDE.md").includes("## Disk hygiene"));

  const fresh = tmp("off-fresh");
  install(parseArgs(["--target", fresh, "--no-disk-hygiene"]), quiet);
  assert.ok(read(fresh, "CLAUDE.md").startsWith(OFF), "on a fresh machine the flag writes only the marker");
  assert.ok(!read(fresh, "CLAUDE.md").includes("## Disk hygiene"));
});

test("the rules come with the core group: a one-skill install leaves CLAUDE.md alone, /update of a core install keeps the block current", () => {
  const one = tmp("one");
  const r = install(parseArgs(["--target", one, "--skills", "pr-dashboard"]), quiet);
  assert.deepEqual(r.instructions, []);
  assert.ok(!existsSync(path.join(one, "CLAUDE.md")), "only the skill");

  const core = tmp("core");
  install(parseArgs(["--target", core]), quiet);
  writeFileSync(path.join(core, "CLAUDE.md"), read(core, "CLAUDE.md").replace("## Disk hygiene", "## Old"));
  // /update reruns the installer with --skills; the manifest's recorded core group still counts.
  const upd = install(parseArgs(["--target", core, "--skills", "pr-dashboard"]), quiet);
  assert.deepEqual(upd.instructions.map((i) => i.change), ["updated"]);
  assert.ok(read(core, "CLAUDE.md").includes("## Disk hygiene"));
});

test("a dry run shows the block it would add and writes nothing", () => {
  const dir = tmp("dry");
  const lines = [];
  const r = install(parseArgs(["--target", dir, "--dry-run"]), (l) => lines.push(l));
  assert.deepEqual(r.instructions.map((i) => i.change), ["added"]);
  assert.ok(lines.some((l) => l.startsWith("[dry run] would add the disk-hygiene block")), lines.join("\n"));
  assert.ok(!existsSync(path.join(dir, "CLAUDE.md")));
});

test("a block with no end marker is left alone, and the installer says so", () => {
  const dir = tmp("damaged");
  const damaged = `# Mine\n\n${START}\n## Disk hygiene\nhalf a block\n`;
  writeFileSync(path.join(dir, "CLAUDE.md"), damaged);
  const lines = [];
  const r = install(parseArgs(["--target", dir]), (l) => lines.push(l));
  assert.deepEqual(r.instructions.map((i) => i.change), ["damaged"]);
  assert.equal(read(dir, "CLAUDE.md"), damaged);
  assert.ok(lines.some((l) => l.startsWith("left alone:") && l.includes("fix or delete that block")), lines.join("\n"));
  assert.ok(!existsSync(path.join(dir, "backups", "claude-power-tools")) || !readdirSync(path.join(dir, "backups", "claude-power-tools")).some((d) => existsSync(path.join(dir, "backups", "claude-power-tools", d, "instructions"))), "nothing is backed up");
});

test("the block's text is one file and its table is one row, and applying it is a pure function", () => {
  assert.deepEqual(INSTRUCTION_BLOCKS.map((b) => [b.id, b.flag, b.file]), [["disk-hygiene", "disk-hygiene", "scripts/instructions/disk-hygiene.md"]]);
  assert.ok(BODY.startsWith("## Disk hygiene"));
  const added = applyInstructionBlock("", BLOCK, BODY);
  assert.equal(added.change, "added");
  assert.deepEqual(applyInstructionBlock(added.text, BLOCK, BODY), { text: added.text, change: null });
  const off = applyInstructionBlock(added.text, BLOCK, "", { off: true });
  assert.equal(off.change, "removed");
  assert.deepEqual(applyInstructionBlock(off.text, BLOCK, BODY), { text: off.text, change: null });
  assert.deepEqual(applyInstructionBlock(off.text, BLOCK, "", { off: true }), { text: off.text, change: null });
});
