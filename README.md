# Invoice Lens

Invoice Lens helps freelancers, small merchants and agents check whether a Stellar payment matches an invoice. It compares the specific operation, network, recipient, exact amount, asset issuer and optional text memo, then exports a JSON receipt with a stable operation key.

## How to run

Use Node.js 22.12 or newer. Run `npm start` or `node serve.mjs`, then open http://127.0.0.1:4181. The browser app requires no package installation. Select **Load Testnet example**, then **Verify payment**.

The public app is at https://hampaci.github.io/stellar-invoice-lens/.

## What judges can verify

The example is our own faucet-funded Stellar Testnet payment. It transferred 2.375 Testnet XLM to merchant account `GDMWNXINI5QYB6IA4WQRN57HEQE276CEML5X4RDWOWKO776UUUYSQJJF` with memo `invoice-2f6d4fbbd830`.

- Transaction https://stellar.expert/explorer/testnet/tx/0e381ddcd6a30cb48fb8c1470a7fe5c9fd04afa682d4174bfe8108fcc7493416
- Payment operation `27005268298588162`
- Ledger `6287654`, confirmed December 16, 2026 at 22:58:44 UTC
- Fee 200 Testnet stroops, cash spent $0

Change the amount to 2.376 or the memo to another reference and verify again. The app rejects the mismatch. Download the successful receipt to inspect its network, transaction, asset and operation key. The receipt key can be stored by an accounting system to prevent crediting the same operation twice. Invoice Lens itself keeps no history.

## Command line and reproducible payment

Run the read-only CLI with:

```sh
node verify-payment.mjs --operation 27005268298588162 --destination GDMWNXINI5QYB6IA4WQRN57HEQE276CEML5X4RDWOWKO776UUUYSQJJF --asset native --amount 2.375 --memo invoice-2f6d4fbbd830
```

Run `npm test` for the verification controls. Run `npm ci`, then `npm run demo` to create and check a fresh payment. The demo fixes its network to Testnet, generates disposable keys in memory, requests Friendbot funds, and prints public receipt data. Testnet history may reset, in which case generate a new example.

## Scope and trust

The browser and CLI share core.js. Amounts use integer stroops. A token is identified by code and issuer. The verifier requires successful direct payments and successful matching transaction records. It supports ordinary G-account destinations and optional text memos.

The verifier relies on Stellar Horizon's records and availability. Path payments, Soroban token transfers, account creation and multiplexed destinations are outside this version. The receipt records a matching payment and cannot establish that an invoice was previously uncredited. The app requests public operation and transaction records from Horizon. Invoice inputs stay in the tab.

Built during Stellar Full Orbit with AI assistance. Source is licensed under MIT.
