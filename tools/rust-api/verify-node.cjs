// Optional compatibility check against the existing handler, with no HTTP or SMTP traffic.
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const cases = require('./tests/submissions.json');
const api = createRequire(path.resolve(process.argv[2] ?? '../../api', 'package.json'));
const axios = api('axios');
const { submitFoiRequest } = api('./apiCustomFunctions');

for (const { name, request, response } of cases) {
  test(name, async t => {
    t.mock.method(console, 'log', () => {});
    t.mock.method(console, 'trace', () => {});
    const post = t.mock.method(axios, 'post', async url => {
      if (url.endsWith('/requestreceipt')) return { status: 200, data: Buffer.from('fixture') };
      assert.ok(url.endsWith('/foirawrequests'));
      return { status: 200, data: { status: true, id: 12345 } };
    });
    const send = t.mock.fn();
    const mail = t.mock.fn((message, callback) => callback(null, { accepted: true }));
    await submitFoiRequest(
      { registry: { get: () => ({ sendFromNoReply: mail }) } },
      { params: { requestData: JSON.stringify(request) }, log: { info() {} } },
      { send },
      error => assert.ifError(error)
    );
    assert.equal(send.mock.callCount(), 1);
    assert.deepEqual(send.mock.calls[0].arguments[0], response);
    const raw = JSON.parse(post.mock.calls[0].arguments[1]);
    assert.equal(raw.requestData.requiresPayment, response.pendingPayment);
    assert.equal(mail.mock.callCount(), response.pendingPayment ? 0 : 1);
  });
}
