const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const {
  detectAudioFormat,
  convertAudio,
  getSupportedFormats,
} = require('../src/services/audioConverterService');
const { validarArchivo } = require('../src/middleware/validadorArchivos');

let workDir;
let sampleWavPath;
const createdFiles = [];

before(() => {
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'audio-converter-test-'));
  sampleWavPath = path.join(workDir, 'sample.wav');
  execFileSync('ffmpeg', [
    '-y',
    '-f', 'lavfi',
    '-i', 'sine=frequency=440:duration=1',
    '-ar', '44100',
    '-ac', '2',
    sampleWavPath,
  ], { stdio: 'ignore' });
});

after(() => {
  for (const filePath of createdFiles) {
    fs.rmSync(filePath, { force: true });
  }
  if (workDir) {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test('getSupportedFormats incluye mp3, opus, wav, flac, ogg, m4a, aac, aiff y wma', () => {
  const ids = getSupportedFormats().map((f) => f.id);
  for (const expected of ['mp3', 'opus', 'wav', 'flac', 'ogg', 'm4a', 'aac', 'aiff', 'wma']) {
    assert.ok(ids.includes(expected), `Falta el formato ${expected}`);
  }
});

test('validarArchivo acepta archivos .opus, .wma y .aiff', () => {
  assert.equal(validarArchivo({ originalname: 'voz.opus', mimetype: 'audio/opus', size: 1024 }), true);
  assert.equal(validarArchivo({ originalname: 'pista.wma', mimetype: 'audio/x-ms-wma', size: 1024 }), true);
  assert.equal(validarArchivo({ originalname: 'studio.aiff', mimetype: 'audio/aiff', size: 1024 }), true);
});

test('detectAudioFormat detecta WAV automáticamente y marca wav como isSameAsSource', async () => {
  const detected = await detectAudioFormat(sampleWavPath, 'sample.wav');
  assert.equal(detected.format, 'wav');
  assert.equal(detected.formatLabel, 'WAV');
  assert.ok(detected.duration > 0.5);
  assert.equal(detected.sampleRate, 44100);
  assert.equal(detected.channels, 2);

  const wavOpt = detected.availableTargetFormats.find((f) => f.id === 'wav');
  const opusOpt = detected.availableTargetFormats.find((f) => f.id === 'opus');
  assert.equal(wavOpt.isSameAsSource, true);
  assert.equal(opusOpt.isSameAsSource, false);
});

test('convertAudio convierte WAV a todos los formatos soportados y detectAudioFormat reconoce cada resultado', async () => {
  const targets = ['mp3', 'opus', 'flac', 'ogg', 'm4a', 'aac', 'aiff', 'wma'];
  for (const target of targets) {
    const converted = await convertAudio(sampleWavPath, target);
    createdFiles.push(converted.outputPath);

    assert.equal(converted.format, target);
    assert.ok(converted.sizeBytes > 0, `Archivo convertido ${target} está vacío`);
    assert.ok(fs.existsSync(converted.outputPath), `No existe el archivo convertido ${target}`);

    const redetected = await detectAudioFormat(converted.outputPath, `salida.${converted.ext}`);
    assert.equal(redetected.format, target, `Se esperaba detectar ${target} y se detectó ${redetected.format}`);
  }
});

test('detectAudioFormat detecta OPUS real incluso si el nombre del archivo tiene otra extensión', async () => {
  const converted = await convertAudio(sampleWavPath, 'opus', { bitrate: '96k' });
  createdFiles.push(converted.outputPath);

  const detected = await detectAudioFormat(converted.outputPath, 'nota_whatsapp.ogg');
  assert.equal(detected.format, 'opus');
  assert.equal(detected.codec, 'opus');
});

test('convertAudio rechaza formatos de destino inválidos', async () => {
  await assert.rejects(
    () => convertAudio(sampleWavPath, 'formato_invalido'),
    /Formato de destino no soportado/
  );
});
