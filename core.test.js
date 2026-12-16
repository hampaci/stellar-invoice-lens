import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyPayment } from './core.js';

const invoice = {
  network: 'testnet', operation: '123', destination: 'G' + 'A'.repeat(55),
  amount: '0.0000001', asset: 'native', memo: 'invoice',
};
const hash = 'a'.repeat(64);

test('exact amounts, issuer identity, transaction status and memos gate receipts', async () => {
  const nativeFetch = globalThis.fetch;
  let operation = {
    id: '123', type: 'payment', transaction_successful: true, to: invoice.destination,
    asset_type: 'native', amount: '0.0000001', transaction_hash: hash,
  };
  let transaction = { hash, successful: true, memo_type: 'text', memo: 'invoice' };
  globalThis.fetch = async url => {
    assert.ok(url.startsWith('https://horizon-testnet.stellar.org/'));
    return Response.json(url.includes('/operations/') ? operation : transaction);
  };
  try {
    assert.equal((await verifyPayment(invoice)).deduplicationKey, 'stellar:testnet:123');
    await assert.rejects(verifyPayment({ ...invoice, amount: '0.0000002' }), /Amount mismatch/);
    await assert.rejects(verifyPayment({ ...invoice, amount: '0.00000001' }), /Invalid Stellar amount/);
    await assert.rejects(verifyPayment({ ...invoice, memo: '😀'.repeat(8) }), /28 UTF-8/);
    transaction = { ...transaction, memo: 'different' };
    await assert.rejects(verifyPayment(invoice), /memo mismatch/);
    transaction = { ...transaction, successful: false };
    await assert.rejects(verifyPayment(invoice), /confirmation failed/);
    operation = { ...operation, asset_type: 'credit_alphanum4', asset_code: 'USD', asset_issuer: 'G' + 'B'.repeat(55) };
    await assert.rejects(verifyPayment({ ...invoice, asset: 'USD:' + invoice.destination }), /issuer mismatch/);
    operation = { ...operation, type: 'path_payment_strict_receive' };
    await assert.rejects(verifyPayment(invoice), /direct payment/);
  } finally {
    globalThis.fetch = nativeFetch;
  }
});
