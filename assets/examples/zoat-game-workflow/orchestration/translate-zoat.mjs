import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { openAIProvider } from './workflow/runner.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFile(path.join(root, 'orchestration/workflow', name), 'utf8');
if (!process.argv.includes('--execute')) {
  console.error('Usage: node orchestration/translate-zoat.mjs --execute');
  process.exit(2);
}
try {
  const provider = openAIProvider();
  const [skill, source, prompt] = await Promise.all([
    read('zoat-lang-iop.md'), read('skill-source.json'), read('translation-prompt.md')
  ]);
  const str = { type: 'string' };
  const properties = { director: str, generation: str, qualifications: str };
  const schema = { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
  const result = await provider({
    instructions: 'Translate the request using the supplied ZOAT Lang IOP guidance. Return two Ruby-shaped semantic representations, with English intentions, and qualifications. Do not claim execution. Do not use Markdown fences inside the scripts.',
    input: { request: prompt, skill, source: JSON.parse(source) }, schema
  });
  const { director, generation, qualifications } = result.value;
  if (![director, generation, qualifications].every(x => typeof x === 'string' && x.trim()) ||
      [director, generation].some(x => x.includes('\x60\x60\x60'))) throw Error('Invalid translation response');
  const dir = path.join(root, 'orchestration/runs', 'translation-' + randomUUID());
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'director.zoat.rb'), director + '\n');
  await writeFile(path.join(dir, 'generation.zoat.rb'), generation + '\n');
  await writeFile(path.join(dir, 'report.json'), JSON.stringify({
    modelResponseId: result.id, skill: JSON.parse(source), qualifications,
    rubySyntax: 'not checked', semanticReview: 'pending', execution: 'not performed'
  }, null, 2) + '\n');
  console.log('Translation proposals saved to ' + dir);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
