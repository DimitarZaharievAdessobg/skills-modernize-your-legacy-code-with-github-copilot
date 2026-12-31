const readline = require("node:readline");

const INITIAL_BALANCE_CENTS = 100000;
const MAX_BALANCE_CENTS = 99999999;

class DataProgram {
  constructor(initialBalanceCents = INITIAL_BALANCE_CENTS) {
    this.storageBalanceCents = initialBalanceCents;
  }

  read() {
    return this.storageBalanceCents;
  }

  write(balanceCents) {
    this.storageBalanceCents = balanceCents;
  }
}

function formatBalance(balanceCents) {
  const dollars = Math.floor(balanceCents / 100);
  const cents = balanceCents % 100;
  return `${String(dollars).padStart(6, "0")}.${String(cents).padStart(2, "0")}`;
}

function parseAmount(value) {
  const normalized = String(value).trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [dollarsText, centsText = ""] = normalized.split(".");
  const dollars = Number(dollarsText);
  const cents = Number(centsText.padEnd(2, "0"));
  const amountCents = dollars * 100 + cents;

  if (!Number.isSafeInteger(amountCents) || amountCents > MAX_BALANCE_CENTS) {
    return null;
  }

  return amountCents;
}

class Operations {
  constructor(dataProgram) {
    this.dataProgram = dataProgram;
  }

  viewBalance() {
    console.log(`Current balance: ${formatBalance(this.dataProgram.read())}`);
  }

  credit(amountCents) {
    const currentBalanceCents = this.dataProgram.read();

    if (currentBalanceCents + amountCents > MAX_BALANCE_CENTS) {
      console.log("Credit exceeds the maximum account balance.");
      return false;
    }

    const newBalanceCents = currentBalanceCents + amountCents;
    this.dataProgram.write(newBalanceCents);
    console.log(`Amount credited. New balance: ${formatBalance(newBalanceCents)}`);
    return true;
  }

  debit(amountCents) {
    const currentBalanceCents = this.dataProgram.read();

    if (currentBalanceCents < amountCents) {
      console.log("Insufficient funds for this debit.");
      return false;
    }

    const newBalanceCents = currentBalanceCents - amountCents;
    this.dataProgram.write(newBalanceCents);
    console.log(`Amount debited. New balance: ${formatBalance(newBalanceCents)}`);
    return true;
  }
}

function displayMenu() {
  console.log("--------------------------------");
  console.log("Account Management System");
  console.log("1. View Balance");
  console.log("2. Credit Account");
  console.log("3. Debit Account");
  console.log("4. Exit");
  console.log("--------------------------------");
}

async function prompt(lines, question) {
  process.stdout.write(question);
  const nextLine = await lines.next();
  return nextLine.done ? null : nextLine.value;
}

async function run() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const lines = rl[Symbol.asyncIterator]();
  const dataProgram = new DataProgram();
  const operations = new Operations(dataProgram);

  let continueRunning = true;

  while (continueRunning) {
    displayMenu();
    const choiceInput = await prompt(lines, "Enter your choice (1-4): ");

    if (choiceInput === null) {
      break;
    }

    const choice = choiceInput.trim();

    switch (choice) {
      case "1":
        operations.viewBalance();
        break;
      case "2": {
        const amount = await prompt(lines, "Enter credit amount: ");
        if (amount === null) {
          continueRunning = false;
          break;
        }
        const amountCents = parseAmount(amount);

        if (amountCents === null) {
          console.log("Invalid amount. Enter a non-negative amount with up to two decimal places.");
        } else {
          operations.credit(amountCents);
        }
        break;
      }
      case "3": {
        const amount = await prompt(lines, "Enter debit amount: ");
        if (amount === null) {
          continueRunning = false;
          break;
        }
        const amountCents = parseAmount(amount);

        if (amountCents === null) {
          console.log("Invalid amount. Enter a non-negative amount with up to two decimal places.");
        } else {
          operations.debit(amountCents);
        }
        break;
      }
      case "4":
        continueRunning = false;
        break;
      default:
        console.log("Invalid choice, please select 1-4.");
        break;
    }
  }

  rl.close();
  console.log("Exiting the program. Goodbye!");
}

if (require.main === module) {
  run().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  DataProgram,
  Operations,
  formatBalance,
  parseAmount,
  run,
};
