import { verifyPayment } from './core.js';

const el = id => document.getElementById(id);
const form = el('invoice');
let revision = 0;
let currentReceipt;

function resetResult(title = 'Ready to check', message = 'Enter invoice details or load the Testnet example.') {
  currentReceipt = undefined;
  el('status').textContent = title;
  el('message').textContent = message;
  el('receipt').hidden = true;
  el('result').dataset.state = 'idle';
}

function refreshAsset() {
  const issued = el('asset').value === 'issued';
  el('token-fields').hidden = !issued;
  el('code').required = issued;
  el('issuer').required = issued;
}

form.addEventListener('input', () => {
  revision++;
  resetResult('Details changed', 'Verify again to check these invoice details.');
  refreshAsset();
});
form.addEventListener('reset', () => {
  revision++;
  resetResult();
  setTimeout(refreshAsset, 0);
});
el('sample').addEventListener('click', async () => {
  const current = ++revision;
  resetResult('Loading example', 'Reading the project’s public Testnet invoice.');
  try {
    const response = await fetch('./testnet-receipt.json');
    if (!response.ok) throw new Error('Example could not load');
    const sample = await response.json();
    if (revision !== current) return;
    for (const key of ['network', 'operation', 'destination', 'amount', 'memo']) el(key).value = sample[key];
    el('asset').value = 'native';
    refreshAsset();
    resetResult('Example loaded', 'Select Verify payment, then try changing the amount or memo.');
  } catch (error) {
    if (revision === current) resetResult('Example unavailable', error.message);
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const current = ++revision;
  resetResult('Checking the ledger…', 'Comparing the payment and transaction with your invoice.');
  el('result').dataset.state = 'pending';
  const values = Object.fromEntries(['network', 'operation', 'destination', 'amount'].map(key => [key, el(key).value.trim()]));
  values.asset = el('asset').value === 'native' ? 'native' : `${el('code').value.trim()}:${el('issuer').value.trim()}`;
  if (el('memo').value !== '') values.memo = el('memo').value;
  try {
    const receipt = await verifyPayment(values);
    if (revision !== current) return;
    currentReceipt = receipt;
    el('result').dataset.state = 'success';
    el('status').textContent = 'Invoice matches';
    el('message').textContent = receipt.memoChecked
      ? 'The successful payment matches the recipient, asset, exact amount and text memo.'
      : 'The successful payment matches the recipient, asset and exact amount. No memo was requested.';
    el('facts').replaceChildren();
    for (const [label, value] of [
      ['Network', receipt.network], ['Amount', receipt.amount + (receipt.asset === 'native' ? ' XLM' : ' ' + receipt.asset.split(':')[0])],
      ['Confirmed', receipt.confirmedAt], ['Receipt key', receipt.deduplicationKey],
    ]) {
      const term = document.createElement('dt');
      const definition = document.createElement('dd');
      term.textContent = label;
      definition.textContent = value;
      el('facts').append(term, definition);
    }
    const network = receipt.network === 'testnet' ? 'testnet' : 'public';
    el('explorer').href = `https://stellar.expert/explorer/${network}/tx/${receipt.transaction}`;
    el('receipt').hidden = false;
  } catch (error) {
    if (revision !== current) return;
    el('result').dataset.state = 'error';
    el('status').textContent = 'Payment unverified';
    el('message').textContent = error.message === 'Failed to fetch'
      ? 'Could not reach Horizon. Check your connection and retry.'
      : error.message;
  }
});
el('download').addEventListener('click', () => {
  if (!currentReceipt) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(currentReceipt, null, 2) + '\n'], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `stellar-${currentReceipt.network}-${currentReceipt.operation}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
