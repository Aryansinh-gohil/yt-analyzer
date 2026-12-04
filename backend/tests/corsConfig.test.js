import test from 'node:test';
import assert from 'node:assert/strict';
import { createCorsOptions } from '../config/cors.js';

test('createCorsOptions allows only the single configured CORS_URL and blocks others with 403', () => {
  const options = createCorsOptions('https://app.example.com/');

  options.origin('https://app.example.com', (err, ok) => {
    assert.equal(err, null);
    assert.equal(ok, true);
  });

  options.origin(undefined, (err, ok) => {
    assert.equal(err, null);
    assert.equal(ok, true);
  });

  options.origin('https://other.example.com', (err) => {
    assert.ok(err);
    assert.equal(err.statusCode, 403);
    assert.equal(err.code, 'CORS_NOT_ALLOWED');
  });
});
