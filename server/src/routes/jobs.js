import { Router } from 'express';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import { protect, allow } from '../middleware/auth.js';

const r = Router();

// Safely escape special regex characters
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET: Search and filter approved jobs
r.get('/', async (req, res, next) => {
  try {
    const filter = { status: 'approved' };

    const { q, location, type, category, skill } = req.query;

    if (q?.trim()) {
      const searchRegex = new RegExp(escapeRegex(q.trim()), 'i');

      filter.$or = [
        { title: searchRegex },
        { company: searchRegex },
        { description: searchRegex },
        { location: searchRegex },
        { category: searchRegex },
        { skills: searchRegex }
      ];
    }

    if (location?.trim()) {
      filter.location = {
        $regex: escapeRegex(location.trim()),
        $options: 'i'
      };
    }

    if (type && type !== 'All') {
      filter.type = type;
    }

    if (category && category !== 'All') {
      filter.category = {
        $regex: `^${escapeRegex(category.trim())}$`,
        $options: 'i'
      };
    }

    if (skill?.trim()) {
      filter.skills = {
        $regex: escapeRegex(skill.trim()),
        $options: 'i'
      };
    }

    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ jobs });
  } catch (e) {
    next(e);
  }
});

// GET: Recruiter's own jobs / all jobs for admin
r.get(
  '/mine',
  protect,
  allow('recruiter', 'admin'),
  async (req, res, next) => {
    try {
      const filter = req.user.role === 'admin'
        ? {}
        : { postedBy: req.user.id };

      const jobs = await Job.find(filter)
        .sort({ createdAt: -1 });

      res.json({ jobs });
    } catch (e) {
      next(e);
    }
  }
);

// POST: Create a job - automatically approved
r.post(
  '/',
  protect,
  allow('recruiter'),
  async (req, res, next) => {
    try {
      const {
        title,
        company,
        location,
        description,
        type,
        category,
        requirements,
        salary,
        skills
      } = req.body;

      if (!title || !company || !location || !description) {
        return res.status(400).json({
          message: 'Title, company, location and description are required'
        });
      }

      const job = await Job.create({
        title,
        company,
        location,
        description,
        type,
        category,
        requirements,
        salary,
        skills,
        postedBy: req.user.id,
        status: 'approved'
      });

      res.status(201).json({ job });
    } catch (e) {
      next(e);
    }
  }
);

// PUT: Update a job
r.put(
  '/:id',
  protect,
  allow('recruiter', 'admin'),
  async (req, res, next) => {
    try {
      const job = await Job.findById(req.params.id);

      if (!job) {
        return res.status(404).json({
          message: 'Job not found'
        });
      }

      if (
        req.user.role !== 'admin' &&
        !job.postedBy.equals(req.user.id)
      ) {
        return res.status(403).json({
          message: 'Not your listing'
        });
      }

      const fields = [
        'title',
        'company',
        'location',
        'type',
        'category',
        'description',
        'requirements',
        'salary',
        'skills'
      ];

      fields.forEach((key) => {
        if (req.body[key] !== undefined) {
          job[key] = req.body[key];
        }
      });

      await job.save();

      res.json({ job });
    } catch (e) {
      next(e);
    }
  }
);

// DELETE: Delete a job and its applications
r.delete(
  '/:id',
  protect,
  allow('recruiter', 'admin'),
  async (req, res, next) => {
    try {
      const job = await Job.findById(req.params.id);

      if (!job) {
        return res.status(404).json({
          message: 'Job not found'
        });
      }

      if (
        req.user.role !== 'admin' &&
        !job.postedBy.equals(req.user.id)
      ) {
        return res.status(403).json({
          message: 'Not your listing'
        });
      }

      await Application.deleteMany({ job: job.id });
      await job.deleteOne();

      res.json({ message: 'Job deleted' });
    } catch (e) {
      next(e);
    }
  }
);

export default r;