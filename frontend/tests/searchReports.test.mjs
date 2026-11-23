import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { searchReports } from '../src/searchReports.ts';

afterEach(() => mock.restoreAll());

test('search sends the encoded keyword and returns matching reports', async () => {
  const reports = [{ issue_id: 1, description: 'Pothole by the bus stop' }];
  const request = mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify(reports)),
  );

  assert.deepEqual(await searchReports('pothole & lighting'), reports);
  assert.equal(request.mock.calls[0].arguments[0],
    '/api/issues/?keyword=pothole+%26+lighting');
});

test('search returns an empty list when no reports match', async () => {
  mock.method(globalThis, 'fetch', async () => new Response('[]'));

  assert.deepEqual(await searchReports('graffiti'), []);
});

test('omitting the keyword requests all reports without a filter', async () => {
  const reports = [{ issue_id: 1 }, { issue_id: 2 }];
  const request = mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify(reports)),
  );

  assert.deepEqual(await searchReports(), reports);
  assert.equal(request.mock.calls[0].arguments[0], '/api/issues/');
});

test('search reports an unsuccessful API response as an error', async () => {
  mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));

  await assert.rejects(searchReports('pothole'), /Could not search reports/);
});
