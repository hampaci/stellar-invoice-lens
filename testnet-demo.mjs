import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { Asset, BASE_FEE, Horizon, Keypair, Memo, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import { verifyPayment } from './verify-payment.mjs';

const horizonUrl = 'https://horizon-testnet.stellar.org';
const horizon = new Horizon.Server(horizonUrl);
const payer = Keypair.random();
const merchant = Keypair.random();
const destination = merchant.publicKey();
const memo = `invoice-${randomBytes(6).toString('hex')}`;
const amount = '2.375';

const funding = await fetch(`https://friendbot.stellar.org/?addr=${payer.publicKey()}`, {
  signal: AbortSignal.timeout(30_000),
});
if (!funding.ok) throw new Error(`Friendbot returned HTTP ${funding.status}`);
await funding.json();

const account = await horizon.loadAccount(payer.publicKey());
const transaction = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
  .addOperation(Operation.createAccount({ destination, startingBalance: '2' }))
  .addOperation(Operation.payment({ destination, asset: Asset.native(), amount }))
  .addMemo(Memo.text(memo))
  .setTimeout(60)
  .build();
transaction.sign(payer);

const sent = await horizon.submitTransaction(transaction);
const effects = await horizon.operations().forTransaction(sent.hash).call();
const paid = effects.records.find(record => record.type === 'payment');
assert.ok(paid, 'The Testnet transaction must contain a direct payment');

const expected = { operation: paid.id, destination, asset: 'native', amount, memo };
const receipt = await verifyPayment(expected);
assert.equal(receipt.transaction, sent.hash);
await assert.rejects(verifyPayment({ ...expected, memo: 'wrong-invoice' }), /Text memo mismatch/);
await assert.rejects(verifyPayment({ ...expected, amount: '2.376' }), /Amount mismatch/);
await assert.rejects(verifyPayment({ ...expected, destination: payer.publicKey() }), /Recipient mismatch/);
console.log(JSON.stringify({
  invoice: expected,
  receipt,
  controls: ['wrong memo rejected', 'wrong amount rejected', 'wrong recipient rejected'],
  explorer: `https://stellar.expert/explorer/testnet/tx/${sent.hash}`,
}, null, 2));
