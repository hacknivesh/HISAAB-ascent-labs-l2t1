# HISAAB — Smart Squad Expense & Minimum-Transfer Ledger (Level 2 - Task 1)

**Live Demo:** https://hisaabl2t1.netlify.app/

## Overview
**HISAAB** is a multi-group expense splitter and debt-simplification web app built for the **Ascent Labs Web Development & Designing Internship**. Designed for trips, hostel wings, and squad outings, it logs shared bills, supports custom participant splits, and computes the **minimum number of transfers** needed for everyone to settle up.

## Tech Stack
- **HTML5 & CSS3:** Obsidian Emerald & Champagne Gold fintech ledger UI, cursor-tracking spotlight borders, animated flow connectors, responsive sidebar workspace, and modal dialogs
- **Vanilla JavaScript:** Greedy Min-Cash-Flow settlement engine (integer-paise precision), full CRUD expense management, multi-group state persistence via `localStorage`, live search/category filters, Clipboard API WhatsApp summary export, and HTML5 Canvas celebration confetti

## Key Features Implemented
- **Minimum-Transactions Settlement Algorithm:** Simplifies multi-person group balances into the fewest possible transfers using greedy creditor/debtor matching
- **Full CRUD Expenses & Partial Splits:** Add, edit, and delete expenses with category tags and selectable split participants
- **Level-Up Multi-Group Workspaces:** Create, switch between, and delete multiple groups (e.g., *Goa Road Trip*, *Hostel Wing 304*) with independent rosters and ledgers
- **Live Visual Analytics:** Net position balance bars, spending-by-category distribution bar, and real-time KPI cards
- **One-Click Settle & Share:** Mark individual transfers as paid (triggering a celebration burst when the group hits ₹0 owed) and copy a formatted WhatsApp settlement breakdown
- **Browser Persistence:** Every group, member, and transaction saves automatically to `localStorage`

## Reflection
- **What I built:** A multi-group fintech-styled expense splitter featuring a greedy minimum-transactions settlement engine, full CRUD editing, partial splits, live visual charts, and `localStorage` persistence.
- **What broke:** Splitting odd rupee amounts across 3 people initially left ₹0.01 floating-point remainders that kept a settled group showing a ghost ₹0.01 transfer; resolved by converting all amounts into integer paise (`Math.round(amount * 100)`), distributing remainder paise deterministically, and applying a 1-paisa settlement threshold.
- **What I would do differently:** Add unequal custom splits (by exact rupees or percentages) and direct UPI payment deep-links (`upi://pay`) on every settlement card.
