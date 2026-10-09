const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
function load(file, mocks = {}) {
  const absolute = path.resolve(file);
  const output = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  const localRequire = (name) => {
    if (name in mocks) return mocks[name];
    if (name.startsWith('@/')) return load('src/' + name.slice(2) + '.ts', mocks);
    if (name.startsWith('.')) return load(path.resolve(path.dirname(absolute), name + '.ts'), mocks);
    return require(name);
  };
  new Function('require', 'module', 'exports', output)(localRequire, module, module.exports);
  return module.exports;
}
const logic = load('src/components/form-management/conditionalLogic.ts');
const builder = load('src/components/form-management/builder/formBuilder.ts');
const adapter = load('src/components/form-management/builder/formDraftAdapter.ts');
const rule = (action = 'show', source = 'A', operator = 'equals', value = 'true') => ({ source_field_code: source, action, operator, compare_value: value });
const a = { ...builder.createField('yes_no', 1), field_code: 'A' };
const b = { ...builder.createField('text', 2), field_code: 'B', is_required: true, conditions: [rule()] };
const c = { ...builder.createField('text', 3), field_code: 'C', conditions: [rule('enable', 'B', 'is_not_empty', '')] };
const draft = { code: 'TEST', name: 'Test', version_name: 'V1', description: '', sections: [{ id: 's1', label: 'One', fields: [a] }, { id: 's2', label: 'Two', fields: [b, c] }] };
test('all operators, false/zero, empty and checkbox answers', () => {
  const cases = [['equals', false, 'false', true], ['not_equals', false, 'true', true], ['equals', 0, '0', true], ['contains', ['x', 'y'], 'y', true], ['not_contains', ['x'], 'y', true], ['contains', 'hello', 'ell', true], ['greater_than', 3, '2', true], ['greater_than_or_equal', 2, '2', true], ['less_than', 1, '2', true], ['less_than_or_equal', 2, '2', true], ['is_empty', [], '', true], ['is_not_empty', false, '', true], ['not_equals', undefined, 'x', false], ['greater_than', 'bad', '2', false]];
  for (const [operator, value, compare, expected] of cases) assert.equal(logic.matchesCondition(rule('show', 'A', operator, compare), value), expected, operator);
});
test('cross-section chains clear inactive data and omit hidden/disabled required questions', () => {
  const answers = { section_1: { A: false }, section_2: { B: 'stale', C: 'stale' } };
  const states = logic.resolveConditions(draft, answers);
  assert.equal(states.get('B').visible, false);
  assert.equal(states.get('C').enabled, false);
  assert.deepEqual(logic.activeAnswers(draft, answers), { section_1: { A: false }, section_2: {} });
  let schema = builder.toRjsfSchema(draft, answers).schema;
  assert.equal(schema.properties.section_2.properties.B, undefined);
  assert.deepEqual(schema.properties.section_2.required, []);
  schema = builder.toRjsfSchema(draft, { section_1: { A: true } }).schema;
  assert.deepEqual(schema.properties.section_2.required, ['B']);
});
test('hide/disable override show/enable; false conditions restore state', () => {
  const local = { ...draft, sections: [{ fields: [a, { ...b, conditions: [rule('show'), rule('hide')] }, { ...c, conditions: [rule('disable')] }] }] };
  let states = logic.resolveConditions(local, { section_1: { A: true } });
  assert.equal(states.get('B').visible, false);
  assert.equal(states.get('C').enabled, false);
  states = logic.resolveConditions(local, { section_1: { A: false } });
  assert.equal(states.get('C').enabled, true);
});
test('invalid dependencies and cycles prevent saving', () => {
  assert.deepEqual(logic.conditionErrors(draft), []);
  assert.ok(logic.conditionErrors({ ...draft, sections: [{ fields: [b] }] }).length);
  assert.ok(logic.conditionErrors({ ...draft, sections: [{ fields: [{ ...a, conditions: [rule('show', 'B')] }, b] }] }).length);
});
test('API adapter restores conditions using new field IDs', () => {
  const field = (id, code, conditions = []) => ({ ...a, id, field_code: code, form_field_options: [], form_field_validations: [], form_field_scoring: null, form_field_conditions_form_field_conditions_source_field_idToform_fields: conditions });
  const version = { name: 'V1', form_sections: [{ id: 's', label: 'S', form_fields: [field('new-a', 'A', [{ target_field_id: 'new-b', action_type: 'show', operator: 'equals', compare_value: 'true' }]), field('new-b', 'B')] }] };
  const result = adapter.versionToDraft({ ...draft, tags: [] }, version);
  assert.deepEqual(result.sections[0].fields[1].conditions, [rule()]);
});
test('update persists conditions against replacement IDs and reloads saved version', async () => {
  const calls = [];
  const version = { id: 'v', form_sections: [{ form_fields: [{ id: 'new-a', field_code: 'A' }, { id: 'new-b', field_code: 'B' }, { id: 'new-c', field_code: 'C' }] }] };
  const apiClient = {
    put: async (url, body) => { calls.push({ url, body }); return { data: url.endsWith('/schema') ? version : { id: 'f' } }; },
    post: async (url, body) => { calls.push({ url, body }); return { data: {} }; },
    get: async (url) => { calls.push({ url }); return { data: version }; },
  };
  const service = load('src/services/formManagementService.ts', { './apiClient': { apiClient } });
  const input = { ...draft, version_description: '', sections: draft.sections.map((section) => ({ ...section, description: '' })) };
  const result = await service.updateCompleteForm({ form_id: 'f', version_id: 'v', draft: input });
  const saved = calls.find((call) => call.url === '/form-builder/fields/new-a/conditions');
  assert.equal(saved.body.target_field_id, 'new-b');
  assert.equal(saved.body.action_type, 'show');
  assert.equal(saved.body.compare_value, 'true');
  assert.equal(result.version, version);
  assert.ok(calls.some((call) => call.url === '/form-builder/versions/v'));
});
test('creation writes rules only after every field exists; API errors propagate', async () => {
  const calls = [];
  let fieldNumber = 0;
  let fail = false;
  const apiClient = { post: async (url, body) => {
    calls.push({ url, body });
    if (url === '/form-builder/forms') return { data: { id: 'f', versions: [{ id: 'v', version_no: 1 }] } };
    if (url.endsWith('/sections')) return { data: { id: 's' } };
    if (url.endsWith('/fields')) return { data: { id: `new-${++fieldNumber}`, field_code: body.field_code } };
    if (url.endsWith('/conditions') && fail) throw new Error('Network failure');
    return { data: {} };
  }, put: async () => ({ data: {} }) };
  const service = load('src/services/formManagementService.ts', { './apiClient': { apiClient } });
  const input = { draft: { ...draft, version_description: '', sections: draft.sections.map((section) => ({ ...section, description: '' })) }, form_status_id: 'draft', version_status_id: 'draft' };
  await service.createCompleteForm(input);
  const firstRule = calls.findIndex((call) => call.url.endsWith('/conditions'));
  assert.equal(calls.slice(0, firstRule).filter((call) => call.url.endsWith('/fields')).length, 3);
  assert.equal(calls[firstRule].body.target_field_id, 'new-2');
  fail = true;
  await assert.rejects(service.createCompleteForm(input), /Network failure/);
});
