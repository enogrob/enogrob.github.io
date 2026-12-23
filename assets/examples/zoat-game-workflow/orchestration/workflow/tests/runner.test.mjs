import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { runWorkflow, validateSelection, openAIProvider } from '../runner.mjs';

async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'zoat-workflow-'));
  await mkdir(path.join(root, 'orchestration/workflow'), { recursive: true });
  await mkdir(path.join(root, 'src'));
  await mkdir(path.join(root, 'orchestration/workflow/specialists'));
  for (const name of ['level_designer.zoat.rb', 'web_developer.zoat.rb'])
    await writeFile(path.join(root, 'orchestration/workflow/specialists', name), 'intention "Specialist ' + name + '"');
  const role = { path: 'game-development/level-designer.md', content: 'Level design reference', sha: 'fixture' };
  await writeFile(path.join(root, 'package.json'), '{"type":"module"}');
  await writeFile(path.join(root, 'orchestration/sources.json'), JSON.stringify({
    agency: { indexSha: 'fixture', catalog: [role], selected: [role] },
    webSkill: { content: 'Three.js guidance' }
  }));
  for (const name of ['director.zoat.rb', 'generation.zoat.rb'])
    await writeFile(path.join(root, 'orchestration/workflow', name), 'intention "Fixture"');
  await writeFile(path.join(root, 'src/game.js'), 'export const original = true;\n');
  await writeFile(path.join(root, 'src/index.html'), '<html></html>');
  return root;
}
function provider(code = 'export const generated = true;\n') {
  return async ({ stage, input }) => {
    assert.ok(input.zoat);
    if (stage === 'director') return { value: { roles: [{ path: 'game-development/level-designer.md', reason: 'layout' }] }, id: 'director' };
    if (stage === 'specialist') {
      assert.match(input.zoat, /level_designer/);
      assert.deepEqual(input.priorContributions, []);
      assert.deepEqual(input.missingInputs, ['game_rules']);
      return { value: 'Place three stones', id: 'specialist' };
    }
    assert.match(input.zoat, /web_developer/);
    assert.equal(input.contributions[0].output, 'Place three stones');
    assert.deepEqual(input.missingInputs, ['game_rules', 'visual_plan']);
    return { value: { code, summary: 'fixture' }, id: 'developer' };
  };
}
test('validates role membership and rejects duplicates', () => {
  const catalog = [{ path: 'a' }];
  assert.throws(() => validateSelection([{ path: 'unknown', reason: '' }], catalog));
  assert.throws(() => validateSelection([{ path: 'a', reason: '' }, { path: 'a', reason: '' }], catalog));
});
test('records contributions and bundles without replacing source', async () => {
  const root = await fixture();
  try {
    const result = await runWorkflow({ root, intent: 'Build an island', mode: 'mock', provider: provider() });
    assert.equal(result.trace.status, 'passed', result.trace.error);
    assert.equal(result.trace.checks.bundle, 'passed');
    assert.equal(result.trace.checks.browserPlaytest, 'not performed');
    assert.equal(await readFile(path.join(root, 'src/game.js'), 'utf8'), 'export const original = true;\n');
    assert.ok((await readFile(path.join(result.dir, 'explain.md'), 'utf8')).includes('Mock responses'));
    assert.equal(result.trace.events.filter(e => e.type === 'model_response').length, 3);
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('records syntax failure', async () => {
  const root = await fixture();
  try {
    const result = await runWorkflow({ root, intent: 'Build an island', mode: 'mock', provider: provider('const = ;') });
    assert.equal(result.trace.status, 'failed');
    assert.ok(result.trace.error);
    assert.equal(JSON.parse(await readFile(path.join(result.dir, 'trace.json'), 'utf8')).status, 'failed');
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('rejects unexpected entry imports', async () => {
  const root = await fixture();
  try {
    const result = await runWorkflow({ root, intent: 'Build an island', mode: 'mock', provider: provider("import 'node:fs';\n") });
    assert.equal(result.trace.status, 'failed');
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('live provider requires credentials', () => {
  assert.throws(() => openAIProvider({ apiKey: '', model: '' }), /OPENAI_API_KEY/);
});
test('API adapter handles a structured response without network', async () => {
  let request;
  const model = openAIProvider({ apiKey: 'test-only', model: 'test-model', fetchImpl: async (_, options) => {
    request = JSON.parse(options.body);
    return { ok: true, json: async () => ({ status: 'completed', id: 'fixture', output: [
      { content: [{ type: 'output_text', text: '{"roles":[]}' }] }
    ] }) };
  } });
  const result = await model({ instructions: 'Select', input: {}, schema: { type: 'object' } });
  assert.deepEqual(result.value, { roles: [] });
  assert.equal(request.store, false);
  assert.equal(request.model, 'test-model');
});

test('loads each selected specialist script and passes contributions to the developer', async () => {
  const root = await fixture();
  try {
    const names = ['game_designer', 'level_designer', 'technical_artist'];
    const slugs = ['game-designer', 'level-designer', 'technical-artist'];
    const roles = slugs.map(slug => ({
      path: 'game-development/' + slug + '.md', content: 'Role ' + slug, sha: slug
    }));
    const sourcesFile = path.join(root, 'orchestration/sources.json');
    await writeFile(sourcesFile, JSON.stringify({
      agency: { indexSha: 'fixture', catalog: roles, selected: roles },
      webSkill: { content: 'Three.js guidance' }
    }));
    for (const name of names) {
      await writeFile(path.join(root, 'orchestration/workflow/specialists', name + '.zoat.rb'),
        'intention "' + name + '"');
    }
    const seen = [];
    const provider = async ({ stage, input }) => {
      if (stage === 'director') return { value: { roles: [...roles].reverse().map(r => ({ path: r.path, reason: 'Relevant' })) } };
      if (stage === 'specialist') {
        const index = roles.findIndex(r => r.path === input.role);
        assert.match(input.zoat, new RegExp(names[index]));
        assert.deepEqual(input.priorContributions.map(c => c.output), names.slice(0, index).map(n => 'Contribution ' + n));
        assert.deepEqual(input.missingInputs, []);
        seen.push(input.role);
        return { value: 'Contribution ' + names[index] };
      }
      assert.match(input.zoat, /web_developer/);
      assert.deepEqual(input.contributions.map(c => c.script), names.map(n => n + '.zoat.rb'));
      assert.equal(input.contributions.length, 3);
      assert.deepEqual(input.contributions.map(c => c.kind), ['game_rules', 'level_plan', 'visual_plan']);
      assert.deepEqual(input.missingInputs, []);
      return { value: { code: 'export const game = true;', summary: 'Fixture' } };
    };
    const result = await runWorkflow({ root, intent: 'Build an island', mode: 'mock', provider });
    assert.equal(result.trace.status, 'passed', result.trace.error);
    assert.deepEqual(seen, roles.map(r => r.path));
    assert.equal(result.trace.events.filter(e => e.type === 'specialist_script_loaded').length, 3);
    const handoffs = result.trace.events.filter(e => e.type === 'handoff');
    assert.deepEqual(handoffs.map(e => e.inputs.length), [0, 1, 2, 3]);
    assert.equal(handoffs.at(-1).recipient, 'web_game_developer');
    const persisted = JSON.parse(await readFile(path.join(result.dir, 'contributions.json'), 'utf8'));
    const receipts = result.trace.events.filter(e => e.type === 'contribution_received');
    assert.deepEqual(handoffs.at(-1).inputs.map(i => i.sha256), receipts.map(i => i.sha256));
    assert.deepEqual(persisted.map(c => c.kind), ['game_rules', 'level_plan', 'visual_plan']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('records a failure when a selected specialist script is missing', async () => {
  const root = await fixture();
  try {
    await rm(path.join(root, 'orchestration/workflow/specialists/level_designer.zoat.rb'));
    const result = await runWorkflow({ root, intent: 'Build an island', mode: 'mock', provider: provider() });
    assert.equal(result.trace.status, 'failed');
    assert.match(result.trace.error, /level_designer/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('does not invoke skipped roles and reports missing contributions to later specialists', async () => {
  const root = await fixture();
  try {
    const roles = ['game-designer', 'technical-artist'].map(slug => ({
      path: 'game-development/' + slug + '.md', content: 'Role ' + slug
    }));
    await writeFile(path.join(root, 'orchestration/sources.json'), JSON.stringify({
      agency: { indexSha: 'fixture', catalog: roles, selected: roles }, webSkill: { content: 'guidance' }
    }));
    for (const name of ['game_designer', 'technical_artist'])
      await writeFile(path.join(root, 'orchestration/workflow/specialists', name + '.zoat.rb'), 'intention "Fixture"');
    const seen = [];
    const provider = async ({ stage, input }) => {
      if (stage === 'director') return { value: { roles: [...roles].reverse().map(r => ({ path: r.path, reason: 'Relevant' })) } };
      if (stage === 'specialist') {
        seen.push(input.kind);
        if (input.kind === 'visual_plan') {
          assert.deepEqual(input.priorContributions.map(c => c.output), ['Rules']);
          assert.deepEqual(input.missingInputs, ['level_plan']);
        }
        return { value: input.kind === 'game_rules' ? 'Rules' : 'Visuals' };
      }
      assert.deepEqual(input.contributions.map(c => c.kind), ['game_rules', 'visual_plan']);
      assert.deepEqual(input.missingInputs, ['level_plan']);
      return { value: { code: 'export const game = true;', summary: 'Fixture' } };
    };
    const result = await runWorkflow({ root, intent: 'Build an island', mode: 'mock', provider });
    assert.equal(result.trace.status, 'passed', result.trace.error);
    assert.deepEqual(seen, ['game_rules', 'visual_plan']);
  } finally { await rm(root, { recursive: true, force: true }); }
});
