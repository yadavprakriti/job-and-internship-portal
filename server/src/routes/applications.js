import { Router } from 'express';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import { protect, allow } from '../middleware/auth.js';

const r = Router();

// Candidate applies for a job
r.post(
  '/',
  protect,
  allow('candidate'),
  async (req, res, next) => {
    try {
      const job = await Job.findOne({
        _id: req.body.jobId,
        status: 'approved'
      });

      if (!job) {
        return res.status(404).json({
          message: 'Job unavailable'
        });
      }

      if (job.postedBy.equals(req.user.id)) {
        return res.status(400).json({
          message: 'Cannot apply to your own listing'
        });
      }

      const existing = await Application.findOne({
        job: job.id,
        candidate: req.user.id
      });

      if (existing) {
        return res.status(409).json({
          message: 'Already applied'
        });
      }

      const application = await Application.create({
        job: job.id,
        candidate: req.user.id,
        coverLetter: req.body.coverLetter || '',
        resumeLink: req.body.resumeLink || ''
      });

      res.status(201).json({ application });
    } catch (e) {
      if (e.code === 11000) {
        return res.status(409).json({
          message: 'Already applied'
        });
      }

      next(e);
    }
  }
);

// Candidate views their applications
r.get(
  '/mine',
  protect,
  allow('candidate'),
  async (req, res, next) => {
    try {
      const applications = await Application.find({
        candidate: req.user.id
      })
        .populate('job')
        .sort({ createdAt: -1 });

      res.json({ applications });
    } catch (e) {
      next(e);
    }
  }
);

// Recruiter and admin view received applications
r.get(
  '/received',
  protect,
  allow('recruiter', 'admin'),
  async (req, res, next) => {
    try {
      const ownedJobs = await Job.find(
        req.user.role === 'admin'
          ? {}
          : { postedBy: req.user.id }
      ).select('_id');

      const applications = await Application.find({
        job: {
          $in: ownedJobs.map(j => j.id)
        }
      })
        .select(
          'job candidate coverLetter resumeLink status createdAt updatedAt'
        )
        .populate('job', 'title company')
        .populate(
          'candidate',
          'name email phone location skills'
        )
        .sort({ createdAt: -1 });

      res.json({ applications });
    } catch (e) {
      next(e);
    }
  }
);

// Recruiter or admin updates application status
r.patch(
  '/:id/status',
  protect,
  allow('recruiter', 'admin'),
  async (req, res, next) => {
    try {
      const application = await Application.findById(
        req.params.id
      ).populate('job');

      if (!application) {
        return res.status(404).json({
          message: 'Application not found'
        });
      }

      if (
        req.user.role !== 'admin' &&
        !application.job.postedBy.equals(req.user.id)
      ) {
        return res.status(403).json({
          message: 'Not authorized'
        });
      }

      const allowedStatuses = [
        'Under Review',
        'Shortlisted',
        'Interview',
        'Rejected',
        'Hired'
      ];

      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({
          message: 'Invalid status'
        });
      }

      application.status = req.body.status;
      await application.save();

      res.json({ application });
    } catch (e) {
      next(e);
    }
  }
);

export default r;