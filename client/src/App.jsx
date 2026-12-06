import React, { useEffect, useState } from 'react';
import { api } from './api';

const TYPES = [
  'All',
  'Full-time',
  'Part-time',
  'Internship',
  'Remote',
  'Contract'
];

const CATEGORIES = [
  'IT',
  'Finance',
  'Marketing',
  'HR',
  'Design',
  'Sales',
  'Other'
];

const STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Rejected',
  'Hired'
];

const EMPTY_JOB = {
  title: '',
  company: '',
  location: '',
  type: 'Internship',
  category: 'IT',
  salary: '',
  description: '',
  skills: ''
};

function App() {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [received, setReceived] = useState([]);
  const [stats, setStats] = useState(null);
  const [adminJobs, setAdminJobs] = useState([]);

  const [page, setPage] = useState('jobs');

  // Search and filter states
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [skill, setSkill] = useState('');
  const [type, setType] = useState('All');
  const [category, setCategory] = useState('All');

  const [modal, setModal] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [editingJobId, setEditingJobId] = useState(null);
  const [notice, setNotice] = useState('');

  const [auth, setAuth] = useState({
    name: '',
    email: '',
    password: '',
    role: 'candidate',
    companyName: ''
  });

  const [job, setJob] = useState({ ...EMPTY_JOB });

  const [cover, setCover] = useState('');
  const [resume, setResume] = useState('');

  const flash = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 3200);
  };

  // Search jobs using combined filters
  const loadJobs = async (
    selectedType = type,
    selectedCategory = category,
    selectedSkill = skill,
    searchTerm = q,
    locationTerm = loc
  ) => {
    try {
      const params = new URLSearchParams();

      if (searchTerm.trim()) {
        params.set('q', searchTerm.trim());
      }

      if (locationTerm.trim()) {
        params.set('location', locationTerm.trim());
      }

      if (selectedType !== 'All') {
        params.set('type', selectedType);
      }

      if (selectedCategory !== 'All') {
        params.set('category', selectedCategory);
      }

      if (selectedSkill.trim()) {
        params.set('skill', selectedSkill.trim());
      }

      const data = await api('/jobs?' + params.toString());
      setJobs(data.jobs || []);
    } catch (e) {
      flash(e.message);
    }
  };

  // Clear all filters
  const clearFilters = () => {
    setQ('');
    setLoc('');
    setSkill('');
    setType('All');
    setCategory('All');
    loadJobs('All', 'All', '', '', '');
  };

  // Load user and dashboard data
  const load = async () => {
    try {
      const u = (await api('/auth/me')).user;
      setUser(u);

      if (u.role === 'candidate') {
        const data = await api('/applications/mine');
        setApps(data.applications || []);
      }

      if (u.role === 'recruiter') {
        const [jobData, applicationData] = await Promise.all([
          api('/jobs/mine'),
          api('/applications/received')
        ]);

        setJobs(jobData.jobs || []);
        setReceived(applicationData.applications || []);
      }

      if (u.role === 'admin') {
        const [statsData, jobData, applicationData] =
          await Promise.all([
            api('/admin/stats'),
            api('/admin/jobs'),
            api('/applications/received')
          ]);

        setStats(statsData);
        setAdminJobs(jobData.jobs || []);
        setReceived(applicationData.applications || []);
      }
    } catch {
      localStorage.removeItem('cc_token');
      setUser(null);
    }
  };

  useEffect(() => {
    loadJobs();

    if (localStorage.getItem('cc_token')) {
      load();
    }
  }, []);

  // Login and registration
  const sign = async (e) => {
    e.preventDefault();

    try {
      const data = await api(
        auth.mode === 'register'
          ? '/auth/register'
          : '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(auth)
        }
      );

      localStorage.setItem('cc_token', data.token);
      setUser(data.user);
      setModal('');
      flash('Signed in successfully');
      await load();
    } catch (e) {
      flash(e.message);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('cc_token');
    setUser(null);
    setPage('jobs');
    setReceived([]);
    setApps([]);
    setEditingJobId(null);
    clearFilters();
    flash('Signed out');
  };

  // Candidate applies for a job
  const apply = async (e) => {
    e.preventDefault();

    try {
      await api('/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: selected._id,
          coverLetter: cover,
          resumeLink: resume
        })
      });

      flash('Application submitted');
      setCover('');
      setResume('');
      setModal('');
      await load();
    } catch (e) {
      flash(e.message);
    }
  };

  // Open a blank form for a new job
  const openNewJob = () => {
    setEditingJobId(null);
    setJob({ ...EMPTY_JOB });
    setModal('job');
  };

  // Open the form with existing job details
  const editJob = (j) => {
    setEditingJobId(j._id);

    setJob({
      title: j.title || '',
      company: j.company || '',
      location: j.location || '',
      type: j.type || 'Internship',
      category: j.category || 'IT',
      salary: j.salary || '',
      description: j.description || '',
      skills: (j.skills || []).join(', ')
    });

    setModal('job');
  };

  // Create or update a job
  const post = async (e) => {
    e.preventDefault();

    const jobData = {
      ...job,
      skills: job.skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    };

    try {
      if (editingJobId) {
        await api('/jobs/' + editingJobId, {
          method: 'PUT',
          body: JSON.stringify(jobData)
        });

        flash('Job updated successfully');
      } else {
        await api('/jobs', {
          method: 'POST',
          body: JSON.stringify(jobData)
        });

        flash('Job posted successfully');
      }

      setJob({ ...EMPTY_JOB });
      setEditingJobId(null);
      setModal('');
      await load();
    } catch (e) {
      flash(e.message);
    }
  };

  // Update application status
  const status = async (id, newStatus) => {
    try {
      await api('/applications/' + id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus })
      });

      flash('Application updated');
      await load();

      setSelectedApplication(current =>
        current?._id === id
          ? { ...current, status: newStatus }
          : current
      );
    } catch (e) {
      flash(e.message);
    }
  };

  // Delete job
  const del = async (id) => {
    if (!confirm('Delete this listing?')) return;

    try {
      await api('/jobs/' + id, {
        method: 'DELETE'
      });

      flash('Listing deleted');
      await load();
    } catch (e) {
      flash(e.message);
    }
  };

  // Admin moderation
  const moderate = async (id, newStatus) => {
    try {
      await api('/admin/jobs/' + id + '/moderate', {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus })
      });

      flash('Listing moderated');
      await load();
    } catch (e) {
      flash(e.message);
    }
  };

  // Close modal
  const closeModal = () => {
    setModal('');
    setEditingJobId(null);
  };

  // Navigation according to role
  const nav = user?.role === 'candidate'
    ? [
        ['jobs', 'Find jobs'],
        ['myapps', 'My applications'],
        ['profile', 'Profile']
      ]
    : user?.role === 'recruiter'
      ? [
          ['dashboard', 'Dashboard'],
          ['applicants', 'Applicants'],
          ['profile', 'Profile']
        ]
      : user?.role === 'admin'
        ? [
            ['admin', 'Admin overview'],
            ['moderation', 'Moderation'],
            ['applicants', 'Applications']
          ]
        : [];

  return (
    <div className="app">

      {/* HEADER */}
      <header>
        <div className="logo" onClick={() => setPage('jobs')}>
          ▣ <b>Career<span>Connect</span></b>
        </div>

        <nav>
          {user && nav.map(([p, label]) => (
            <button
              className={page === p ? 'active' : ''}
              key={p}
              onClick={() => setPage(p)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="account">
          {user ? (
            <>
              <span>Hi, {user.name.split(' ')[0]}</span>
              <button className="outline" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                className="outline"
                onClick={() => {
                  setAuth({ ...auth, mode: 'login' });
                  setModal('auth');
                }}
              >
                Log in
              </button>

              <button
                className="primary"
                onClick={() => {
                  setAuth({ ...auth, mode: 'register' });
                  setModal('auth');
                }}
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </header>

      {/* FIND JOBS */}
      {page === 'jobs' && (
        <main>
          <section className="hero">
            <div>
              <small>OPPORTUNITIES THAT MOVE YOU</small>

              <h1>
                Find your next<br />
                <em>big opportunity.</em>
              </h1>

              <p>
                Explore jobs and internships, connect with recruiters
                and take the next step in your career.
              </p>
            </div>

            <div className="hero-art">
              ✦
              <div className="artbox">
                CAREER MATCH
                <div className="lines"></div>
                <b>New opportunities await</b>
              </div>
            </div>
          </section>

          {/* SEARCH AND FILTERS */}
          <section className="search">
            <input
              placeholder="Search job role, company or skill"
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e =>
                e.key === 'Enter' && loadJobs()
              }
            />

            <input
              placeholder="Location (Delhi, Noida, Gurgaon)"
              value={loc}
              onChange={e => setLoc(e.target.value)}
              onKeyDown={e =>
                e.key === 'Enter' && loadJobs()
              }
            />

            <input
              placeholder="Specific skill (Python, React, Java)"
              value={skill}
              onChange={e => setSkill(e.target.value)}
              onKeyDown={e =>
                e.key === 'Enter' && loadJobs()
              }
            />

            <select
              value={category}
              onChange={e => {
                const value = e.target.value;
                setCategory(value);
                loadJobs(type, value);
              }}
            >
              <option value="All">All categories</option>

              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <button
              className="primary"
              onClick={() => loadJobs()}
            >
              Search jobs
            </button>

            <button
              className="outline"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </section>

          {/* JOB LISTINGS */}
          <div className="heading">
            <div>
              <small>EXPLORE OPPORTUNITIES</small>
              <h2>Latest openings</h2>
            </div>

            <span>{jobs.length} opportunities</span>
          </div>

          {/* JOB TYPE FILTERS */}
          <div className="filters">
            {TYPES.map(t => (
              <button
                className={type === t ? 'chosen' : ''}
                key={t}
                onClick={() => {
                  setType(t);
                  loadJobs(t);
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* JOB CARDS */}
          <div className="grid">
            {jobs.map(j => (
              <article className="job" key={j._id}>
                <div className="jobtop">
                  <div className="companyicon">
                    {j.company?.[0]}
                  </div>

                  <span className="pill">{j.type}</span>
                </div>

                <h3>{j.title}</h3>

                <p className="company">{j.company}</p>

                <p className="muted">
                  ⌖ {j.location} ·
                  {' '}{new Date(j.createdAt).toLocaleDateString()}
                </p>

                {j.category && (
                  <p className="muted">
                    Category: {j.category}
                  </p>
                )}

                <div className="jobbottom">
                  <b>{j.salary || 'Salary not disclosed'}</b>

                  <button
                    onClick={() => {
                      setSelected(j);
                      setModal('details');
                    }}
                  >
                    View details ↗️
                  </button>
                </div>
              </article>
            ))}
          </div>

          {!jobs.length && (
            <div className="empty">
              No jobs found. Try changing your search or filters.
            </div>
          )}
        </main>
      )}

      {/* CANDIDATE APPLICATIONS */}
      {page === 'myapps' && (
        <main>
          <small>YOUR PROGRESS</small>
          <h1>My applications</h1>

          <div className="panel">
            {apps.length ? apps.map(a => (
              <div className="row" key={a._id}>
                <div>
                  <b>{a.job?.title || 'Job'}</b>
                  <p>
                    {a.job?.company} ·
                    {' '}{new Date(a.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <span className="pill">{a.status}</span>
              </div>
            )) : (
              <div className="empty">
                You have not applied to any jobs yet.
              </div>
            )}
          </div>
        </main>
      )}

      {/* RECRUITER DASHBOARD */}
      {page === 'dashboard' && (
        <main>
          <small>RECRUITER SPACE</small>
          <h1>Recruiter dashboard</h1>

          <div className="stats">
            <div>
              <span>Your listings</span>
              <b>{jobs.length}</b>
            </div>

            <div>
              <span>Applications</span>
              <b>{received.length}</b>
            </div>

            <div>
              <span>Shortlisted</span>
              <b>
                {received.filter(
                  a => a.status === 'Shortlisted'
                ).length}
              </b>
            </div>
          </div>

          <div className="heading">
            <h2>Your job listings</h2>

            <button
              className="primary"
              onClick={openNewJob}
            >
              + Post a job
            </button>
          </div>

          <div className="panel">
            {jobs.map(j => (
              <div className="row" key={j._id}>
                <div>
                  <b>{j.title}</b>
                  <p>{j.company} · {j.location}</p>
                  <small>{j.type} · {j.category || 'Other'}</small>
                </div>

                <button
                  className="outline"
                  onClick={() => editJob(j)}
                >
                  Edit
                </button>

                <button
                  className="danger"
                  onClick={() => del(j._id)}
                >
                  Delete
                </button>
              </div>
            ))}

            {!jobs.length && (
              <div className="empty">
                No listings yet. Post your first opening.
              </div>
            )}
          </div>
        </main>
      )}

      {/* APPLICANTS */}
      {page === 'applicants' && (
        <main>
          <small>TALENT PIPELINE</small>
          <h1>Applicants</h1>

          <div className="panel">
            {received.map(a => (
              <div className="row" key={a._id}>
                <div
                  className="applicant-info"
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedApplication(a);
                    setModal('applicationDetails');
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedApplication(a);
                      setModal('applicationDetails');
                    }
                  }}
                >
                  <b>
                    {a.candidate?.name} · {a.job?.title}
                  </b>

                  <p>
                    {a.candidate?.email} · {a.job?.company}
                  </p>

                  <p>
                    {(a.candidate?.skills || []).join(' · ')}
                  </p>

                  <small>Click to view application details</small>
                </div>

                <select
                  value={a.status}
                  onChange={e => status(a._id, e.target.value)}
                >
                  {STATUSES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}

            {!received.length && (
              <div className="empty">
                No applications to show.
              </div>
            )}
          </div>
        </main>
      )}

      {/* ADMIN OVERVIEW */}
      {page === 'admin' && (
        <main>
          <small>PLATFORM CONTROL</small>
          <h1>Admin overview</h1>

          <div className="stats">
            {Object.entries(stats || {}).map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* JOB MODERATION */}
      {page === 'moderation' && (
        <main>
          <small>QUALITY CONTROL</small>
          <h1>Job moderation</h1>

          <div className="panel">
            {adminJobs.map(j => (
              <div className="row" key={j._id}>
                <div>
                  <b>{j.title}</b>
                  <p>
                    {j.company} · {j.location} · {j.status}
                  </p>
                </div>

                <button
                  className="primary"
                  onClick={() => moderate(j._id, 'approved')}
                >
                  Approve
                </button>

                <button
                  className="danger"
                  onClick={() => moderate(j._id, 'rejected')}
                >
                  Reject
                </button>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* PROFILE */}
      {page === 'profile' && <Profile />}

      {notice && <div className="toast">{notice}</div>}

      {/* MODALS */}
      {modal && (
        <div
          className="shade"
          onClick={e => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <section className="modal">
            <button className="close" onClick={closeModal}>
              ×
            </button>

            {/* LOGIN AND REGISTRATION */}
            {modal === 'auth' && (
              <>
                <small>CAREERCONNECT ACCOUNT</small>

                <h2>
                  {auth.mode === 'register'
                    ? 'Create your account'
                    : 'Welcome back'}
                </h2>

                <form onSubmit={sign}>
                  {auth.mode === 'register' && (
                    <>
                      <Field
                        label="Full name"
                        value={auth.name}
                        set={v => setAuth({ ...auth, name: v })}
                      />

                      <label>
                        Account type
                        <select
                          value={auth.role}
                          onChange={e =>
                            setAuth({
                              ...auth,
                              role: e.target.value
                            })
                          }
                        >
                          <option value="candidate">Candidate</option>
                          <option value="recruiter">Recruiter</option>
                        </select>
                      </label>

                      {auth.role === 'recruiter' && (
                        <Field
                          label="Company name"
                          value={auth.companyName}
                          set={v =>
                            setAuth({
                              ...auth,
                              companyName: v
                            })
                          }
                        />
                      )}
                    </>
                  )}

                  <Field
                    label="Email"
                    type="email"
                    value={auth.email}
                    set={v => setAuth({ ...auth, email: v })}
                  />

                  <Field
                    label="Password (8+ characters)"
                    type="password"
                    value={auth.password}
                    set={v =>
                      setAuth({ ...auth, password: v })
                    }
                  />

                  <button className="primary wide">
                    {auth.mode === 'register'
                      ? 'Create account'
                      : 'Log in'}
                  </button>
                </form>

                <p className="switch">
                  {auth.mode === 'register'
                    ? 'Already registered?'
                    : 'New here?'}

                  <button
                    onClick={() =>
                      setAuth({
                        ...auth,
                        mode: auth.mode === 'register'
                          ? 'login'
                          : 'register'
                      })
                    }
                  >
                    {auth.mode === 'register'
                      ? 'Log in'
                      : 'Create account'}
                  </button>
                </p>
              </>
            )}

            {/* JOB DETAILS */}
            {modal === 'details' && selected && (
              <>
                <small>
                  {selected.type} ·
                  {' '}{selected.category || 'Opportunity'}
                </small>

                <h2>{selected.title}</h2>

                <p>
                  {selected.company} · {selected.location}
                </p>

                <h3>About the role</h3>
                <p className="description">{selected.description}</p>

                <p>
                  <b>Skills:</b>
                  {' '}{(selected.skills || []).join(', ') || 'Not specified'}
                </p>

                <p>
                  <b>Salary:</b>
                  {' '}{selected.salary || 'Not disclosed'}
                </p>

                {user?.role === 'candidate' ? (
                  <button
                    className="primary wide"
                    onClick={() => setModal('apply')}
                  >
                    Apply now
                  </button>
                ) : !user ? (
                  <button
                    className="primary wide"
                    onClick={() => {
                      setAuth({ ...auth, mode: 'register' });
                      setModal('auth');
                    }}
                  >
                    Create account to apply
                  </button>
                ) : (
                  <p>Sign in as a candidate to apply.</p>
                )}
              </>
            )}

            {/* APPLICATION FORM */}
            {modal === 'apply' && (
              <>
                <small>APPLICATION</small>
                <h2>Apply for {selected?.title}</h2>

                <form onSubmit={apply}>
                  <label>
                    Cover letter
                    <textarea
                      rows="5"
                      value={cover}
                      onChange={e => setCover(e.target.value)}
                    />
                  </label>

                  <Field
                    label="Resume link"
                    value={resume}
                    set={setResume}
                  />

                  <button className="primary wide">
                    Submit application
                  </button>
                </form>
              </>
            )}

            {/* CREATE OR EDIT JOB FORM */}
            {modal === 'job' && (
              <>
                <small>RECRUITER WORKSPACE</small>

                <h2>
                  {editingJobId
                    ? 'Edit job listing'
                    : 'Create a job listing'}
                </h2>

                <form onSubmit={post}>
                  <Field
                    label="Job title"
                    value={job.title}
                    set={v => setJob({ ...job, title: v })}
                  />

                  <Field
                    label="Company"
                    value={job.company}
                    set={v => setJob({ ...job, company: v })}
                  />

                  <Field
                    label="Location"
                    value={job.location}
                    set={v => setJob({ ...job, location: v })}
                  />

                  <label>
                    Job type
                    <select
                      value={job.type}
                      onChange={e =>
                        setJob({ ...job, type: e.target.value })
                      }
                    >
                      {TYPES.slice(1).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Job category
                    <select
                      value={job.category}
                      onChange={e =>
                        setJob({
                          ...job,
                          category: e.target.value
                        })
                      }
                    >
                      {CATEGORIES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>

                  <Field
                    label="Salary / stipend"
                    value={job.salary}
                    set={v => setJob({ ...job, salary: v })}
                  />

                  <Field
                    label="Skills (comma separated)"
                    value={job.skills}
                    set={v => setJob({ ...job, skills: v })}
                  />

                  <label>
                    Description
                    <textarea
                      rows="5"
                      required
                      value={job.description}
                      onChange={e =>
                        setJob({
                          ...job,
                          description: e.target.value
                        })
                      }
                    />
                  </label>

                  <button className="primary wide">
                    {editingJobId
                      ? 'Save changes'
                      : 'Publish job'}
                  </button>
                </form>
              </>
            )}

            {/* APPLICANT DETAILS */}
            {modal === 'applicationDetails' && selectedApplication && (
              <>
                <small>APPLICATION DETAILS</small>

                <h2>
                  {selectedApplication.candidate?.name || 'Candidate'}
                </h2>

                <h3>Job applied for</h3>

                <p>
                  {selectedApplication.job?.title || 'Job'}
                  {' · '}
                  {selectedApplication.job?.company || ''}
                </p>

                <h3>Candidate information</h3>

                <p>
                  <b>Email:</b>
                  {' '}{selectedApplication.candidate?.email || 'Not provided'}
                </p>

                <p>
                  <b>Phone:</b>
                  {' '}{selectedApplication.candidate?.phone || 'Not provided'}
                </p>

                <p>
                  <b>Location:</b>
                  {' '}{selectedApplication.candidate?.location || 'Not provided'}
                </p>

                <p>
                  <b>Skills:</b>
                  {' '}{(selectedApplication.candidate?.skills || []).join(', ') || 'Not provided'}
                </p>

                <h3>Cover letter</h3>

                <p className="description">
                  {selectedApplication.coverLetter ||
                    'No cover letter submitted.'}
                </p>

                <h3>Resume</h3>

                {selectedApplication.resumeLink ? (
                  <a
                    href={selectedApplication.resumeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View candidate resume ↗️
                  </a>
                ) : (
                  <p>No resume link provided.</p>
                )}

                <h3>Application status</h3>
                <p>{selectedApplication.status}</p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

// Reusable form field
function Field({ label, value, set, type = 'text' }) {
  return (
    <label>
      {label}

      <input
        type={type}
        required
        value={value}
        onChange={e => set(e.target.value)}
      />
    </label>
  );
}

// Candidate profile
function Profile() {
  const [data, setData] = useState({
    name: '',
    phone: '',
    location: '',
    headline: '',
    bio: '',
    skills: ''
  });

  useEffect(() => {
    api('/auth/me')
      .then(({ user }) => {
        setData({
          ...user,
          skills: (user.skills || []).join(', ')
        });
      })
      .catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();

    try {
      await api('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...data,
          skills: data.skills
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
        })
      });

      alert('Profile saved');
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <main>
      <small>ACCOUNT SETTINGS</small>
      <h1>My profile</h1>

      <form className="panel profile" onSubmit={save}>
        {[
          'name',
          'phone',
          'location',
          'headline',
          'skills'
        ].map(k => (
          <Field
            key={k}
            label={
              k === 'skills'
                ? 'Skills (comma separated)'
                : k[0].toUpperCase() + k.slice(1)
            }
            value={data[k] || ''}
            set={v => setData({ ...data, [k]: v })}
          />
        ))}

        <label>
          About you

          <textarea
            rows="4"
            value={data.bio || ''}
            onChange={e =>
              setData({ ...data, bio: e.target.value })
            }
          />
        </label>

        <button className="primary">
          Save profile
        </button>
      </form>
    </main>
  );
}

export default App;