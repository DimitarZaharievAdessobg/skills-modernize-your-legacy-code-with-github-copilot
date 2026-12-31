# COBOL Student Account Documentation

This directory documents the legacy COBOL account-management application in `src/cobol`. The application models a single student account balance and provides a text-menu interface for viewing, crediting, and debiting the account.

## COBOL file overview

| File | Purpose | Key functions |
| --- | --- | --- |
| [`main.cob`](../src/cobol/main.cob) | Entry point and interactive user interface for account management. | Displays the menu, reads choices `1` through `4`, routes valid choices to `Operations`, rejects invalid choices, and terminates the program on exit. |
| [`operations.cob`](../src/cobol/operations.cob) | Implements account operations requested by `MainProgram`. | Reads the balance, displays it, accepts credit or debit amounts, updates balances, and prevents debits that would exceed available funds. |
| [`data.cob`](../src/cobol/data.cob) | Provides the application's in-memory balance storage and data-access interface. | Handles `READ` requests by copying the stored balance to the caller and `WRITE` requests by storing a new balance. |

## Program interaction

`MainProgram` calls `Operations` with a fixed-width operation code:

| User choice | Operation code | Behavior |
| --- | --- | --- |
| `1` | `TOTAL ` | Displays the current account balance. |
| `2` | `CREDIT` | Prompts for an amount, adds it to the balance, and saves the result. |
| `3` | `DEBIT ` | Prompts for an amount, validates it against the balance, and saves the result if sufficient funds are available. |
| `4` | Exit only | Sets the continue flag to `NO` and ends the program. |
| Other | No operation | Displays an invalid-choice message. |

`Operations` calls `DataProgram` using an operation code and the balance. `DataProgram` supports:

- `READ`: retrieve the value stored in `STORAGE-BALANCE`
- `WRITE`: replace `STORAGE-BALANCE` with the supplied balance

## Key functions

### MainProgram

- Runs a menu loop until the continue flag is changed to `NO`.
- Uses a numeric field (`USER-CHOICE`) and `EVALUATE` to dispatch menu choices.
- Calls `Operations` for view, credit, and debit actions.
- Provides a basic invalid-choice response for unsupported menu selections.

### Operations

- Moves the passed operation code into `OPERATION-TYPE`.
- Reads the stored balance before credit and debit operations.
- Adds a positive entered amount for a credit.
- Subtracts an entered amount for a debit only when the current balance is greater than or equal to the amount.
- Writes successful updates back through `DataProgram`.
- Keeps the original balance unchanged when a debit is rejected.

### DataProgram

- Initializes `STORAGE-BALANCE` to `1000.00`.
- Acts as the application's small data-access layer.
- Stores only one balance in working storage; no external student or account database is used.

## Student account business rules

- **Initial balance:** A student account starts with a balance of `1000.00` during each program execution.
- **Viewing:** The current balance can be viewed without changing it.
- **Credits:** A credit amount is added to the stored balance. The application does not impose a separate credit limit.
- **Debits:** The debit amount must not be greater than the available balance.
- **Insufficient funds:** If the debit amount exceeds the balance, the program displays `Insufficient funds for this debit.` and does not update the balance.
- **Data precision:** Balances and amounts use COBOL `PIC 9(6)V99`, providing six digits before the decimal point and two digits after it.
- **Transaction persistence:** Balance changes persist only in the `DataProgram` working-storage balance for the life of the running application. The source does not read or write external files or a database.
- **Account scope:** The implementation represents one shared account state, not separate students or named account records.
- **Input handling:** The menu validates choices `1` through `4`; amount and error handling beyond the insufficient-funds check are limited in the current implementation.

## Application sequence diagram

```mermaid
sequenceDiagram
    actor Student
    participant Main as MainProgram
    participant Operations as Operations
    participant Data as DataProgram

    loop Until exit
        Main->>Student: Display account menu
        Student->>Main: Enter choice (1-4)

        alt Choice 1 - View balance
            Main->>Operations: CALL Operations("TOTAL ")
            Operations->>Data: READ, FINAL-BALANCE
            Data-->>Operations: STORAGE-BALANCE
            Operations-->>Student: Display current balance
        else Choice 2 - Credit account
            Main->>Operations: CALL Operations("CREDIT")
            Operations->>Student: Prompt for credit amount
            Student->>Operations: Enter amount
            Operations->>Data: READ, FINAL-BALANCE
            Data-->>Operations: STORAGE-BALANCE
            Operations->>Operations: Add amount to balance
            Operations->>Data: WRITE, FINAL-BALANCE
            Data->>Data: Update STORAGE-BALANCE
            Operations-->>Student: Display new balance
        else Choice 3 - Debit account
            Main->>Operations: CALL Operations("DEBIT ")
            Operations->>Student: Prompt for debit amount
            Student->>Operations: Enter amount
            Operations->>Data: READ, FINAL-BALANCE
            Data-->>Operations: STORAGE-BALANCE

            alt Sufficient funds
                Operations->>Operations: Subtract amount from balance
                Operations->>Data: WRITE, FINAL-BALANCE
                Data->>Data: Update STORAGE-BALANCE
                Operations-->>Student: Display new balance
            else Insufficient funds
                Operations-->>Student: Insufficient funds for this debit
            end
        else Choice 4 - Exit
            Main->>Main: Set CONTINUE-FLAG to "NO"
            Main-->>Student: Exiting the program. Goodbye!
        else Invalid choice
            Main-->>Student: Invalid choice, please select 1-4
        end
    end
```
