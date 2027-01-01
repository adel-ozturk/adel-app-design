/* Adel App Design System: export, import and delete for one app's own data.
   Usage: var backup = AdelBackup.create({ stateKey: 'my_app_state', schema: 1 }); */
(function (global) {
  'use strict';

  function create(opts) {
    var stateKey = opts.stateKey;
    var schema = opts.schema || 1;
    var messages = Object.assign({
      invalidJson: 'This file is not valid JSON.',
      wrongApp: 'This backup belongs to a different app.',
      newerSchema: 'This backup was made by a newer version of the app.',
      emptyData: 'This backup has no data in it.'
    }, opts.messages || {});

    function exportBackup() {
      var payload = {
        app: stateKey,
        schema: schema,
        exportedAt: new Date().toISOString(),
        data: JSON.parse(localStorage.getItem(stateKey) || '{}')
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = stateKey + '-' + payload.exportedAt.slice(0, 10) + '.json';
      link.click();
      setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
    }

    // Rejects with a message you can show to the user. Current data changes only if every check passes.
    function importBackup(file) {
      return file.text().then(function (text) {
        var payload;
        try {
          payload = JSON.parse(text);
        } catch (_e) {
          throw new Error(messages.invalidJson);
        }
        if (!payload || payload.app !== stateKey) throw new Error(messages.wrongApp);
        if (!Number.isInteger(payload.schema) || payload.schema > schema) {
          throw new Error(messages.newerSchema);
        }
        if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
          throw new Error(messages.emptyData);
        }
        localStorage.setItem(stateKey, JSON.stringify(payload.data));
        return payload.data;
      });
    }

    function deleteAll() {
      localStorage.removeItem(stateKey);
    }

    return { exportBackup: exportBackup, importBackup: importBackup, deleteAll: deleteAll };
  }

  global.AdelBackup = { create: create };
})(window);
