import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePairingUrl } from './pairing.js';

test('pairing URL uses the secure forwarded host on HTTPS deployments', () => {
  assert.equal(resolvePairingUrl({
    forwardedHost: 'study.example.com',
    forwardedProto: 'https',
    host: 'internal-service:5000'
  }), 'https://study.example.com');
});

test('pairing URL rejects insecure origins and malformed hosts', () => {
  assert.equal(resolvePairingUrl({ host: 'study.example.com', forwardedProto: 'http' }), null);
  assert.equal(resolvePairingUrl({
    host: 'study.example.com/path?token=secret',
    forwardedProto: 'https'
  }), null);
});

test('configured production app URL is HTTPS and QR-safe', () => {
  assert.equal(resolvePairingUrl({ publicAppUrl: 'https://study.example.com/' }), 'https://study.example.com');
  assert.equal(resolvePairingUrl({ publicAppUrl: 'http://study.example.com' }), null);
  assert.equal(resolvePairingUrl({ publicAppUrl: 'https://study.example.com/?token=secret' }), null);
});

test('Vercel origin is built as HTTPS without exposing a bearer token', () => {
  const pairingUrl = resolvePairingUrl({ host: 'study.example.com', vercel: true });
  assert.equal(pairingUrl, 'https://study.example.com');
  assert.equal(new URL(pairingUrl).search, '');
  assert.equal(new URL(pairingUrl).hash, '');
});
