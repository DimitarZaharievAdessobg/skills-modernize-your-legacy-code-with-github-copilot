const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const test = require("node:test");

const applicationPath = path.join(__dirname, "..", "index.js");

function runApplication(input) {
  const result = spawnSync(process.execPath, [applicationPath], {
    encoding: "utf8",
    input,
  });

  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test("TC-001: starts and displays the account menu", () => {
  const output = runApplication("4\n");

  for (const menuText of [
    "Account Management System",
    "1. View Balance",
    "2. Credit Account",
    "3. Debit Account",
    "4. Exit",
    "Enter your choice (1-4):",
  ]) {
    assert.ok(output.includes(menuText), `Expected menu to include "${menuText}"`);
  }
});

test("TC-002: starts with the initial balance", () => {
  const output = runApplication("1\n4\n");

  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-003: viewing the balance does not change it", () => {
  const output = runApplication("1\n1\n4\n");

  assert.deepEqual(output.match(/Current balance: \d+\.\d{2}/g), [
    "Current balance: 001000.00",
    "Current balance: 001000.00",
  ]);
});

test("TC-004: credit increases the balance", () => {
  const output = runApplication("2\n100.00\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001100\.00/);
  assert.match(output, /Current balance: 001100\.00/);
});

test("TC-005: a zero credit leaves the balance unchanged", () => {
  const output = runApplication("2\n0.00\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-006: debit equal to the balance succeeds", () => {
  const output = runApplication("3\n1000.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
  assert.doesNotMatch(output, /Insufficient funds/);
});

test("TC-007: debit below the balance succeeds", () => {
  const output = runApplication("3\n250.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000750\.00/);
  assert.match(output, /Current balance: 000750\.00/);
});

test("TC-008: debit greater than the balance is rejected without updating it", () => {
  const output = runApplication("3\n1000.01\n1\n4\n");

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.doesNotMatch(output, /Amount debited/);
});

test("TC-009: a zero debit succeeds without changing the balance", () => {
  const output = runApplication("3\n0.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
  assert.doesNotMatch(output, /Insufficient funds/);
});

test("TC-010: credited balance is available to subsequent reads", () => {
  const output = runApplication("2\n125.50\n1\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001125\.50/);
  assert.deepEqual(output.match(/Current balance: \d+\.\d{2}/g), [
    "Current balance: 001125.50",
    "Current balance: 001125.50",
  ]);
});

test("TC-011: debits use the most recently stored balance", () => {
  const output = runApplication("3\n200.00\n1\n3\n50.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000800\.00/);
  assert.match(output, /Amount debited\. New balance: 000750\.00/);
  assert.match(output, /Current balance: 000750\.00/);
});

test("TC-012: rejected debit leaves the existing balance unchanged", () => {
  const output = runApplication("2\n50.00\n3\n2000.00\n1\n4\n");

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001050\.00/);
});

test("TC-013: invalid numeric menu choice is rejected", () => {
  const output = runApplication("5\n1\n4\n");

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-014: unsupported menu input is rejected safely", () => {
  const output = runApplication("A\n1\n4\n");

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test("TC-015: exit displays the goodbye message and stops the menu loop", () => {
  const output = runApplication("4\n");

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal((output.match(/Account Management System/g) || []).length, 1);
});

test("TC-016: a new process starts with the initial balance after exit", () => {
  const firstRun = runApplication("2\n50.00\n4\n");
  const restartedRun = runApplication("1\n4\n");

  assert.match(firstRun, /Amount credited\. New balance: 001050\.00/);
  assert.match(restartedRun, /Current balance: 001000\.00/);
});

test("TC-017: balance arithmetic preserves two decimal places and COBOL formatting", () => {
  const output = runApplication("2\n12.34\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001012\.34/);
  assert.match(output, /Current balance: 001012\.34/);
});

test("TC-018: credits and debits update one shared account balance", () => {
  const output = runApplication("2\n300.00\n1\n3\n150.00\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001300\.00/);
  assert.match(output, /Amount debited\. New balance: 001150\.00/);
  assert.match(output, /Current balance: 001150\.00/);
});

test("TC-019: the menu loop continues after a completed operation", () => {
  const output = runApplication("1\n4\n");

  assert.equal((output.match(/Account Management System/g) || []).length, 2);
  assert.match(output, /Current balance: 001000\.00/);
  assert.match(output, /Exiting the program\. Goodbye!/);
});

test("TC-020: menu continues after insufficient funds and preserves the balance", () => {
  const output = runApplication("3\n1500.00\n1\n4\n");

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.equal((output.match(/Account Management System/g) || []).length, 3);
});
