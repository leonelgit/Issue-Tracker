const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function () {
  let testId; // store a valid _id for update/delete tests

  suite('POST /api/issues/{project}', function () {

    test('Create an issue with every field', function (done) {
      chai.request(server)
        .post('/api/issues/testproject')
        .send({
          issue_title: 'Full Issue',
          issue_text: 'This issue has every field',
          created_by: 'Tester',
          assigned_to: 'Dev',
          status_text: 'In progress',
        })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.issue_title, 'Full Issue');
          assert.equal(res.body.issue_text, 'This issue has every field');
          assert.equal(res.body.created_by, 'Tester');
          assert.equal(res.body.assigned_to, 'Dev');
          assert.equal(res.body.status_text, 'In progress');
          assert.isTrue(res.body.open);
          assert.property(res.body, '_id');
          assert.property(res.body, 'created_on');
          assert.property(res.body, 'updated_on');
          testId = res.body._id;
          done();
        });
    });

    test('Create an issue with only required fields', function (done) {
      chai.request(server)
        .post('/api/issues/testproject')
        .send({
          issue_title: 'Required Only',
          issue_text: 'Only required fields',
          created_by: 'Tester',
        })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.issue_title, 'Required Only');
          assert.equal(res.body.assigned_to, '');
          assert.equal(res.body.status_text, '');
          assert.isTrue(res.body.open);
          assert.property(res.body, '_id');
          done();
        });
    });

    test('Create an issue with missing required fields', function (done) {
      chai.request(server)
        .post('/api/issues/testproject')
        .send({
          issue_title: 'Missing Fields',
        })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.error, 'required field(s) missing');
          done();
        });
    });
  });

  suite('GET /api/issues/{project}', function () {

    test('View issues on a project', function (done) {
      chai.request(server)
        .get('/api/issues/testproject')
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          assert.isAbove(res.body.length, 0);
          done();
        });
    });

    test('View issues on a project with one filter', function (done) {
      chai.request(server)
        .get('/api/issues/testproject')
        .query({ open: 'true' })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          res.body.forEach(issue => assert.isTrue(issue.open));
          done();
        });
    });

    test('View issues on a project with multiple filters', function (done) {
      chai.request(server)
        .get('/api/issues/testproject')
        .query({ open: 'true', created_by: 'Tester' })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          res.body.forEach(issue => {
            assert.isTrue(issue.open);
            assert.equal(issue.created_by, 'Tester');
          });
          done();
        });
    });
  });

  suite('PUT /api/issues/{project}', function () {

    test('Update one field on an issue', function (done) {
      chai.request(server)
        .put('/api/issues/testproject')
        .send({ _id: testId, issue_title: 'Updated Title' })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.result, 'successfully updated');
          assert.equal(res.body._id, testId);
          done();
        });
    });

    test('Update multiple fields on an issue', function (done) {
      chai.request(server)
        .put('/api/issues/testproject')
        .send({ _id: testId, issue_title: 'Multi Update', issue_text: 'Updated text', open: false })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.result, 'successfully updated');
          assert.equal(res.body._id, testId);
          done();
        });
    });

    test('Update an issue with missing _id', function (done) {
      chai.request(server)
        .put('/api/issues/testproject')
        .send({ issue_title: 'No ID' })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.error, 'missing _id');
          done();
        });
    });

    test('Update an issue with no fields to update', function (done) {
      chai.request(server)
        .put('/api/issues/testproject')
        .send({ _id: testId })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.error, 'no update field(s) sent');
          assert.equal(res.body._id, testId);
          done();
        });
    });

    test('Update an issue with an invalid _id', function (done) {
      chai.request(server)
        .put('/api/issues/testproject')
        .send({ _id: 'invalid_id_000', issue_title: 'Ghost Update' })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.error, 'could not update');
          assert.equal(res.body._id, 'invalid_id_000');
          done();
        });
    });
  });

  suite('DELETE /api/issues/{project}', function () {

    test('Delete an issue', function (done) {
      // Create a fresh issue to delete
      chai.request(server)
        .post('/api/issues/testproject')
        .send({ issue_title: 'To Delete', issue_text: 'Will be deleted', created_by: 'Tester' })
        .end(function (err, res) {
          const idToDelete = res.body._id;
          chai.request(server)
            .delete('/api/issues/testproject')
            .send({ _id: idToDelete })
            .end(function (err2, res2) {
              assert.equal(res2.status, 200);
              assert.equal(res2.body.result, 'successfully deleted');
              assert.equal(res2.body._id, idToDelete);
              done();
            });
        });
    });

    test('Delete an issue with an invalid _id', function (done) {
      chai.request(server)
        .delete('/api/issues/testproject')
        .send({ _id: 'invalid_id_000' })
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.error, 'could not delete');
          assert.equal(res.body._id, 'invalid_id_000');
          done();
        });
    });

    test('Delete an issue with missing _id', function (done) {
      chai.request(server)
        .delete('/api/issues/testproject')
        .send({})
        .end(function (err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.error, 'missing _id');
          done();
        });
    });
  });
});
