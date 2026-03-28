'use strict';

// In-memory store: { [project]: { [_id]: issue } }
const projects = {};

let idCounter = 1;
function generateId() {
  return String(Date.now()) + String(idCounter++);
}

module.exports = function (app) {

  app.route('/api/issues/:project')

    .get(function (req, res) {
      const project = req.params.project;
      const store = projects[project] || {};
      let issues = Object.values(store);

      // Filter by any query params provided
      const filters = req.query;
      for (const key of Object.keys(filters)) {
        const val = filters[key];
        issues = issues.filter(issue => {
          // open is boolean stored, query comes as string
          if (key === 'open') return String(issue[key]) === val;
          return String(issue[key]) === String(val);
        });
      }

      res.json(issues);
    })

    .post(function (req, res) {
      const project = req.params.project;
      const { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;

      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }

      if (!projects[project]) projects[project] = {};

      const _id = generateId();
      const now = new Date();
      const issue = {
        _id,
        issue_title,
        issue_text,
        created_by,
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        created_on: now,
        updated_on: now,
        open: true,
      };

      projects[project][_id] = issue;
      res.json(issue);
    })

    .put(function (req, res) {
      const project = req.params.project;
      const { _id, ...fields } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      // Remove empty string fields
      const updates = {};
      for (const key of Object.keys(fields)) {
        if (fields[key] !== '' && fields[key] !== undefined) {
          updates[key] = fields[key];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.json({ error: 'no update field(s) sent', _id });
      }

      const store = projects[project] || {};
      const issue = store[_id];

      if (!issue) {
        return res.json({ error: 'could not update', _id });
      }

      // Handle open field: if passed as string 'false', convert to boolean
      if ('open' in updates) {
        updates.open = updates.open === 'false' ? false : Boolean(updates.open);
      }

      Object.assign(issue, updates, { updated_on: new Date() });
      res.json({ result: 'successfully updated', _id });
    })

    .delete(function (req, res) {
      const project = req.params.project;
      const { _id } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      const store = projects[project] || {};

      if (!store[_id]) {
        return res.json({ error: 'could not delete', _id });
      }

      delete store[_id];
      res.json({ result: 'successfully deleted', _id });
    });

};
