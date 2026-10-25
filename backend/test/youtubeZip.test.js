const { test } = require('node:test');
const assert = require('node:assert/strict');
const youtubeZipService = require('../src/services/youtubeZipService');

test('sanitizeFileName limpia caracteres no válidos para el sistema de archivos', () => {
  const dirty = 'Video: "Título" <Especial> / Barra \\ Inversa | Pipe ? Asterisco *';
  const clean = youtubeZipService.sanitizeFileName(dirty);
  
  assert.equal(clean.includes(':'), false);
  assert.equal(clean.includes('"'), false);
  assert.equal(clean.includes('<'), false);
  assert.equal(clean.includes('>'), false);
  assert.equal(clean.includes('/'), false);
  assert.equal(clean.includes('\\'), false);
  assert.equal(clean.includes('|'), false);
  assert.equal(clean.includes('?'), false);
  assert.equal(clean.includes('*'), false);
  assert.equal(clean.length <= 80, true);
});

test('sanitizeFileName maneja nombres nulos o vacíos con fallback seguro', () => {
  assert.equal(youtubeZipService.sanitizeFileName(null), 'media');
  assert.equal(youtubeZipService.sanitizeFileName(''), 'media');
  assert.equal(youtubeZipService.sanitizeFileName('   '), 'media');
});
