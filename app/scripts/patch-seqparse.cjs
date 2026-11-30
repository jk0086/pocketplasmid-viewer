const fs = require('node:fs');
const crypto = require('node:crypto');
const file = require.resolve('seqparse');
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const original = '8738059073222186f3689d35e8fc9fb934fc1464c071ebb30be76511f117d0c1';
const patched = 'da01d088ff01bd00996aa434add2101c65529a213954034038632ff738954c89';
const input = fs.readFileSync(file, 'utf8');
if (sha(input) !== patched) {
  if (sha(input) !== original) throw Error('Unrecognized seqparse distribution');
  const result = input.replace('b.Features.Feature.forEach(function (feature) {', [
    'var features = b.Features && b.Features.Feature;',
    '            if (features && !Array.isArray(features))',
    '                features = [features];',
    '            (features || []).forEach(function (feature) {',
  ].join('\n')) + '\n';
  if (sha(result) !== patched) throw Error('Singleton patch verification failed');
  fs.writeFileSync(file, result);
}
console.log('seqparse 0.2.2 patch verified', patched);
