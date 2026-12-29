/**
 * Tests for CV editor (add/edit/delete)
 */
describe('Editor.CV', function () {

  var savedArgs;

  beforeEach(function () {
    savedArgs = null;
    MockFetch.install();
    window.CMS.token = 'test-token';
    window.CMS.isAdmin = true;
    if (window.CMS._clearShaCache) window.CMS._clearShaCache();

    // Stub saveData to capture arguments
    window.CMS._origSaveData = window.CMS.saveData;
    window.CMS.saveData = function (file, data) {
      savedArgs = { file: file, data: JSON.parse(JSON.stringify(data)) };
      return Promise.resolve({ content: { sha: 'test' } });
    };

    // Stub renderers to no-op
    window.ContentLoader._origRenderCV = window.ContentLoader.renderCV;
    window.ContentLoader.renderCV = function () { return Promise.resolve(); };
  });

  afterEach(function () {
    MockFetch.uninstall();
    window.CMS.saveData = window.CMS._origSaveData;
    window.ContentLoader.renderCV = window.ContentLoader._origRenderCV;
    // Clean up any modals
    var overlay = document.getElementById('cmsEditorOverlay');
    if (overlay) overlay.remove();
  });

  function load() {
    window.ContentLoader.setCache('cv.json', { entries: [
      { id: 'a', years: '2020', text: 'A' }, { id: 'b', years: '2010', text: 'B' }
    ] });
  }
  function wait() { return new Promise(function (resolve) { setTimeout(resolve, 50); }); }
  function field(name) { return document.getElementById('cms-field-' + name); }
  function ids() { return savedArgs.data.entries.map(function (e) { return e.id; }).join(); }

  it('addCV puts a new entry at the top by default', function () {
    load();
    window.Editor.addCV();
    return wait().then(function () {
      field('years').value = '2026';
      field('text').value = 'New';
      document.getElementById('cmsEditorSave').click();
      return wait();
    }).then(function () {
      assert.equal(savedArgs.file, 'cv.json');
      assert.equal(savedArgs.data.entries.length, 3);
      assert.equal(savedArgs.data.entries[0].text, 'New');
      assert.equal(savedArgs.data.entries[0].years, '2026');
      assert.ok(savedArgs.data.entries[0].id, 'New entry should have an id');
    });
  });

  it('editCV updates an entry and can move it', function () {
    load();
    window.Editor.editCV('b');
    return wait().then(function () {
      assert.equal(field('text').value, 'B');
      assert.equal(field('cv-order').value, '2');
      field('text').value = 'B2';
      field('cv-order').value = '1';
      document.getElementById('cmsEditorSave').click();
      return wait();
    }).then(function () {
      assert.equal(ids(), 'b,a');
      assert.equal(savedArgs.data.entries[0].text, 'B2');
    });
  });

  it('deleteCV removes an entry by id', function () {
    load();
    window.Editor.deleteCV('a');
    return wait().then(function () { assert.equal(ids(), 'b'); });
  });
});
