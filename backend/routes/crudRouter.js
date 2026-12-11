const express = require('express');
const mongoose = require('mongoose');

function createCrudRouter(Model, writableFields, validateFields) {
  const router = express.Router();

  function getWritableFields(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return null;
    }

    return writableFields.reduce((fields, field) => {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        fields[field] = body[field];
      }
      return fields;
    }, {});
  }

  function hasValidId(id) {
    return mongoose.isObjectIdOrHexString(id);
  }

  router.get('/', async (req, res) => {
    const records = await Model.find().sort({ createdAt: -1 });
    res.json(records);
  });

  router.post('/', async (req, res) => {
    const fields = getWritableFields(req.body);
    if (fields === null) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }
    if (validateFields) {
      const validationError = await validateFields(fields);
      if (validationError) {
        return res.status(400).json({ error: validationError });
      }
    }

    const record = await Model.create(fields);
    return res.status(201).json(record);
  });

  router.get('/:id', async (req, res) => {
    if (!hasValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid record ID' });
    }

    const record = await Model.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    return res.json(record);
  });

  router.patch('/:id', async (req, res) => {
    if (!hasValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid record ID' });
    }

    const fields = getWritableFields(req.body);
    if (fields === null) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }
    if (Object.keys(fields).length === 0) {
      return res.status(400).json({ error: 'No editable fields provided' });
    }
    if (validateFields) {
      const validationError = await validateFields(fields);
      if (validationError) {
        return res.status(400).json({ error: validationError });
      }
    }

    const record = await Model.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    record.set(fields);
    await record.save();
    return res.json(record);
  });

  router.delete('/:id', async (req, res) => {
    if (!hasValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid record ID' });
    }

    const record = await Model.findByIdAndDelete(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    return res.status(204).end();
  });

  return router;
}

module.exports = createCrudRouter;
