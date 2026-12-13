import crypto from 'crypto';
import * as XLSX from 'xlsx';
import { Voter } from '../models/Voter.js';
import { Vote } from '../models/Vote.js';
import { Category } from '../models/Category.js';
import { isValidObjectId, sanitizeText, validateNonEmptyText } from '../utils/validators.js';
import { generateUniqueVoterCode, normalizeVoterName } from '../utils/voterUtils.js';

export async function listAdminVoters(req, res, next) {
  try {
    const query = {};
    if (req.query.status === 'active') query.isActive = true;
    if (req.query.status === 'inactive') query.isActive = false;

    const search = sanitizeText(req.query.search || '', 100);
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { voterCode: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [voters, votes, totalCategories] = await Promise.all([
      Voter.find(query).sort({ createdAt: -1 }).lean(),
      Vote.find().populate('category', 'title').lean(),
      Category.countDocuments(),
    ]);

    const votesByVoter = new Map();
    for (const v of votes) {
      const key = String(v.voter);
      if (!votesByVoter.has(key)) votesByVoter.set(key, []);
      votesByVoter.get(key).push({
        categoryId: v.category?._id || v.category,
        categoryTitle: v.category?.title || 'Award Category',
        votedAt: v.votedAt,
      });
    }

    // Track duplicate names so the admin UI can highlight identical-name voters
    const nameCounts = new Map();
    for (const v of voters) {
      nameCounts.set(v.normalizedName, (nameCounts.get(v.normalizedName) || 0) + 1);
    }

    const enriched = voters.map((v) => {
      const voterVotes = votesByVoter.get(String(v._id)) || [];
      return {
        ...v,
        votesCast: voterVotes.length,
        totalCategories,
        votedCategories: voterVotes,
        hasDuplicateName: (nameCounts.get(v.normalizedName) || 0) > 1,
      };
    });

    return res.json({ voters: enriched, totalCategories });
  } catch (err) {
    return next(err);
  }
}

export async function createAdminVoters(req, res, next) {
  try {
    // Supports either single { name, voterCode, isActive } or batch { entries: [{ name, voterCode }] }
    const entries = Array.isArray(req.body?.entries)
      ? req.body.entries
      : [{ name: req.body?.name, voterCode: req.body?.voterCode, isActive: req.body?.isActive }];

    if (entries.length === 0) {
      return res.status(400).json({ message: 'Provide at least one eligible voter name' });
    }

    const created = [];
    const errors = [];

    for (const entry of entries) {
      const nameCheck = validateNonEmptyText(entry?.name, 'Voter name', 2, 80);
      if (!nameCheck.valid) {
        errors.push({ name: entry?.name || '', error: nameCheck.error });
        continue;
      }

      let voterCode = sanitizeText(entry?.voterCode || '', 24).toUpperCase();
      if (voterCode) {
        const codeExists = await Voter.exists({ voterCode });
        if (codeExists) {
          errors.push({ name: nameCheck.value, error: `Voting code "${voterCode}" is already in use` });
          continue;
        }
      } else {
        voterCode = await generateUniqueVoterCode();
      }

      const voter = await Voter.create({
        name: nameCheck.value,
        normalizedName: normalizeVoterName(nameCheck.value),
        voterCode,
        isActive: entry?.isActive !== undefined ? Boolean(entry.isActive) : true,
        sessionKey: crypto.randomUUID(),
      });
      created.push(voter);
    }

    if (created.length === 0 && errors.length > 0) {
      return res.status(400).json({ message: errors[0].error, errors });
    }

    return res.status(201).json({
      createdCount: created.length,
      voters: created,
      errors,
    });
  } catch (err) {
    return next(err);
  }
}

function extractRowFields(row) {
  if (Array.isArray(row)) {
    return {
      name: row[0],
      voterCode: row[1],
      status: row[2],
    };
  }
  const lowered = {};
  for (const [k, v] of Object.entries(row || {})) {
    lowered[k.trim().toLowerCase()] = v;
  }
  return {
    name:
      lowered.name ??
      lowered['full name'] ??
      lowered.fullname ??
      lowered['voter name'] ??
      lowered.voter ??
      Object.values(lowered)[0],
    voterCode:
      lowered.votercode ??
      lowered['voter code'] ??
      lowered['voting code'] ??
      lowered.code ??
      '',
    status: lowered.status ?? lowered.active ?? lowered.isactive ?? '',
  };
}

export async function bulkUploadVoters(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a CSV or Excel (.xlsx/.xls) file' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return res.status(400).json({ message: 'Uploaded file contains no sheets' });
    }

    const sheet = workbook.Sheets[firstSheetName];
    let rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    // If sheet had only 1 row or no recognizable object keys, try header: 1 array mode
    if (rows.length === 0) {
      const arrayRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      rows = arrayRows.filter((r) => Array.isArray(r) && r.some((cell) => String(cell).trim() !== ''));
    } else {
      const firstRowKeys = Object.keys(rows[0]).map((k) => k.trim().toLowerCase());
      const hasKnownHeader = firstRowKeys.some((k) =>
        ['name', 'full name', 'fullname', 'voter name', 'voter'].includes(k)
      );
      if (!hasKnownHeader) {
        const arrayRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        rows = arrayRows.filter((r) => Array.isArray(r) && String(r[0] || '').trim() !== '');
      }
    }

    if (rows.length === 0) {
      return res.status(400).json({ message: 'No voter records found in the uploaded file' });
    }

    const added = [];
    const skipped = [];

    for (let i = 0; i < rows.length; i += 1) {
      const fields = extractRowFields(rows[i]);
      const rawName = String(fields.name ?? '').trim();

      // Skip accidental header row in array fallback mode
      if (i === 0 && ['name', 'full name', 'voter name'].includes(rawName.toLowerCase())) {
        continue;
      }

      const nameCheck = validateNonEmptyText(rawName, 'Voter name', 2, 80);
      if (!nameCheck.valid) {
        skipped.push({ row: i + 1, name: rawName, reason: nameCheck.error });
        continue;
      }

      let voterCode = sanitizeText(String(fields.voterCode ?? ''), 24).toUpperCase();
      if (voterCode) {
        const exists = await Voter.exists({ voterCode });
        if (exists) {
          skipped.push({
            row: i + 1,
            name: nameCheck.value,
            reason: `Duplicate voting code "${voterCode}"`,
          });
          continue;
        }
      } else {
        voterCode = await generateUniqueVoterCode();
      }

      const statusStr = String(fields.status ?? '').trim().toLowerCase();
      const isActive = !['false', '0', 'no', 'inactive', 'disabled'].includes(statusStr);

      const createdVoter = await Voter.create({
        name: nameCheck.value,
        normalizedName: normalizeVoterName(nameCheck.value),
        voterCode,
        isActive,
        sessionKey: crypto.randomUUID(),
      });

      added.push(createdVoter);
    }

    return res.status(201).json({
      addedCount: added.length,
      skippedCount: skipped.length,
      voters: added,
      skipped,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminVoter(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid voter ID' });
    }

    const voter = await Voter.findById(id);
    if (!voter) {
      return res.status(404).json({ message: 'Eligible voter not found' });
    }

    if (req.body?.name !== undefined) {
      const nameCheck = validateNonEmptyText(req.body.name, 'Voter name', 2, 80);
      if (!nameCheck.valid) {
        return res.status(400).json({ message: nameCheck.error });
      }
      voter.name = nameCheck.value;
      voter.normalizedName = normalizeVoterName(nameCheck.value);
    }

    if (req.body?.voterCode !== undefined) {
      const nextCode = sanitizeText(String(req.body.voterCode), 24).toUpperCase();
      if (!nextCode || nextCode.length < 3) {
        return res.status(400).json({ message: 'Voting code must be at least 3 characters' });
      }
      const duplicate = await Voter.findOne({ _id: { $ne: id }, voterCode: nextCode });
      if (duplicate) {
        return res.status(409).json({ message: `Voting code "${nextCode}" is already assigned` });
      }
      voter.voterCode = nextCode;
    }

    if (typeof req.body?.isActive === 'boolean') {
      voter.isActive = req.body.isActive;
    }

    await voter.save();
    return res.json({ voter });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAdminVoter(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid voter ID' });
    }

    const voter = await Voter.findById(id);
    if (!voter) {
      return res.status(404).json({ message: 'Eligible voter not found' });
    }

    await Promise.all([
      Vote.deleteMany({ voter: id }),
      Voter.deleteOne({ _id: id }),
    ]);

    return res.json({ message: 'Voter removed and associated votes cleared' });
  } catch (err) {
    return next(err);
  }
}
