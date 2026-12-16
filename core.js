const horizons = {
  testnet: 'https://horizon-testnet.stellar.org',
  mainnet: 'https://horizon.stellar.org',
};
const accountPattern = /^G[A-Z2-7]{55}$/;
const amountPattern = /^(0|[1-9][0-9]*)(\.[0-9]{1,7})?$/;

function stroops(amount) {
  if (typeof amount !== 'string' || !amountPattern.test(amount)) {
    throw new Error('Invalid Stellar amount');
  }
  const [whole, fraction = ''] = amount.split('.');
  return BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, '0'));
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Horizon HTTP ${response.status}`);
  return response.json();
}

export async function verifyPayment({ network = 'testnet', operation, destination, asset, amount, memo }) {
  if (!Object.hasOwn(horizons, network)) throw new Error('Choose testnet or mainnet');
  if (!/^[1-9][0-9]{0,19}$/.test(operation) || !accountPattern.test(destination)) {
    throw new Error('Provide --operation ID and --destination G...');
  }
  if (asset !== 'native' && !/^[A-Za-z0-9]{1,12}:G[A-Z2-7]{55}$/.test(asset)) {
    throw new Error('Provide --asset native or CODE:ISSUER');
  }
  const expectedAmount = stroops(amount);
  if (expectedAmount === 0n) throw new Error('Payment amount must be positive');
  if (expectedAmount > 9223372036854775807n) throw new Error('Amount exceeds Stellar limits');
  if (memo !== undefined && (typeof memo !== 'string' || new TextEncoder().encode(memo).length > 28)) {
    throw new Error('Text memo must be at most 28 UTF-8 bytes');
  }

  const horizon = horizons[network];
  const payment = await getJson(`${horizon}/operations/${operation}`);
  if (payment.id !== operation || payment.type !== 'payment' ||
      payment.transaction_successful !== true) {
    throw new Error('Expected a successful direct payment');
  }
  if (payment.to !== destination || payment.to_muxed) {
    throw new Error('Recipient mismatch or unsupported multiplexed destination');
  }
  const paidAsset = payment.asset_type === 'native'
    ? 'native'
    : `${payment.asset_code}:${payment.asset_issuer}`;
  if (paidAsset !== asset) throw new Error('Asset or issuer mismatch');
  if (stroops(payment.amount) !== expectedAmount) throw new Error('Amount mismatch');
  if (!/^[a-f0-9]{64}$/.test(payment.transaction_hash)) throw new Error('Invalid transaction hash');
  const tx = await getJson(`${horizon}/transactions/${payment.transaction_hash}`);
  if (tx.successful !== true || tx.hash !== payment.transaction_hash) {
    throw new Error('Transaction confirmation failed');
  }
  if (memo !== undefined) {
    if (tx.memo_type !== 'text' || tx.memo !== memo) throw new Error('Text memo mismatch');
  }
  return {
    network, operation, transaction: payment.transaction_hash,
    destination, asset, amount: payment.amount, memoChecked: memo !== undefined,
    ledger: tx.ledger, confirmedAt: tx.created_at, feeStroops: tx.fee_charged,
    deduplicationKey: `stellar:${network}:${operation}`,
  };
}

