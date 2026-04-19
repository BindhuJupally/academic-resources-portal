import Metadata from '../models/metadata.js';
import QuestionPaper from '../models/questionPaper.js';

export const getMetadata = async (req, res) => {
  try {
    const metadata = await Metadata.find({}).sort({ value: 1 });
    // Group by type
    const grouped = metadata.reduce((acc, curr) => {
      if (!acc[curr.type]) acc[curr.type] = [];
      acc[curr.type].push({ id: curr._id, value: curr.value });
      return acc;
    }, {});
    res.json(grouped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const addMetadata = async (req, res) => {
  try {
    const { type, value } = req.body;
    if (!type || !value) return res.status(400).json({ error: 'Type and value are required' });

    // Validate metadata type
    const validTypes = ['regulation', 'course', 'branch', 'examination', 'paperType'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid metadata type. Must be one of: ${validTypes.join(', ')}` });
    }

    // Trim and validate value
    const trimmedValue = value.trim();
    if (trimmedValue === '') {
      return res.status(400).json({ error: 'Value cannot be empty' });
    }

    const newItem = new Metadata({ type, value: trimmedValue });
    await newItem.save();
    res.status(201).json(newItem);
  } catch (err) {
    // Handle duplicate key error
    if (err.code === 11000) {
      return res.status(409).json({ error: 'This value already exists for this type' });
    }
    res.status(500).json({ error: err.message });
  }
};

export const updateMetadata = async (req, res) => {
  try {
    const { type, id } = req.params;
    const { value } = req.body;
    if (!value) return res.status(400).json({ error: 'New value is required' });

    // Validate metadata type
    const validTypes = ['regulation', 'course', 'branch', 'examination', 'paperType'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid metadata type. Must be one of: ${validTypes.join(', ')}` });
    }

    const item = await Metadata.findById(id);
    if (!item) return res.status(404).json({ error: 'Metadata item not found' });

    // Verify the item belongs to the specified type
    if (item.type !== type) {
      return res.status(400).json({ error: 'Metadata type does not match the item' });
    }

    const oldValue = item.value;
    const trimmedValue = value.trim();
    if (trimmedValue === '') {
      return res.status(400).json({ error: 'Value cannot be empty' });
    }

    item.value = trimmedValue;
    await item.save();

    // Consistency: Update existing question papers to use the new string value
    // This is necessary because papers store metadata as strings, not references.
    await QuestionPaper.updateMany(
      { [type]: oldValue },
      { $set: { [type]: trimmedValue } }
    );

    res.json(item);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'This value already exists for this type' });
    }
    res.status(500).json({ error: err.message });
  }
};

export const deleteMetadata = async (req, res) => {
  try {
    const { type, id } = req.params;

    // Validate metadata type
    const validTypes = ['regulation', 'course', 'branch', 'examination', 'paperType'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid metadata type. Must be one of: ${validTypes.join(', ')}` });
    }

    const item = await Metadata.findById(id);
    if (!item) return res.status(404).json({ error: 'Metadata item not found' });

    // Verify the item belongs to the specified type
    if (item.type !== type) {
      return res.status(400).json({ error: 'Metadata type does not match the item' });
    }

    // Check if any question papers use this metadata value
    const usageCount = await QuestionPaper.countDocuments({
      [type]: item.value,
      deleted: false
    });

    // Block deletion if papers use this option
    if (usageCount > 0) {
      return res.status(409).json({
        error: `Cannot delete: ${usageCount} paper(s) use this option. Please delete those papers first.`,
        usageCount
      });
    }

    // Delete the metadata item only if no papers use it
    await Metadata.findByIdAndDelete(id);
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
